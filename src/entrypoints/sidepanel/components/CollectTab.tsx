import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  Crop,
  Download,
  FileCode2,
  Loader2,
  Maximize2,
  Monitor,
  Music,
  Pause,
  Play,
  RefreshCw,
  ScrollText,
  Video,
} from 'lucide-react';
import { getDocLink } from '../../../lib/docs-links';
import { formatBytes, normalizeMediaUrl } from '../../../lib/filename';
import { t } from '../../../lib/i18n';
import type {
  ImageConvertMode,
  MediaCandidate,
  MediaKind,
  ResolvedLocale,
  SaveRecord,
  SaveTarget,
  ScreenshotMode,
} from '../../../lib/types';

export interface TargetOption {
  key: string;
  label: string;
  target: SaveTarget;
}

interface CollectTabProps {
  locale: ResolvedLocale;
  candidates: MediaCandidate[];
  visibleCandidates: MediaCandidate[];
  scanning: boolean;
  loadingMore: boolean;
  includeSmall: boolean;
  skipSavedOnSelectAll: boolean;
  kindFilter: 'all' | Exclude<MediaKind, 'html'>;
  selectedIds: Set<string>;
  savedByUrl: Map<string, SaveRecord[]>;
  playingAudioId: string | null;
  targetOptions: TargetOption[];
  selectedTargetKey: string;
  currentTargetOpt?: TargetOption;
  batchConvert: ImageConvertMode;
  savingBatch: boolean;
  willPackZip: boolean;
  appendedCount?: number;
  onDismissAppended?: () => void;
  onRefresh: () => void;
  onLoadMore: () => void;
  onSaveHtml: () => void;
  onCaptureScreenshot: (mode: ScreenshotMode) => void;
  onKindFilterChange: (k: 'all' | Exclude<MediaKind, 'html'>) => void;
  onSkipSavedChange: (v: boolean) => void;
  onIncludeSmallChange: (v: boolean) => void;
  onToggleSelect: (e: React.MouseEvent, id: string, idx: number) => void;
  onToggleAudioPreview: (item: MediaCandidate) => void;
  onOpenLightbox: (idx: number) => void;
  onBatchConvertChange: (m: ImageConvertMode) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onTargetChange: (key: string) => void;
  onBatchSave: () => void;
  onOpenDashboard: () => void;
}

export function CollectTab({
  locale,
  candidates,
  visibleCandidates,
  scanning,
  loadingMore,
  includeSmall,
  skipSavedOnSelectAll,
  kindFilter,
  selectedIds,
  savedByUrl,
  playingAudioId,
  targetOptions,
  selectedTargetKey,
  currentTargetOpt,
  batchConvert,
  savingBatch,
  willPackZip,
  appendedCount = 0,
  onDismissAppended,
  onRefresh,
  onLoadMore,
  onSaveHtml,
  onCaptureScreenshot,
  onKindFilterChange,
  onSkipSavedChange,
  onIncludeSmallChange,
  onToggleSelect,
  onToggleAudioPreview,
  onOpenLightbox,
  onBatchConvertChange,
  onSelectAll,
  onClearSelection,
  onTargetChange,
  onBatchSave,
  onOpenDashboard,
}: CollectTabProps) {
  const listMainRef = useRef<HTMLElement | null>(null);
  const [captureMenuOpen, setCaptureMenuOpen] = useState(false);

  return (
    <>
      <div className="flex-none space-y-2 border-b border-[#e1ebe5] bg-white/80 px-3 py-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] text-[#4d5e56]">
            <strong className="text-[#17251f]">
              {t(locale, 'collect.found', { count: candidates.length })}
            </strong>
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={onRefresh}
              disabled={scanning}
              className="inline-flex items-center gap-1 rounded-md border border-[#cbd8d0] bg-white px-2 py-1 text-[11px] font-semibold hover:bg-[#e3eee8]"
            >
              <RefreshCw className={`h-3 w-3 ${scanning ? 'animate-spin' : ''}`} />
              {t(locale, 'collect.refresh')}
            </button>
            <button
              onClick={onLoadMore}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                loadingMore
                  ? 'border-[#85411f] bg-[#faede0] text-[#85411f]'
                  : 'border-[#cbd8d0] bg-white hover:bg-[#e3eee8]'
              }`}
            >
              <Download className="h-3 w-3" />
              {loadingMore ? t(locale, 'collect.stop') : t(locale, 'collect.loadMore')}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setCaptureMenuOpen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                  captureMenuOpen
                    ? 'border-[#176249] bg-[#e3eee8] text-[#176249]'
                    : 'border-[#cbd8d0] bg-white hover:bg-[#e3eee8]'
                }`}
              >
                <Camera className="h-3 w-3" />
                <span>{t(locale, 'collect.pageCapture')}</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>
              {captureMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setCaptureMenuOpen(false)}
                  />
                  <div className="absolute top-full right-0 z-40 mt-1 w-44 rounded-lg border border-[#cbd8d0] bg-white p-1 shadow-lg">
                    {(
                      [
                        ['region', Crop, t(locale, 'shot.region')],
                        ['visible', Monitor, t(locale, 'shot.visible')],
                        ['fullpage', ScrollText, t(locale, 'shot.fullpage')],
                      ] as const
                    ).map(([mode, Icon, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setCaptureMenuOpen(false);
                          onCaptureScreenshot(mode);
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] font-medium text-[#17251f] hover:bg-[#e3eee8] hover:text-[#176249]"
                      >
                        <Icon className="h-3.5 w-3.5 flex-none text-[#176249]" />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                    <div className="my-1 h-px bg-[#e3ebe6]" />
                    <button
                      type="button"
                      onClick={() => {
                        setCaptureMenuOpen(false);
                        onSaveHtml();
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] font-medium text-[#17251f] hover:bg-[#e3eee8] hover:text-[#176249]"
                    >
                      <FileCode2 className="h-3.5 w-3.5 flex-none text-[#176249]" />
                      <span className="truncate">{t(locale, 'collect.saveHtmlTitle')}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex gap-1">
            {(
              [
                ['all', t(locale, 'collect.filterAll')],
                ['image', t(locale, 'collect.filterImage')],
                ['video', t(locale, 'collect.filterVideo')],
                ['audio', t(locale, 'collect.filterAudio')],
              ] as const
            ).map(([k, text]) => (
              <button
                key={k}
                onClick={() => onKindFilterChange(k)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  kindFilter === k
                    ? 'bg-[#176249] text-white'
                    : 'border border-[#cbd8d0] bg-white text-[#4d5e56]'
                }`}
              >
                {text}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-[10.5px] text-[#4d5e56]">
            <label className="flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={skipSavedOnSelectAll}
                onChange={(e) => onSkipSavedChange(e.target.checked)}
              />
              {t(locale, 'collect.skipSaved')}
            </label>
            <label className="flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={includeSmall}
                onChange={(e) => onIncludeSmallChange(e.target.checked)}
              />
              {t(locale, 'collect.includeSmall')}
            </label>
          </div>
        </div>
      </div>

      <main ref={listMainRef} className="flex-1 overflow-y-auto p-3">
        {appendedCount > 0 && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[#b9decb] bg-[#eaf5ef] px-2.5 py-1.5 text-[11px] text-[#14533e]">
            <span>{t(locale, 'collect.appendedNotice', { count: appendedCount })}</span>
            <div className="flex flex-none items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  listMainRef.current?.scrollTo({
                    top: listMainRef.current.scrollHeight,
                    behavior: 'smooth',
                  });
                  onDismissAppended?.();
                }}
                className="font-semibold text-[#176249] hover:underline"
              >
                {t(locale, 'collect.jumpBottom')}
              </button>
              <button
                type="button"
                onClick={onDismissAppended}
                className="text-[#4d5e56] hover:text-[#17251f]"
              >
                ✕
              </button>
            </div>
          </div>
        )}
        {visibleCandidates.length === 0 ? (
          scanning ? (
            <div className="rounded-lg border border-dashed border-[#cbd8d0] bg-white p-6 text-center text-xs text-[#4d5e56]">
              {t(locale, 'collect.scanning')}
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-[#d5e2db] bg-white p-4">
              <div className="text-xs font-bold text-[#17251f]">
                {t(locale, 'onboard.emptyTitle')}
              </div>
              <p className="text-[11px] leading-relaxed text-[#4d5e56]">
                {t(locale, 'onboard.emptyStep1')}
              </p>
              <p className="text-[11px] leading-relaxed text-[#5e7368]">
                {t(locale, 'onboard.emptyStep2')}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="rounded-lg bg-[#176249] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#124f3a]"
                >
                  {t(locale, 'onboard.connectBtn')}
                </button>
                <a
                  href={getDocLink('docs', locale)}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[#cbd8d0] bg-[#f8faf8] px-3 py-1.5 text-[11px] font-semibold text-[#176249] hover:bg-[#e3eee8]"
                >
                  {t(locale, 'onboard.guideBtn')}
                </a>
              </div>
            </div>
          )
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {visibleCandidates.map((item, idx) => {
              const selected = selectedIds.has(item.id);
              const savedList = savedByUrl.get(normalizeMediaUrl(item.url)) ?? [];
              const savedInCur = Boolean(
                currentTargetOpt &&
                  savedList.some((r) => r.target.storageId === currentTargetOpt.target.storageId),
              );
              return (
                <div
                  key={item.id}
                  onClick={(e) => onToggleSelect(e, item.id, idx)}
                  className={`group relative cursor-pointer overflow-hidden rounded-lg border bg-white transition select-none ${
                    selected
                      ? 'border-[#176249] ring-1 ring-[#176249]'
                      : 'border-[#cbd8d0] hover:border-[#176249]/60'
                  }`}
                >
                  <div className="relative aspect-[16/10] bg-[#e3eee8]">
                    {item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.filename}
                        draggable={false}
                        className="pointer-events-none h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : item.kind === 'video' && !item.requiresMux && item.format !== 'HLS' ? (
                      <video
                        src={item.url}
                        muted
                        preload="metadata"
                        playsInline
                        className="pointer-events-none h-full w-full bg-[#17251f] object-cover"
                      />
                    ) : item.kind === 'audio' ? (
                      <div className="grid h-full w-full place-items-center bg-[#f3e8ff] text-[#6b21a8]">
                        <Music className="h-7 w-7" />
                      </div>
                    ) : (
                      <div className="grid h-full w-full place-items-center text-[#176249]">
                        <Video className="h-7 w-7" />
                      </div>
                    )}
                    <span
                      className={`absolute top-1.5 left-1.5 grid h-4.5 w-4.5 place-items-center rounded border text-[10px] font-bold ${
                        selected
                          ? 'border-[#176249] bg-[#176249] text-white'
                          : 'border-[#cbd8d0] bg-white/90 text-transparent'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="absolute top-1.5 right-1.5 rounded bg-[#17251f]/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.format}
                    </span>
                    {savedInCur ? (
                      <span
                        title={t(locale, 'collect.savedHereTitle')}
                        className="absolute bottom-1.5 left-1.5 rounded bg-[#16a34a]/95 px-1.5 py-0.5 text-[9.5px] font-bold text-white"
                      >
                        {t(locale, 'collect.savedHere')}
                      </span>
                    ) : savedList.length > 0 ? (
                      <span
                        title={t(locale, 'collect.savedElsewhereTitle', {
                          storage: savedList[0].target.storageName,
                        })}
                        className="absolute bottom-1.5 left-1.5 rounded bg-[#4d5e56]/90 px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
                      >
                        {t(locale, 'collect.savedElsewhere')}
                      </span>
                    ) : null}

                    {item.kind === 'audio' ? (
                      <button
                        title={
                          playingAudioId === item.id
                            ? t(locale, 'collect.audioStop')
                            : t(locale, 'collect.audioPlay')
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleAudioPreview(item);
                        }}
                        className="absolute right-1.5 bottom-1.5 rounded bg-white/95 p-1 text-[#6b21a8] shadow hover:bg-[#6b21a8] hover:text-white"
                      >
                        {playingAudioId === item.id ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                      </button>
                    ) : item.kind === 'video' ? (
                      <button
                        title={
                          item.requiresMux
                            ? t(locale, 'collect.previewCoverTitle')
                            : t(locale, 'collect.previewVideoTitle')
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenLightbox(idx);
                        }}
                        className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded bg-[#17251f]/80 px-1.5 py-1 text-[10px] font-semibold text-white shadow hover:bg-[#176249]"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>{t(locale, 'collect.preview')}</span>
                      </button>
                    ) : (
                      <button
                        title={t(locale, 'collect.previewImageTitle')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenLightbox(idx);
                        }}
                        className="absolute right-1.5 bottom-1.5 hidden rounded bg-white/95 p-1 text-[#17251f] shadow group-hover:block hover:bg-[#176249] hover:text-white"
                      >
                        <Maximize2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <div className="p-1.5">
                    <div className="truncate text-[11px] font-semibold" title={item.filename}>
                      {item.filename}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] text-[#4d5e56]">
                      <span className="truncate">
                        {[
                          item.width && item.height
                            ? `${item.width}×${item.height}`
                            : item.qualityLabel,
                          item.durationSec
                            ? `${Math.floor(item.durationSec / 60)}:${String(item.durationSec % 60).padStart(2, '0')}`
                            : null,
                          item.sizeBytes ? formatBytes(item.sizeBytes) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || item.kind}
                      </span>
                      {item.format === 'HLS' ? (
                        <span className="flex-none rounded bg-[#e3eee8] px-1 font-semibold text-[#176249]">
                          HLS
                        </span>
                      ) : item.requiresMux ? (
                        <span className="flex-none rounded bg-[#faede0] px-1 text-[#85411f]">
                          DASH
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="flex-none space-y-2 border-t border-[#cbd8d0] bg-white p-3">
        <div className="flex items-center justify-between text-[11px]">
          <span>
            <strong>{t(locale, 'collect.selectedCount', { count: selectedIds.size })}</strong>
            {willPackZip && (
              <span className="ml-1 font-semibold text-[#176249]">
                {t(locale, 'collect.willPackZip')}
              </span>
            )}
          </span>
          <div className="flex items-center gap-1.5">
            <select
              value={batchConvert}
              onChange={(e) => onBatchConvertChange(e.target.value as ImageConvertMode)}
              className="rounded border border-[#cbd8d0] bg-white px-1.5 py-0.5 text-[11px]"
            >
              <option value="original">{t(locale, 'collect.convertOriginal')}</option>
              <option value="png">{t(locale, 'collect.convertPng')}</option>
              <option value="jpeg">{t(locale, 'collect.convertJpg')}</option>
            </select>
            <button
              onClick={onSelectAll}
              className="rounded border border-[#cbd8d0] px-2 py-0.5 hover:bg-[#e3eee8]"
            >
              {t(locale, 'collect.selectAll')}
            </button>
            <button
              onClick={onClearSelection}
              className="rounded border border-[#cbd8d0] px-2 py-0.5 hover:bg-[#e3eee8]"
            >
              {t(locale, 'common.clear')}
            </button>
          </div>
        </div>
        <div className="flex gap-1.5">
          <select
            value={selectedTargetKey}
            onChange={(e) => onTargetChange(e.target.value)}
            className="min-w-0 flex-1 rounded-md border border-[#cbd8d0] bg-white px-2 py-1.5 text-[11.5px]"
          >
            {targetOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            disabled={selectedIds.size === 0 || savingBatch}
            onClick={onBatchSave}
            className="inline-flex items-center gap-1 rounded-md bg-[#176249] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#124f3a] disabled:opacity-45"
          >
            {savingBatch && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {t(locale, 'collect.saveSelected')}
          </button>
        </div>
      </footer>
    </>
  );
}
