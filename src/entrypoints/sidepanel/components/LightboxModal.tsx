import React from 'react';
import { ChevronLeft, ChevronRight, Music, X } from 'lucide-react';
import { formatBytes } from '../../../lib/filename';
import { t } from '../../../lib/i18n';
import type { MediaCandidate, ResolvedLocale } from '../../../lib/types';

interface LightboxModalProps {
  item: MediaCandidate;
  index: number;
  total: number;
  selected: boolean;
  locale: ResolvedLocale;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleSelect: () => void;
}

export function LightboxModal({
  item,
  index,
  total,
  selected,
  locale,
  onClose,
  onPrev,
  onNext,
  onToggleSelect,
}: LightboxModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#17251f]/70 p-3"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#cbd8d0] px-3 py-2 text-xs font-bold">
          <span className="truncate">
            {item.filename} ({index + 1}/{total})
          </span>
          <button onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-2 overflow-auto bg-[#f3f6f4] p-3">
          {item.kind === 'video' && !item.requiresMux && item.format !== 'HLS' ? (
            <video
              key={item.id}
              src={item.url}
              poster={item.previewUrl}
              controls
              autoPlay
              playsInline
              className="max-h-[55vh] max-w-full rounded border border-[#cbd8d0] bg-black"
            />
          ) : item.kind === 'audio' ? (
            <div className="w-full space-y-2 rounded-lg border border-[#cbd8d0] bg-white p-4 text-center">
              <Music className="mx-auto h-8 w-8 text-[#6b21a8]" />
              <audio key={item.id} src={item.url} controls className="w-full" />
            </div>
          ) : item.previewUrl ? (
            <img
              src={item.previewUrl}
              alt={item.filename}
              className="max-h-[55vh] max-w-full rounded border border-[#cbd8d0] object-contain"
            />
          ) : (
            <div className="p-8 text-xs text-[#4d5e56]">{t(locale, 'lightbox.noPreview')}</div>
          )}

          {item.format === 'HLS' ? (
            <div className="rounded-full bg-[#e3eee8] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#176249]">
              {t(locale, 'lightbox.hlsBadge')}
            </div>
          ) : item.requiresMux ? (
            <div className="rounded-full bg-[#faede0] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#85411f]">
              {t(locale, 'lightbox.dashBadge')}
            </div>
          ) : null}

          <div className="text-center text-[11px] text-[#4d5e56]">
            {[
              item.format,
              item.qualityLabel,
              item.width && item.height ? `${item.width}×${item.height}` : null,
              item.durationSec
                ? `${Math.floor(item.durationSec / 60)}:${String(item.durationSec % 60).padStart(2, '0')}`
                : null,
              item.sizeBytes ? formatBytes(item.sizeBytes) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#cbd8d0] bg-white px-3 py-2">
          <div className="flex gap-1">
            <button
              onClick={onPrev}
              className="rounded border border-[#cbd8d0] p-1 hover:bg-[#e3eee8]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={onNext}
              className="rounded border border-[#cbd8d0] p-1 hover:bg-[#e3eee8]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={onToggleSelect}
            className="rounded-md bg-[#176249] px-3 py-1 text-xs font-semibold text-white"
          >
            {selected ? t(locale, 'lightbox.deselect') : t(locale, 'lightbox.select')}
          </button>
        </div>
      </div>
    </div>
  );
}
