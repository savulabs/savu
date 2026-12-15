import React from 'react';
import { Loader2, X } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { getCloudProvider, type SupportedCloudBrand } from '../../../lib/cloud/registry';
import { getCloudDocUrl } from '../../../lib/docs-links';
import { t } from '../../../lib/i18n';
import type { CloudBrand, ResolvedLocale } from '../../../lib/types';

export type AuthModalCloudBrand = CloudBrand;

interface CloudAuthModalProps {
  brand: AuthModalCloudBrand;
  isReauth: boolean;
  setAsDefault: boolean;
  authorizing: boolean;
  error: string | null;
  locale: ResolvedLocale;
  onSetAsDefaultChange: (v: boolean) => void;
  onStartAuth: () => void;
  onClose: () => void;
}

export function CloudAuthModal({
  brand,
  isReauth,
  setAsDefault,
  authorizing,
  error,
  locale,
  onSetAsDefaultChange,
  onStartAuth,
  onClose,
}: CloudAuthModalProps) {
  const provider = getCloudProvider(brand);
  const title = provider
    ? t(locale, isReauth ? provider.localeKeys.reauthTitle : provider.localeKeys.title)
    : t(locale, 'cloud.115Title');

  return (
    <div className="fixed inset-0 z-[55] grid place-items-center bg-[#17251f]/50 p-4">
      <div className="w-full max-w-[440px] overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#cbd8d0] px-3.5 py-2.5 text-xs font-bold">
          <span className="flex items-center gap-2">
            <BrandLogo brand={brand} size="sm" />
            {title}
          </span>
          <button disabled={authorizing} onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4 text-xs">
          {provider ? (
            <>
              <div
                className={`space-y-1.5 rounded-lg border-l-4 ${provider.theme.bannerBorder} ${provider.theme.bannerBg} p-2.5 text-[11px] leading-relaxed ${provider.theme.bannerText}`}
              >
                <div>{t(locale, provider.localeKeys.desc)}</div>
                <a
                  href={getCloudDocUrl(provider.brand as SupportedCloudBrand, locale)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold underline underline-offset-2"
                >
                  {t(locale, provider.localeKeys.viewDocKey)}
                </a>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-[11.5px] font-semibold text-[#17251f]">
                <input
                  type="checkbox"
                  checked={setAsDefault}
                  onChange={(e) => onSetAsDefaultChange(e.target.checked)}
                />
                {t(locale, 'cloud.odSetDefault')}
              </label>

              {error && (
                <div className="rounded-lg border-l-4 border-[#b91c1c] bg-[#fee2e2] p-2.5 text-[11px] leading-relaxed text-[#b91c1c]">
                  {error}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="rounded-lg border-l-4 border-[#2563eb] bg-[#eff6ff] p-2.5 text-[11px] text-[#1e40af]">
                {t(locale, 'cloud.115Desc')}
              </div>
              <div className="text-[11px] text-[#4d5e56]">{t(locale, 'cloud.115Hint')}</div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#cbd8d0] bg-[#f8faf8] px-3.5 py-2.5">
          <button
            disabled={authorizing}
            onClick={onClose}
            className="rounded-md border border-[#cbd8d0] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            {provider ? t(locale, 'common.cancel') : t(locale, 'common.close')}
          </button>
          {provider && (
            <button
              disabled={authorizing}
              onClick={onStartAuth}
              className={`inline-flex items-center gap-1.5 rounded-md ${provider.theme.btnBg} px-3.5 py-1.5 text-xs font-semibold text-white ${provider.theme.btnHover} disabled:opacity-60`}
            >
              {authorizing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t(locale, authorizing ? provider.localeKeys.btnWait : provider.localeKeys.btnConnect)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
