import React, { useState } from 'react';
import { Eye, EyeOff, FolderOpen, X } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { getNasDocUrl } from '../../../lib/docs-links';
import { getNasPresetLocalized, t } from '../../../lib/i18n';
import type { NasBrandPreset, ResolvedLocale, StorageProfile } from '../../../lib/types';

export interface NasTestResult {
  ok: boolean;
  writable?: boolean;
  probeStatus?: number;
  entries?: Array<{ name: string; path: string; isDir: boolean }>;
  error?: string;
  hint?: string;
  isSuspectedCertError?: boolean;
}

interface NasConfigModalProps {
  preset: NasBrandPreset;
  editingStorage: StorageProfile | null;
  locale: ResolvedLocale;
  onClose: () => void;
  onBrowseDir: (params: {
    title: string;
    baseUrl: string;
    username: string;
    password: string;
    initialDir: string;
    disallowRoot?: boolean;
    onSelect: (chosen: string) => void;
  }) => void;
  onSave: (data: {
    id: string;
    name: string;
    brand: NasBrandPreset['brand'];
    baseUrl: string;
    username: string;
    password: string;
    defaultDir: string;
    setAsDefault: boolean;
  }) => Promise<void>;
}

export function NasConfigModal({
  preset,
  editingStorage,
  locale,
  onClose,
  onBrowseDir,
  onSave,
}: NasConfigModalProps) {
  const localizedPreset = getNasPresetLocalized(preset.brand, locale);
  const isUgreen = preset.brand === 'ugreen';
  const [ugreenMode, setUgreenMode] = useState<'lan' | 'uglink'>(() =>
    isUgreen && editingStorage?.webdav?.baseUrl && /ug\.link|\/dav/i.test(editingStorage.webdav.baseUrl)
      ? 'uglink'
      : 'lan',
  );
  const [name, setName] = useState(editingStorage?.name || localizedPreset.name);
  const [url, setUrl] = useState(editingStorage?.webdav?.baseUrl || '');
  const [username, setUsername] = useState(editingStorage?.webdav?.username || '');
  const [password, setPassword] = useState(editingStorage?.webdav?.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [dir, setDir] = useState(editingStorage?.defaultDir || preset.defaultRoot);
  const [setAsDefault, setSetAsDefault] = useState(editingStorage ? editingStorage.isDefault : true);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<NasTestResult | null>(null);
  const [rootSaveError, setRootSaveError] = useState(false);

  const isUglinkTab = isUgreen && ugreenMode === 'uglink';
  const isRootDir = !(dir.trim() || '/').replace(/\/+$/, '');
  const disallowRootSave = isRootDir && !(preset.brand === 'custom' && testResult?.ok && testResult?.writable);

  const normalizeInputUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
    return isUglinkTab ? `https://${trimmed}` : `http://${trimmed}`;
  };

  const openBrowseModal = () => {
    const normalizedUrl = normalizeInputUrl(url);
    if (!normalizedUrl) return;
    onBrowseDir({
      title: t(locale, 'nas.browseDirTitle', {
        name: name || localizedPreset.name,
      }),
      baseUrl: normalizedUrl,
      username,
      password,
      initialDir: dir || '/',
      disallowRoot: preset.brand !== 'custom',
      onSelect: (chosen) => {
        setDir(chosen);
        setTestResult(null);
        setRootSaveError(false);
      },
    });
  };

  const handleTest = async () => {
    const normalizedUrl = normalizeInputUrl(url);
    if (!normalizedUrl) return;
    setTesting(true);
    setTestResult(null);
    setRootSaveError(false);
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'SAVU_WEBDAV_TEST',
        payload: { baseUrl: normalizedUrl, username, password, dir },
      });
      if (!res || typeof res !== 'object') {
        setTestResult({
          ok: false,
          error: t(locale, 'rt.webdavTestDisconnected'),
          hint: t(locale, 'rt.webdavTimeoutHint'),
        });
      } else {
        setTestResult(res);
      }
    } catch (err) {
      setTestResult({
        ok: false,
        error: err instanceof Error ? err.message : t(locale, 'rt.webdavTestDisconnected'),
        hint: t(locale, 'rt.webdavTimeoutHint'),
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async () => {
    const normalizedUrl = normalizeInputUrl(url);
    if (!normalizedUrl || saving) return;
    if (disallowRootSave) {
      setRootSaveError(true);
      return;
    }
    setRootSaveError(false);
    setSaving(true);
    try {
      await onSave({
        id: editingStorage?.id || `webdav_${Date.now()}`,
        name: name.trim() || localizedPreset.name,
        brand: preset.brand,
        baseUrl: normalizedUrl,
        username,
        password,
        defaultDir: dir.trim() || '/',
        setAsDefault,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        error: err instanceof Error ? err.message : t(locale, 'common.unknownError'),
      });
    } finally {
      setSaving(false);
    }
  };

  const docUrl = isUglinkTab
    ? `${getNasDocUrl('ugreen', locale)}#ugreenlink-nginx`
    : getNasDocUrl(preset.brand, locale);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#17251f]/45 p-4">
      <div className="flex max-h-[90vh] w-full max-w-[540px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#cbd8d0] px-3.5 py-2.5 font-bold">
          <span className="flex items-center gap-2">
            <BrandLogo brand={preset.brand} size="sm" />
            {t(locale, 'nas.modalTitle', { name: localizedPreset.name })}
          </span>
          <button onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 overflow-y-auto p-3.5 text-xs">
          {isUgreen && (
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#eef4f1] p-1">
              <button
                type="button"
                onClick={() => {
                  setUgreenMode('lan');
                  setTestResult(null);
                }}
                className={`rounded-md px-2.5 py-1.5 text-[11.5px] font-semibold transition ${
                  ugreenMode === 'lan'
                    ? 'bg-white text-[#176249] shadow-xs'
                    : 'text-[#5e7368] hover:text-[#17251f]'
                }`}
              >
                {t(locale, 'nas.ugreenTabLan')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setUgreenMode('uglink');
                  setTestResult(null);
                }}
                className={`rounded-md px-2.5 py-1.5 text-[11.5px] font-semibold transition ${
                  ugreenMode === 'uglink'
                    ? 'bg-white text-[#176249] shadow-xs'
                    : 'text-[#5e7368] hover:text-[#17251f]'
                }`}
              >
                {t(locale, 'nas.ugreenTabUglink')}
              </button>
            </div>
          )}

          <div className="space-y-1.5 rounded-lg border-l-4 border-[#176249] bg-[#e3eee8] p-2 text-[11px] text-[#176249]">
            <div>{isUglinkTab ? t(locale, 'nas.ugreenUglinkGuide') : localizedPreset.guide}</div>
            <a
              href={docUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#0f4c38] underline decoration-[#176249]/50 underline-offset-2 hover:text-[#176249]"
            >
              📖{' '}
              {isUglinkTab
                ? t(locale, 'nas.ugreenUglinkDoc')
                : t(locale, 'nas.viewDoc', { name: localizedPreset.name })}
            </a>
          </div>

          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'nas.nameLabel')}</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-[#cbd8d0] px-2.5 py-1.5"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'nas.urlLabel')}</label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={
                isUglinkTab
                  ? 'https://xxx.cn91.ug.link/dav/'
                  : `http://192.168.1.10:${preset.defaultHttpPort}/`
              }
              className="w-full rounded-md border border-[#cbd8d0] px-2.5 py-1.5"
            />
            {isUglinkTab ? (
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] text-[#5e7368]">
                <span>{t(locale, 'nas.ugreenUglinkExampleLabel')}</span>
                <code className="font-mono text-[#395146]">https://xxx.cn91.ug.link/dav/</code>
              </div>
            ) : (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[#5e7368]">
                <span>
                  {t(locale, 'nas.lanHttp', { port: preset.defaultHttpPort })}:{' '}
                  <code className="font-mono text-[#395146]">
                    http://192.168.1.10:{preset.defaultHttpPort}/
                  </code>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t(locale, 'nas.publicHttps', { port: preset.defaultHttpsPort })}:{' '}
                  <code className="font-mono text-[#395146]">
                    https://nas.example.com:{preset.defaultHttpsPort}/
                  </code>
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-semibold">{t(locale, 'nas.userLabel')}</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-md border border-[#cbd8d0] px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">{t(locale, 'nas.passLabel')}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-[#cbd8d0] py-1.5 pr-8 pl-2.5"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[#5e7368] hover:bg-[#e3eee8] hover:text-[#176249]"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">{t(locale, 'nas.dirLabel')}</label>
            <div className="flex gap-1.5">
              <input
                value={dir}
                onChange={(e) => {
                  setDir(e.target.value);
                  setRootSaveError(false);
                }}
                placeholder={t(locale, 'nas.dirPlaceholder')}
                className="min-w-0 flex-1 rounded-md border border-[#cbd8d0] px-2.5 py-1.5"
              />
              <button
                type="button"
                disabled={!url.trim()}
                onClick={openBrowseModal}
                className="inline-flex flex-none items-center gap-1 rounded-md border border-[#176249] bg-[#e3eee8] px-2.5 py-1.5 text-[11px] font-semibold text-[#176249] hover:bg-[#176249] hover:text-white disabled:opacity-50"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                {t(locale, 'nas.browseDir')}
              </button>
            </div>
            {isRootDir && (
              <div className="mt-1 text-[10.5px] text-[#8a4b00]">
                {t(locale, 'nas.dirSubfolderHint')}
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-[11.5px] font-semibold text-[#17251f]">
            <input
              type="checkbox"
              checked={setAsDefault}
              onChange={(e) => setSetAsDefault(e.target.checked)}
            />
            {t(locale, 'nas.setDefaultCheck')}
          </label>

          {rootSaveError && (
            <div className="space-y-1.5 rounded-lg border-l-4 border-[#c27803] bg-[#fef7e6] p-2.5 text-[11px] leading-relaxed text-[#8a4b00]">
              <div className="font-bold">{t(locale, 'nas.rootDirBlocked')}</div>
              <button
                type="button"
                disabled={!url.trim()}
                onClick={openBrowseModal}
                className="inline-flex items-center gap-1 rounded bg-[#c27803] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#a16207] disabled:opacity-50"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                {t(locale, 'nas.pickWritableDir')}
              </button>
            </div>
          )}

          {testResult && (
            <div
              className={`rounded-lg border-l-4 p-2.5 text-[11px] leading-relaxed ${
                testResult.ok
                  ? testResult.writable
                    ? 'border-[#176249] bg-[#e3eee8] text-[#176249]'
                    : 'border-[#c27803] bg-[#fef7e6] text-[#8a4b00]'
                  : 'border-[#85411f] bg-[#faede0] text-[#85411f]'
              }`}
            >
              {testResult.ok ? (
                testResult.writable ? (
                  <div>
                    {t(locale, 'nas.testOkPrefix')}
                    <strong>{t(locale, 'nas.testWritable')}</strong>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div>
                      <strong>{t(locale, 'nas.testReadOnlyTitle')}</strong>{' '}
                      <span>{t(locale, 'nas.testReadOnlyHint')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={openBrowseModal}
                      className="inline-flex items-center gap-1 rounded bg-[#c27803] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#a16207]"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      {t(locale, 'nas.pickWritableDir')}
                    </button>
                  </div>
                )
              ) : (
                <div className="space-y-1">
                  <div className="font-bold">{testResult.error}</div>
                  {testResult.hint && <div>{testResult.hint}</div>}
                  {testResult.isSuspectedCertError && (
                    <button
                      type="button"
                      onClick={() => chrome.tabs.create({ url: normalizeInputUrl(url) })}
                      className="mt-1 inline-block rounded bg-[#85411f] px-2 py-0.5 text-[11px] font-semibold text-white"
                    >
                      {t(locale, 'nas.openCertTab')}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#cbd8d0] bg-[#f8faf8] px-3.5 py-2.5">
          <button
            type="button"
            disabled={testing || saving || !url.trim()}
            onClick={handleTest}
            className="rounded-md border border-[#cbd8d0] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#e3eee8] disabled:opacity-50"
          >
            {testing ? t(locale, 'nas.testing') : t(locale, 'nas.testBtn')}
          </button>
          <button
            type="button"
            disabled={saving || !url.trim()}
            onClick={handleSubmit}
            className="rounded-md bg-[#176249] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#124f3a] disabled:opacity-50"
          >
            {t(locale, 'nas.saveBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
