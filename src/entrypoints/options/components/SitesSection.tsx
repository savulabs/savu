import React, { useState } from 'react';
import { t } from '../../../lib/i18n';
import { toggleUploadInterceptHost, toggleUploadInterceptPage } from '../../../lib/storage';
import type { ResolvedLocale, SavuSettings } from '../../../lib/types';

interface SitesSectionProps {
  locale: ResolvedLocale;
  settings: SavuSettings;
  onHydrate: () => Promise<void>;
  onNotify: (msg: string) => void;
  onToggleHostBlacklist: (host: string, blocked: boolean) => Promise<void>;
  onToggleDisabledPage: (pageKey: string, disabled: boolean) => Promise<void>;
}

export function SitesSection({
  locale,
  settings,
  onHydrate,
  onNotify,
  onToggleHostBlacklist,
  onToggleDisabledPage,
}: SitesSectionProps) {
  const [manualInterceptHost, setManualInterceptHost] = useState('');

  const handleAddManualInterceptHost = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = manualInterceptHost.trim();
    if (!raw) return;
    let host = raw;
    try {
      const parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
      host = parsed.hostname;
    } catch {
      host = raw.replace(/^https?:\/\//i, '').split('/')[0];
    }
    if (!host) return;
    await toggleUploadInterceptHost(host, true);
    setManualInterceptHost('');
    await onHydrate();
    onNotify(t(locale, 'settings.uploadInterceptAdded', { target: host }));
  };

  return (
    <>
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-[#17251f]">
          {t(locale, 'options.navSites')}
        </h1>
        <p className="mt-1 text-xs text-[#5e7368]">{t(locale, 'options.sitesDesc')}</p>
      </div>

      {/* Upload Interception Allowlist */}
      <section className="space-y-3 rounded-2xl border border-[#d5e2db] bg-white p-5">
        <div>
          <h2 className="text-sm font-bold text-[#17251f]">
            {t(locale, 'settings.uploadInterceptTitle')}
          </h2>
          <p className="mt-0.5 text-xs text-[#5e7368]">
            {t(locale, 'settings.uploadInterceptDesc')}
          </p>
        </div>

        <form onSubmit={handleAddManualInterceptHost} className="flex items-center gap-2">
          <input
            type="text"
            value={manualInterceptHost}
            onChange={(e) => setManualInterceptHost(e.target.value)}
            placeholder={t(locale, 'options.addDomainPlaceholder')}
            className="min-w-0 flex-1 rounded-lg border border-[#cbd8d0] bg-white px-3 py-2 text-xs outline-none focus:border-[#176249]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#176249] px-4 py-2 text-xs font-bold text-white hover:bg-[#124f3a]"
          >
            + {t(locale, 'options.addDomainBtn')}
          </button>
        </form>

        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-bold text-[#17251f]">
              {t(locale, 'settings.uploadInterceptDomains')}
            </div>
            {(settings.uploadInterceptHosts ?? []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#d5e2db] p-3 text-xs text-[#5e7368]">
                {t(locale, 'settings.noUploadInterceptDomains')}
              </div>
            ) : (
              <div className="space-y-1.5">
                {(settings.uploadInterceptHosts ?? []).map((host) => (
                  <div
                    key={host}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#f4f8f5] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-mono">{host}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleUploadInterceptHost(host, false);
                        await onHydrate();
                        onNotify(t(locale, 'settings.uploadInterceptRemoved', { target: host }));
                      }}
                      className="flex-none text-[11px] font-semibold text-[#b91c1c] hover:underline"
                    >
                      {t(locale, 'common.remove')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-2 text-xs font-bold text-[#17251f]">
              {t(locale, 'settings.uploadInterceptPages')}
            </div>
            {(settings.uploadInterceptPages ?? []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#d5e2db] p-3 text-xs text-[#5e7368]">
                {t(locale, 'settings.noUploadInterceptPages')}
              </div>
            ) : (
              <div className="space-y-1.5">
                {(settings.uploadInterceptPages ?? []).map((p) => (
                  <div
                    key={p}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#f4f8f5] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-mono">{p}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleUploadInterceptPage(p, false);
                        await onHydrate();
                        onNotify(t(locale, 'settings.uploadInterceptRemoved', { target: p }));
                      }}
                      className="flex-none text-[11px] font-semibold text-[#b91c1c] hover:underline"
                    >
                      {t(locale, 'common.remove')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Blacklisted Domains & Pages */}
      <section className="space-y-3 rounded-2xl border border-[#d5e2db] bg-white p-5">
        <h2 className="text-sm font-bold text-[#17251f]">{t(locale, 'options.blacklistTitle')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-bold text-[#17251f]">
              {t(locale, 'settings.disabledDomains')}
            </div>
            {settings.blacklist.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#d5e2db] p-3 text-xs text-[#5e7368]">
                {t(locale, 'settings.noDisabledDomains')}
              </div>
            ) : (
              <div className="space-y-1.5">
                {settings.blacklist.map((host) => (
                  <div
                    key={host}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#f4f8f5] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-mono">{host}</span>
                    <button
                      type="button"
                      onClick={() => onToggleHostBlacklist(host, false)}
                      className="flex-none text-[11px] font-semibold text-[#176249] hover:underline"
                    >
                      {t(locale, 'common.restore')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-2 text-xs font-bold text-[#17251f]">
              {t(locale, 'settings.disabledPages')}
            </div>
            {settings.disabledPages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#d5e2db] p-3 text-xs text-[#5e7368]">
                {t(locale, 'settings.noDisabledPages')}
              </div>
            ) : (
              <div className="space-y-1.5">
                {settings.disabledPages.map((p) => (
                  <div
                    key={p}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#f4f8f5] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-mono">{p}</span>
                    <button
                      type="button"
                      onClick={() => onToggleDisabledPage(p, false)}
                      className="flex-none text-[11px] font-semibold text-[#176249] hover:underline"
                    >
                      {t(locale, 'common.restore')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
