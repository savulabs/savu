import { X } from 'lucide-react';
import React from 'react';
import { t } from '../../../lib/i18n';
import type { ResolvedLocale, SaveProgressInfo } from '../../../lib/types';

interface TransferProgressBarProps {
  transfers: SaveProgressInfo[];
  locale: ResolvedLocale;
  onCancel?: (recordId: string) => void;
}

export function TransferProgressBar({ transfers, locale, onCancel }: TransferProgressBarProps) {
  if (transfers.length === 0) return null;

  return (
    <div className="flex-none space-y-1.5 border-b border-[#cbd8d0] bg-[#f2f9f5] px-3 py-2">
      {transfers.slice(0, 2).map((p) => {
        const isActive =
          p.stage === 'downloading' || p.stage === 'muxing' || p.stage === 'uploading';
        return (
          <div key={p.recordId} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate font-semibold text-[#17251f]" title={p.filename}>
                {p.filename}
              </span>
              <div className="flex flex-none items-center gap-1.5">
                <span
                  className={`font-bold ${
                    p.stage === 'failed'
                      ? 'text-[#b91c1c]'
                      : p.stage === 'cancelled'
                        ? 'text-[#64748b]'
                        : p.stage === 'completed'
                          ? 'text-[#16a34a]'
                          : 'text-[#176249]'
                  }`}
                >
                  {p.stage === 'failed'
                    ? t(locale, 'common.failed')
                    : p.stage === 'cancelled'
                      ? t(locale, 'records.statusCancelled')
                      : `${p.percent}%`}
                </span>
                {isActive && onCancel && (
                  <button
                    type="button"
                    onClick={() => onCancel(p.recordId)}
                    title={t(locale, 'transfer.cancelBtn')}
                    className="inline-flex items-center gap-0.5 rounded border border-[#cbd8d0] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#4d5e56] transition hover:border-[#fca5a5] hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                  >
                    <X className="h-2.5 w-2.5" />
                    <span>{t(locale, 'transfer.cancelBtn')}</span>
                  </button>
                )}
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#d6e7de]">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  p.stage === 'failed'
                    ? 'bg-[#b91c1c]'
                    : p.stage === 'cancelled'
                      ? 'bg-[#94a3b8]'
                      : p.stage === 'completed'
                        ? 'bg-[#16a34a]'
                        : 'bg-[#176249]'
                }`}
                style={{ width: `${Math.max(4, p.percent)}%` }}
              />
            </div>
            <div className="truncate text-[10px] text-[#4d5e56]">{p.stageLabel}</div>
          </div>
        );
      })}
      {transfers.length > 2 && (
        <div className="text-[10px] text-[#4d5e56]">
          {t(locale, 'transfer.moreTasks', { count: transfers.length - 2 })}
        </div>
      )}
    </div>
  );
}
