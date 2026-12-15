import { describe, expect, it } from 'vitest';
import { setActiveRuntimeLocale } from '../i18n';
import { joinWebDavUrl, normalizeBaseUrl, parsePropfindXml } from '../storage/webdav';

describe('webdav helpers', () => {
  it('normalizes and validates WebDAV base URLs', () => {
    setActiveRuntimeLocale('en');
    expect(normalizeBaseUrl(' http://192.168.1.10:5005/// ')).toBe('http://192.168.1.10:5005');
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
});
