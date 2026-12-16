import { afterEach, describe, expect, it, vi } from 'vitest';
import { setActiveRuntimeLocale } from '../i18n';
import {
  buildDigestAuth,
  joinWebDavUrl,
  listWebDavDir,
  normalizeBaseUrl,
  parseDigestChallenge,
  parsePropfindXml,
  testWebDavConnection,
  uploadToWebDav,
} from '../storage/webdav';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('webdav helpers', () => {
  it('normalizes and validates WebDAV base URLs including omitted scheme and embedded creds', () => {
    setActiveRuntimeLocale('en');
    expect(normalizeBaseUrl(' http://192.168.1.10:5005/// ')).toBe('http://192.168.1.10:5005');
    expect(normalizeBaseUrl('192.168.1.10:5005/dav/')).toBe('http://192.168.1.10:5005/dav');
    expect(normalizeBaseUrl('http://alice:secret@192.168.1.10:5005/')).toBe(
      'http://192.168.1.10:5005',
    );
    expect(() => normalizeBaseUrl('')).toThrow(/required/i);
    expect(() => normalizeBaseUrl('ftp://192.168.1.10')).toThrow(/http/i);
  });

  it('encodes UTF-8 paths cleanly when joining WebDAV URLs', () => {
    expect(joinWebDavUrl('https://nas.example.com/dav/', '/素材/2026 截图', true)).toBe(
      'https://nas.example.com/dav/%E7%B4%A0%E6%9D%90/2026%20%E6%88%AA%E5%9B%BE/',
    );
  });

  it('parses PROPFIND XML responses with folders, files, and base prefix stripping', () => {
    const xml = `<?xml version="1.0" encoding="utf-8"?>
      <D:multistatus xmlns:D="DAV:">
        <D:response>
          <D:href>/dav/Savu/</D:href>
          <D:propstat><D:prop><D:resourcetype><D:collection/></D:resourcetype></D:prop></D:propstat>
        </D:response>
        <D:response>
          <D:href>/dav/Savu/%E8%AE%BE%E8%AE%A1/</D:href>
          <D:propstat><D:prop><D:resourcetype><D:collection/></D:resourcetype></D:prop></D:propstat>
        </D:response>
        <D:response>
          <D:href>/dav/Savu/poster.png</D:href>
          <D:propstat><D:prop>
            <D:resourcetype/>
            <D:getcontentlength>2048</D:getcontentlength>
            <D:getcontenttype>image/png</D:getcontenttype>
          </D:prop></D:propstat>
        </D:response>
      </D:multistatus>`;

    const entries = parsePropfindXml(xml, 'https://nas.example.com/dav/Savu/', 'https://nas.example.com/dav');
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ name: '设计', path: '/Savu/设计', isDir: true });
    expect(entries[1]).toMatchObject({
      name: 'poster.png',
      path: '/Savu/poster.png',
      isDir: false,
      size: 2048,
      contentType: 'image/png',
    });
  });

  it('parses RFC 2617 Digest challenges and computes valid MD5 Digest headers', async () => {
    const challenge = parseDigestChallenge(
      'Digest realm="UGOS WebDAV", qop="auth", nonce="dcd98b7102dd2f0e8b11d0f600bfb0c093", opaque="5ccc069c403ebaf9f0171e9517f40e41"',
    );
    expect(challenge).toMatchObject({
      realm: 'UGOS WebDAV',
      qop: 'auth',
      nonce: 'dcd98b7102dd2f0e8b11d0f600bfb0c093',
    });
    const header = await buildDigestAuth(
      challenge!,
      'PROPFIND',
      'http://192.168.1.10:5005/',
      'theo',
      'pass123',
      '0a4f113b',
    );
    expect(header).toContain('Digest username="theo"');
    expect(header).toContain('realm="UGOS WebDAV"');
    expect(header).toContain('qop=auth');
    expect(header).toMatch(/response="[0-9a-f]{32}"/);
  });

  it('automatically retries with Digest auth when server responds 401 Digest', async () => {
    setActiveRuntimeLocale('en');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('', {
          status: 401,
          headers: {
            'WWW-Authenticate': 'Digest realm="NAS", qop="auth", nonce="abc123"',
          },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          `<D:multistatus xmlns:D="DAV:"><D:response><D:href>/Photos/</D:href><D:propstat><D:prop><D:resourcetype><D:collection/></D:resourcetype></D:prop></D:propstat></D:response></D:multistatus>`,
          { status: 207, headers: { 'Content-Type': 'application/xml' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const entries = await listWebDavDir(
      { baseUrl: 'http://192.168.1.10:5005', username: 'theo', password: 'secret' },
      '/',
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondHeaders = fetchMock.mock.calls[1][1].headers as Record<string, string>;
    expect(secondHeaders.Authorization).toMatch(/^Digest /);
    expect(entries).toHaveLength(1);
    expect(entries[0].path).toBe('/Photos');
  });

  it('rejects HTTP 200 HTML web admin pages instead of reporting fake WebDAV success', async () => {
    setActiveRuntimeLocale('en');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<!doctype html><html><head><title>NAS Admin</title></head></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        }),
      ),
    );

    const res = await testWebDavConnection(
      { baseUrl: 'http://192.168.1.10:9999', username: 'theo', password: 'secret' },
      '/',
    );
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/web page instead of a WebDAV/i);
    expect(res.hint).toMatch(/5005/);
  });

  it('returns actionable error when uploading directly to read-only root / fails with HTTP 405', async () => {
    setActiveRuntimeLocale('en');
    const fetchMock = vi
      .fn()
      // HEAD check for unique filename -> 404 (not exists)
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      // PUT to root -> 405 Method Not Allowed
      .mockResolvedValueOnce(new Response('', { status: 405 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      uploadToWebDav(
        { baseUrl: 'http://192.168.1.10:5005', username: 'theo', password: 'secret' },
        '/',
        'avatar.png',
        new Uint8Array([1, 2, 3]).buffer,
        'image/png',
      ),
    ).rejects.toThrow(/root \/ is read-only/i);
  });

  it('diagnoses TimeoutError with proxy and macOS Local Network troubleshooting hints', async () => {
    setActiveRuntimeLocale('en');
    const timeoutErr = new DOMException('The operation timed out', 'TimeoutError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(timeoutErr));

    const res = await testWebDavConnection(
      { baseUrl: 'http://192.168.1.10:5005', username: 'theo', password: 'secret' },
      '/',
    );
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/timed out/i);
    expect(res.hint).toMatch(/macOS 15\+|proxy/i);
  });
});
