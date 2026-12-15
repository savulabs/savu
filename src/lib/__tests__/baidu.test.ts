import { describe, expect, it } from 'vitest';
import {
  BAIDU_APP_ROOT,
  fromBaiduApiPath,
  md5Hex,
  normalizeBaiduDir,
  parseBaiduAuthRedirect,
  toBaiduApiPath,
} from '../cloud/baidu';
import { getStorageHomeUrl } from '../storage';
import type { StorageProfile } from '../types';

describe('baidu netdisk helpers', () => {
  it('computes RFC 1321 MD5 digests accurately', () => {
    const enc = new TextEncoder();
    expect(md5Hex(enc.encode(''))).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(md5Hex(enc.encode('a'))).toBe('0cc175b9c0f1b6a831c399e269772661');
    expect(md5Hex(enc.encode('abc'))).toBe('900150983cd24fb0d6963f7d28e17f72');
    expect(md5Hex(enc.encode('message digest'))).toBe('f96b697d7cb7938d525a2f31aaf161d0');
    expect(md5Hex(enc.encode('abcdefghijklmnopqrstuvwxyz'))).toBe(
      'c3fcd3d76192e4007dfb496cca67e13b',
    );
  });

  it('normalizes sandbox paths cleanly between Savu relative paths and /apps/Savu', () => {
    expect(normalizeBaiduDir('')).toBe('/');
    expect(normalizeBaiduDir('/')).toBe('/');
    expect(normalizeBaiduDir(BAIDU_APP_ROOT)).toBe('/');
    expect(normalizeBaiduDir(`${BAIDU_APP_ROOT}/Design/2026/`)).toBe('/Design/2026');
    expect(normalizeBaiduDir('Design//2026/')).toBe('/Design/2026');

    expect(toBaiduApiPath('/')).toBe(BAIDU_APP_ROOT);
    expect(toBaiduApiPath('/Design/2026')).toBe(`${BAIDU_APP_ROOT}/Design/2026`);
    expect(fromBaiduApiPath(`${BAIDU_APP_ROOT}/Design/photo.png`)).toBe('/Design/photo.png');
  });

  it('parses Implicit Grant access_token from URL hash fragment and validates state', () => {
    const okUrl =
      'https://dbeoakphcefjmbhkjdhdchjmhjbniiif.chromiumapp.org/baidu#expires_in=2592000&access_token=123.abc.xyz&state=st42&scope=basic+netdisk';
    expect(parseBaiduAuthRedirect(okUrl, 'st42')).toEqual({
      accessToken: '123.abc.xyz',
      expiresIn: 2592000,
    });

    // Rejects mismatched state
    expect(() => parseBaiduAuthRedirect(okUrl, 'wrong')).toThrow();

    // Surfaces OAuth errors
    const errUrl =
      'https://dbeoakphcefjmbhkjdhdchjmhjbniiif.chromiumapp.org/baidu#error=access_denied&error_description=User+denied';
    expect(() => parseBaiduAuthRedirect(errUrl, 'st42')).toThrow(/User denied/);
  });

  it('builds direct Baidu Netdisk app-folder homepage URLs', () => {
    const base: StorageProfile = {
      id: 'baidu_1',
      name: 'Baidu Netdisk',
      kind: 'cloud',
      brand: 'baidu',
      defaultDir: '/',
      isDefault: false,
      status: 'ready',
    };
    expect(getStorageHomeUrl(base)).toBe(
      'https://pan.baidu.com/disk/main#/index?category=all&path=%2Fapps%2FSavu',
    );
    expect(getStorageHomeUrl({ ...base, defaultDir: '/Design/2026' })).toBe(
      'https://pan.baidu.com/disk/main#/index?category=all&path=%2Fapps%2FSavu%2FDesign%2F2026',
    );
  });
});
