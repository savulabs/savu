import React, { useMemo, useState } from 'react';
import { ExternalLink, RotateCcw, Search, X } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { formatBytes, formatDateKey } from '../../../lib/filename';
import { getStorageDisplayName, t } from '../../../lib/i18n';
import { clearFinishedRecords, getStorageHomeUrl } from '../../../lib/storage';
import type {
  MediaKind,
  ResolvedLocale,
  SaveProgressInfo,
  SaveRecord,
  StorageProfile,
} from '../../../lib/types';

interface RecordsTabProps {
  locale: ResolvedLocale;
  records: SaveRecord[];
  storages: StorageProfile[];
  progressMap: Record<string, SaveProgressInfo>;
  onHydrate: () => Promise<void>;
  onNotify: (msg: string) => void;
  onCancel?: (recordId: string) => void;
}

export function RecordsTab({
  locale,
  records,
  storages,
  progressMap,
  onHydrate,
  onNotify,
  onCancel,
}: RecordsTabProps) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | MediaKind>('all');
  const [storageId, setStorageId] = useState<string>('all');
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [onlyFailed, setOnlyFailed] = useState(false);

  const groupedRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    const todayKey = formatDateKey(now);
    const yesterdayKey = formatDateKey(now - 86_400_000);

    const filtered = records.filter((r) => {
      if (kind !== 'all' && r.kind !== kind) return false;
      if (storageId !== 'all' && r.target.storageId !== storageId) return false;
      if (onlyFailed && r.status !== 'failed') return false;
      if (dateRange === 'today' && formatDateKey(r.createdAt) !== todayKey) return false;
      if (dateRange === '7d' && now - r.createdAt > 7 * 86_400_000) return false;
      if (dateRange === '30d' && now - r.createdAt > 30 * 86_400_000) return false;
      if (
        q &&
        !`${r.actualFilename} ${r.sourceHost} ${r.sourcePageTitle} ${r.target.storageName} ${r.target.dir}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    const groups = new Map<string, SaveRecord[]>();
    for (const rec of filtered) {
      const key = formatDateKey(rec.createdAt);
      const label =
        key === todayKey
          ? t(locale, 'records.todayGroup', { date: key })
          : key === yesterdayKey
            ? t(locale, 'records.yesterdayGroup', { date: key })
            : key;
      const list = groups.get(label) ?? [];
      list.push(rec);
      groups.set(label, list);
    }
    return Array.from(groups.entries());
  }, [records, query, kind, storageId, dateRange, onlyFailed, locale]);

  const handleRetry = async (rec: SaveRecord) => {
    if (rec.kind === 'html') {
      onNotify(t(locale, 'records.retryHtmlHint'));
      return;
    }
    onNotify(t(locale, 'records.retrying', { file: rec.originalFilename }));
    const res = await chrome.runtime.sendMessage({
      type: 'SAVU_SAVE_MEDIA',
      payload: {
        candidate: {
          id: `retry:${rec.id}`,
          kind: rec.kind,
          url: rec.sourceUrl,
          filename: rec.originalFilename,
          format: rec.format,
        },
        target: rec.target,
        entryPoint: rec.entryPoint,
        pageUrl: rec.sourcePageUrl,
        pageTitle: rec.sourcePageTitle,
      },
    });
    if (res?.ok) onNotify(t(locale, 'records.retryOk', { file: res.record.actualFilename }));
    else
      onNotify(
        t(locale, 'records.retryFail', {
          error: res?.record?.errorMessage || t(locale, 'common.unknownError'),
        }),
      );
    await onHydrate();
  };

  return (
    <main className="flex-1 space-y-2 overflow-y-auto p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#4d5e56]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, 'records.searchPlaceholder')}
          className="w-full rounded-md border border-[#cbd8d0] bg-white py-1.5 pr-2.5 pl-8 text-xs"
        />
      </div>

      <div className="flex flex-wrap gap-1">
        {(
          [
            ['all', t(locale, 'collect.filterAll')],
            ['image', t(locale, 'collect.filterImage')],
            ['video', t(locale, 'collect.filterVideo')],
            ['audio', t(locale, 'collect.filterAudio')],
            ['html', 'HTML'],
          ] as const
        ).map(([k, text]) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              kind === k
                ? 'bg-[#176249] text-white'
                : 'border border-[#cbd8d0] bg-white text-[#4d5e56]'
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
        <select
          value={storageId}
          onChange={(e) => setStorageId(e.target.value)}
          className="rounded-md border border-[#cbd8d0] bg-white px-2 py-1 text-[11px]"
        >
          <option value="all">{t(locale, 'records.allStorages')}</option>
          {storages.map((s) => (
            <option key={s.id} value={s.id}>
              {t(locale, 'records.onlyStorage', { name: getStorageDisplayName(s, locale) })}
            </option>
          ))}
        </select>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as 'all' | 'today' | '7d' | '30d')}
          className="rounded-md border border-[#cbd8d0] bg-white px-2 py-1 text-[11px]"
        >
          <option value="all">{t(locale, 'records.dateAll')}</option>
          <option value="today">{t(locale, 'records.dateToday')}</option>
          <option value="7d">{t(locale, 'records.date7d')}</option>
          <option value="30d">{t(locale, 'records.date30d')}</option>
        </select>
        <button
          onClick={async () => {
            await clearFinishedRecords();
            await onHydrate();
          }}
          className="rounded-md border border-[#cbd8d0] bg-white px-2 py-1 text-[11px] hover:bg-[#e3eee8]"
        >
          {t(locale, 'common.clear')}
        </button>
      </div>

      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#4d5e56]">
        <input
          type="checkbox"
          checked={onlyFailed}
          onChange={(e) => setOnlyFailed(e.target.checked)}
        />
        {t(locale, 'records.onlyFailed')}
      </label>

      {groupedRecords.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#cbd8d0] bg-white p-6 text-center text-xs text-[#4d5e56]">
          {t(locale, 'records.empty')}
        </div>
      ) : (
        groupedRecords.map(([dateLabel, items]) => (
          <section key={dateLabel} className="space-y-1.5">
            <div className="flex items-center justify-between pt-1 text-[11px] font-bold text-[#4d5e56]">
              <span>{dateLabel}</span>
              <span>{t(locale, 'records.itemsCount', { count: items.length })}</span>
            </div>
            {items.map((rec) => (
              <div
                key={rec.id}
                className="rounded-lg border border-[#cbd8d0] bg-white p-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold" title={rec.actualFilename}>
                      {rec.actualFilename}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#4d5e56]">
                      <BrandLogo brand={rec.target.storageBrand || 'local'} size="sm" />
                      <span className="truncate">
                        {rec.target.storageName} · {rec.actualPath || rec.target.dir || '/'}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[#4d5e56]">
                      <span className="rounded bg-[#e3eee8] px-1.5 py-0.5 font-bold text-[#176249]">
                        {rec.kind.toUpperCase()}
                      </span>
                      <span>{rec.sourceHost}</span>
                      {rec.sizeBytes ? <span>· {formatBytes(rec.sizeBytes)}</span> : null}
                      <span>· {new Date(rec.createdAt).toLocaleTimeString()}</span>
                    </div>
                  </div>
                  <span
                    className={`flex-none rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      rec.status === 'completed'
                        ? 'bg-[#e3eee8] text-[#176249]'
                        : rec.status === 'failed'
                          ? 'bg-[#fee2e2] text-[#b91c1c]'
                          : rec.status === 'cancelled'
                            ? 'bg-[#f1f5f9] text-[#64748b]'
                            : 'bg-[#faede0] text-[#85411f]'
                    }`}
                  >
                    {rec.status === 'completed'
                      ? t(locale, 'records.statusCompleted')
                      : rec.status === 'failed'
                        ? t(locale, 'records.statusFailed')
                        : rec.status === 'cancelled'
                          ? t(locale, 'records.statusCancelled')
                          : t(locale, 'records.statusProcessing')}
                  </span>
                </div>

                {rec.status === 'processing' && progressMap[rec.id] && (
                  <div className="mt-1.5 space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e3eee8]">
                      <div
                        className="h-full rounded-full bg-[#176249] transition-all duration-200"
                        style={{ width: `${Math.max(5, progressMap[rec.id].percent)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#176249]">
                      <span className="truncate">{progressMap[rec.id].stageLabel}</span>
                      <span className="font-bold">{progressMap[rec.id].percent}%</span>
                    </div>
                  </div>
                )}

                {rec.errorMessage && (
                  <div className="mt-1.5 rounded bg-[#fee2e2]/60 px-2 py-1 text-[11px] text-[#b91c1c]">
                    {rec.errorMessage}
                  </div>
                )}

                <div className="mt-2 flex items-center gap-3">
                  {rec.status === 'processing' && onCancel && (
                    <button
                      type="button"
                      onClick={() => onCancel(rec.id)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#b91c1c] hover:underline"
                    >
                      <X className="h-3 w-3" /> {t(locale, 'transfer.cancelBtn')}
                    </button>
                  )}
                  {rec.sourcePageUrl && (
                    <a
                      href={rec.sourcePageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] text-[#176249] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" /> {t(locale, 'records.sourcePage')}
                    </a>
                  )}
                  {rec.downloadId !== undefined ? (
                    <button
                      onClick={() =>
                        chrome.runtime.sendMessage({
                          type: 'SAVU_OPEN_RECORD_LOCATION',
                          payload: { recordId: rec.id },
                        })
                      }
                      className="text-[11px] text-[#176249] hover:underline"
                    >
                      {t(locale, 'records.showInFolder')}
                    </button>
                  ) : (() => {
                    const matched = storages.find((s) => s.id === rec.target.storageId);
                    const homeUrl = getStorageHomeUrl(matched);
                    if (!homeUrl) return null;
                    return (
                      <button
                        type="button"
                        title={homeUrl}
                        onClick={() => chrome.tabs.create({ url: homeUrl }).catch(() => {})}
                        className="inline-flex items-center gap-0.5 text-[11px] text-[#176249] hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" /> {t(locale, 'records.openStorageHome')}
                      </button>
                    );
                  })()}
                  {(rec.status === 'failed' || rec.status === 'cancelled') && (
                    <button
                      onClick={() => handleRetry(rec)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#b91c1c] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" /> {t(locale, 'common.retry')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
        ))
      )}
    </main>
  );
}
