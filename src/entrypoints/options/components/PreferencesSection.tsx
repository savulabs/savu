import React from 'react';
import {
  DEFAULT_CUSTOM_FILENAME_TEMPLATE,
  FILENAME_TEMPLATE_TOKENS,
  formatMediaFilename,
} from '../../../lib/filename';
import {
  getStorageDisplayName,
  LOCALE_NATIVE_LABELS,
  SUPPORTED_LOCALES,
  t,
} from '../../../lib/i18n';
import { setDefaultStorage } from '../../../lib/storage';
import type {
  AutoSubdirRule,
  FilenameRule,
  ImageConvertMode,
  LanguagePreference,
  ResolvedLocale,
  SavuSettings,
  StorageProfile,
} from '../../../lib/types';

interface PreferencesSectionProps {
  locale: ResolvedLocale;
  browserResolvedLabel: string;
  settings: SavuSettings;
  storages: StorageProfile[];
  defaultStorage: StorageProfile | undefined;
  commandKeys: Record<string, string>;
  onLanguageChange: (pref: LanguagePreference) => Promise<void>;
  onUpdateSettings: (patch: Partial<SavuSettings>) => Promise<void>;
  onHydrate: () => Promise<void>;
  onNotify: (msg: string) => void;
  onJumpToSites: () => void;
}

export function PreferencesSection({
  locale,
  browserResolvedLabel,
  settings,
  storages,
  defaultStorage,
  commandKeys,
  onLanguageChange,
  onUpdateSettings,
  onHydrate,
  onNotify,
  onJumpToSites,
}: PreferencesSectionProps) {
  return (
    <>
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-[#17251f]">
          {t(locale, 'options.navPreferences')}
        </h1>
        <p className="mt-1 text-xs text-[#5e7368]">{t(locale, 'options.preferencesDesc')}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Language */}
        <div className="rounded-2xl border border-[#d5e2db] bg-white p-4">
          <div className="mb-2">
            <div className="text-xs font-bold">{t(locale, 'settings.languageTitle')}</div>
            <div className="text-[11px] text-[#5e7368]">{t(locale, 'settings.languageDesc')}</div>
          </div>
          <select
            value={settings.language}
            onChange={(e) => onLanguageChange(e.target.value as LanguagePreference)}
            className="w-full rounded-lg border border-[#cbd8d0] bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="auto">
              {t(locale, 'settings.langAuto', { resolved: browserResolvedLabel })}
            </option>
            {SUPPORTED_LOCALES.map((code) => (
              <option key={code} value={code}>
                {LOCALE_NATIVE_LABELS[code]}
              </option>
            ))}
          </select>
        </div>

        {/* Global Default Storage */}
        <div className="rounded-2xl border border-[#d5e2db] bg-white p-4">
          <div className="mb-2">
            <div className="text-xs font-bold">{t(locale, 'settings.defaultStorageTitle')}</div>
            <div className="text-[11px] text-[#5e7368]">
              {t(locale, 'settings.defaultStorageDesc')}
            </div>
          </div>
          <select
            value={defaultStorage?.id || ''}
            onChange={async (e) => {
              const id = e.target.value;
              const target = storages.find((s) => s.id === id);
              await setDefaultStorage(id);
              await onHydrate();
              if (target) {
                onNotify(
                  t(locale, 'storage.defaultSwitched', {
                    name: getStorageDisplayName(target, locale),
                  }),
                );
              }
            }}
            className="w-full rounded-lg border border-[#cbd8d0] bg-white px-3 py-2 text-xs font-semibold"
          >
            {storages.map((s) => (
              <option key={s.id} value={s.id}>
                {getStorageDisplayName(s, locale)} · {s.defaultDir || '/'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Feature Toggles */}
      <div className="divide-y divide-[#e6eee9] rounded-2xl border border-[#d5e2db] bg-white px-5">
        {(
          [
            ['hoverEnabled', 'settings.hoverTitle', 'settings.hoverDesc', settings.hoverEnabled],
            ['dragEnabled', 'settings.dragTitle', 'settings.dragDesc', settings.dragEnabled],
            [
              'uploadHoverEnabled',
              'settings.uploadHoverTitle',
              'settings.uploadHoverDesc',
              settings.uploadHoverEnabled,
            ],
            [
              'floatingShotEnabled',
              'settings.floatShotTitle',
              'settings.floatShotDesc',
              Boolean(settings.floatingShotEnabled),
            ],
            [
              'videoConfirmBeforeSave',
              'settings.videoConfirmTitle',
              'settings.videoConfirmDesc',
              Boolean(settings.videoConfirmBeforeSave),
            ],
            [
              'hlsDownloadSubtitles',
              'settings.hlsSubtitlesTitle',
              'settings.hlsSubtitlesDesc',
              settings.hlsDownloadSubtitles ?? true,
            ],
          ] as const
        ).map(([field, titleKey, descKey, checked]) => (
          <label
            key={field}
            className="flex cursor-pointer items-center justify-between gap-4 py-3.5"
          >
            <div>
              <div className="text-xs font-bold text-[#17251f]">{t(locale, titleKey)}</div>
              <div className="mt-0.5 text-[11.5px] text-[#5e7368]">{t(locale, descKey)}</div>
              {field === 'uploadHoverEnabled' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onJumpToSites();
                  }}
                  className="mt-1.5 inline-flex items-center text-[11px] font-semibold text-[#176249] hover:underline"
                >
                  {t(locale, 'settings.uploadInterceptJump')}
                </button>
              )}
            </div>
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => onUpdateSettings({ [field]: e.target.checked })}
              className="h-4 w-4 accent-[#176249]"
            />
          </label>
        ))}

        <div className="flex items-center justify-between gap-4 py-3.5">
          <label htmlFor="savu-local-zip-toggle" className="cursor-pointer">
            <div className="text-xs font-bold text-[#17251f]">{t(locale, 'settings.zipTitle')}</div>
            <div className="mt-0.5 text-[11.5px] text-[#5e7368]">
              {t(locale, 'settings.zipDesc', { threshold: settings.localBatchZipThreshold })}
            </div>
          </label>
          <div className="flex shrink-0 items-center gap-3">
            <div
              className={`flex items-center gap-1.5 text-[11.5px] text-[#5e7368] ${
                settings.localBatchZipEnabled ? '' : 'opacity-50'
              }`}
            >
              <span>{t(locale, 'settings.zipThresholdLabel')}</span>
              <input
                type="number"
                min={2}
                max={100}
                value={settings.localBatchZipThreshold}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  if (!Number.isFinite(raw)) return;
                  const clamped = Math.max(2, Math.min(100, Math.round(raw)));
                  onUpdateSettings({ localBatchZipThreshold: clamped });
                }}
                className="w-16 rounded-lg border border-[#cbd8d0] bg-white px-2 py-1 text-center text-xs font-semibold text-[#17251f]"
              />
            </div>
            <input
              id="savu-local-zip-toggle"
              type="checkbox"
              checked={Boolean(settings.localBatchZipEnabled)}
              onChange={(e) => onUpdateSettings({ localBatchZipEnabled: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-[#176249]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className="text-xs font-bold">{t(locale, 'settings.convertTitle')}</div>
            <div className="mt-0.5 text-[11.5px] text-[#5e7368]">
              {t(locale, 'settings.convertDesc')}
            </div>
          </div>
          <select
            value={settings.imageConvertMode}
            onChange={(e) =>
              onUpdateSettings({ imageConvertMode: e.target.value as ImageConvertMode })
            }
            className="rounded-lg border border-[#cbd8d0] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="original">{t(locale, 'settings.convertOriginal')}</option>
            <option value="png">{t(locale, 'settings.convertPng')}</option>
            <option value="jpeg">{t(locale, 'settings.convertJpg')}</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 py-3.5">
          <div>
            <div className="text-xs font-bold">{t(locale, 'settings.subdirTitle')}</div>
            <div className="mt-0.5 text-[11.5px] text-[#5e7368]">
              {t(locale, 'settings.subdirDesc')}
            </div>
          </div>
          <select
            value={settings.autoSubdirRule}
            onChange={(e) =>
              onUpdateSettings({ autoSubdirRule: e.target.value as AutoSubdirRule })
            }
            className="rounded-lg border border-[#cbd8d0] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="none">{t(locale, 'settings.subdirNone')}</option>
            <option value="host">{t(locale, 'settings.subdirHost')}</option>
            <option value="ym">{t(locale, 'settings.subdirYm')}</option>
            <option value="ym_host">{t(locale, 'settings.subdirYmHost')}</option>
          </select>
        </div>

        {/* File Naming Rule + Custom Template */}
        <div className="space-y-3 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-[#17251f]">
                {t(locale, 'settings.filenameRuleTitle')}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#5e7368]">
                {t(locale, 'settings.filenameRuleDesc')}
              </div>
            </div>
            <select
              value={settings.filenameRule ?? 'smart_title'}
              onChange={(e) =>
                onUpdateSettings({ filenameRule: e.target.value as FilenameRule })
              }
              className="rounded-lg border border-[#cbd8d0] bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="smart_title">{t(locale, 'settings.filenameRuleSmart')}</option>
              <option value="date_title">{t(locale, 'settings.filenameRuleDateTitle')}</option>
              <option value="site_title">{t(locale, 'settings.filenameRuleSiteTitle')}</option>
              <option value="date_author_title">
                {t(locale, 'settings.filenameRuleDateAuthorTitle')}
              </option>
              <option value="original">{t(locale, 'settings.filenameRuleOriginal')}</option>
              <option value="custom">{t(locale, 'settings.filenameRuleCustom')}</option>
            </select>
          </div>

          {(settings.filenameRule ?? 'smart_title') === 'custom' && (
            <div className="space-y-2 rounded-xl border border-[#e2ebe6] bg-[#f8faf8] p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-[#17251f]">
                  {t(locale, 'settings.filenameTemplateLabel')}
                </label>
                <span className="text-[11px] text-[#5e7368]">
                  {t(locale, 'settings.filenameTemplateHint')}
                </span>
              </div>
              <input
                type="text"
                value={settings.customFilenameTemplate ?? DEFAULT_CUSTOM_FILENAME_TEMPLATE}
                placeholder={DEFAULT_CUSTOM_FILENAME_TEMPLATE}
                onChange={(e) =>
                  onUpdateSettings({ customFilenameTemplate: e.target.value })
                }
                className="w-full rounded-lg border border-[#cbd8d0] bg-white px-3 py-1.5 font-mono text-xs text-[#17251f] focus:border-[#176249] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {FILENAME_TEMPLATE_TOKENS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => {
                      const cur = (
                        settings.customFilenameTemplate ?? DEFAULT_CUSTOM_FILENAME_TEMPLATE
                      ).trim();
                      const next = cur
                        ? cur.endsWith('_') || cur.endsWith('-') || cur.endsWith(' ')
                          ? `${cur}${token}`
                          : `${cur}_${token}`
                        : token;
                      onUpdateSettings({ customFilenameTemplate: next });
                    }}
                    className="rounded-md border border-[#cfe0d7] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#176249] transition hover:border-[#176249] hover:bg-[#edf5f0]"
                  >
                    +{token}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-lg bg-[#f4f8f5] px-3 py-1.5 text-[11.5px] text-[#466053]">
            <span className="shrink-0 font-semibold text-[#5e7368]">
              {t(locale, 'settings.filenamePreviewLabel')}
            </span>
            <code className="truncate font-mono font-semibold text-[#176249]">
              {formatMediaFilename(
                {
                  kind: 'video',
                  ext: 'mp4',
                  titleHint: t(locale, 'settings.filenameSampleTitle'),
                  authorHint: t(locale, 'settings.filenameSampleAuthor'),
                  pageUrl: 'https://www.xiaohongshu.com/explore/demo',
                  originalNameHint: '01e7f9a2b3c4d5e6_259',
                  resolution: '1080P',
                  batchIndex:
                    (settings.filenameRule ?? 'smart_title') === 'custom' &&
                    /\{index\}/i.test(settings.customFilenameTemplate || '')
                      ? 1
                      : undefined,
                },
                settings,
              )}
            </code>
          </div>
        </div>

        {/* Strip #hashtags from extracted titles */}
        <label className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
          <div>
            <div className="text-xs font-bold text-[#17251f]">
              {t(locale, 'settings.stripHashtagsTitle')}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#5e7368]">
              {t(locale, 'settings.stripHashtagsDesc')}
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.stripFilenameHashtags ?? true}
            onChange={(e) => onUpdateSettings({ stripFilenameHashtags: e.target.checked })}
            className="h-4 w-4 accent-[#176249]"
          />
        </label>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="space-y-3 rounded-2xl border border-[#d5e2db] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-bold text-[#17251f]">
            {t(locale, 'settings.shortcutsTitle')}
          </div>
          <button
            type="button"
            onClick={() =>
              chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }).catch(() => {})
            }
            className="text-xs font-semibold text-[#176249] hover:underline"
          >
            {t(locale, 'settings.shortcutsCustomize')}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(
            [
              ['capture-region', '✂️', t(locale, 'settings.shortcutRegion')],
              ['capture-visible', '🖼️', t(locale, 'settings.shortcutVisible')],
              ['capture-fullpage', '📜', t(locale, 'settings.shortcutFullpage')],
              ['toggle-blacklist', '🙈', t(locale, 'settings.shortcutBlacklist')],
            ] as const
          ).map(([cmdName, icon, label]) => {
            const bound = commandKeys[cmdName];
            return (
              <div
                key={cmdName}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#e6eee9] bg-[#f8faf8] px-3 py-2 text-xs"
              >
                <span className="font-medium text-[#17251f]">
                  {icon} {label}
                </span>
                <kbd
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    bound
                      ? 'border-[#cbd8d0] bg-white text-[#17251f]'
                      : 'border-dashed border-[#cbd8d0] bg-transparent font-sans font-normal text-[#7a8c84]'
                  }`}
                >
                  {bound || t(locale, 'settings.shortcutUnset')}
                </kbd>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
