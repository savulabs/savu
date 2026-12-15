import { registerMp3Encoder } from '@mediabunny/mp3-encoder';
import { tr } from '../i18n';
import {
  BufferTarget,
  Conversion,
  HLS_FORMATS,
  Input,
  Mp3OutputFormat,
  Mp4OutputFormat,
  Output,
  StreamTarget,
  type StreamTargetChunk,
  UrlSource,
} from 'mediabunny';

let mp3EncoderRegistered = false;
const OPFS_TMP_PREFIX = 'savu_tmp_';

function ensureMp3Encoder(): void {
  if (mp3EncoderRegistered) return;
  registerMp3Encoder();
  mp3EncoderRegistered = true;
}

/**
 * Remove any leftover OPFS temp files created by interrupted downloads on Offscreen startup.
 */
export async function sweepStaleOpfsTempFiles(): Promise<void> {
  try {
    if (!navigator.storage?.getDirectory) return;
    const root = (await navigator.storage.getDirectory()) as FileSystemDirectoryHandle & {
      keys?: () => AsyncIterable<string>;
    };
    if (typeof root.keys !== 'function') return;
    for await (const name of root.keys()) {
      if (name.startsWith(OPFS_TMP_PREFIX)) {
        await root.removeEntry(name).catch(() => {});
      }
    }
  } catch {
    // ignore OPFS unavailable
  }
}

interface DiskBackedTarget {
  target: StreamTarget | BufferTarget;
  usedOpfs: boolean;
  finalizeBlob: (mime: string) => Promise<Blob>;
  cleanup: () => Promise<void>;
}

/**
 * Allocates an OPFS disk-backed StreamTarget so multi-GB HLS merges write chunks directly to
 * Chrome's private temp storage (~40-80 MB RAM peak instead of holding gigabytes in RAM).
 * Falls back cleanly to BufferTarget if OPFS is unavailable.
 */
async function createDiskBackedTarget(): Promise<DiskBackedTarget> {
  try {
    if (navigator.storage?.getDirectory) {
      const root = await navigator.storage.getDirectory();
      const tempName = `${OPFS_TMP_PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 8)}.bin`;
      const handle = await root.getFileHandle(tempName, { create: true });
      const fsWritable = await handle.createWritable();
      let closed = false;

      const writable = new WritableStream<StreamTargetChunk>({
        async write(chunk) {
          await fsWritable.write({
            type: 'write',
            position: chunk.position,
            data: chunk.data,
          });
        },
        async close() {
          if (!closed) {
            closed = true;
            await fsWritable.close();
          }
        },
        async abort() {
          if (!closed) {
            closed = true;
            await fsWritable.abort().catch(() => {});
          }
        },
      });

      const cleanup = async () => {
        if (!closed) {
          closed = true;
          await fsWritable.abort().catch(() => {});
        }
        await root.removeEntry(tempName).catch(() => {});
      };

      return {
        target: new StreamTarget(writable, {
          chunked: true,
          chunkSize: 8 * 1024 * 1024,
        }),
        usedOpfs: true,
        finalizeBlob: async (mime: string) => {
          if (!closed) {
            closed = true;
            await fsWritable.close();
          }
          const file = await handle.getFile();
          // Return disk-backed Blob with explicit MIME (0 bytes copied to RAM!)
          return file.type === mime ? file : file.slice(0, file.size, mime);
        },
        cleanup,
      };
    }
  } catch {
    // Fall through to in-memory BufferTarget
  }

  const bufferTarget = new BufferTarget();
  return {
    target: bufferTarget,
    usedOpfs: false,
    finalizeBlob: async (mime: string) => {
      if (!bufferTarget.buffer) {
        throw new Error(tr('rt.hlsEmptyOutput'));
      }
      return new Blob([bufferTarget.buffer], { type: mime });
    },
    cleanup: async () => {},
  };
}

function combineSignals(a?: AbortSignal | null, b?: AbortSignal | null): AbortSignal | undefined {
  if (a && b) {
    if (typeof AbortSignal.any === 'function') return AbortSignal.any([a, b]);
    const ac = new AbortController();
    const onAbort = () => ac.abort(a.aborted ? a.reason : b.reason);
    if (a.aborted || b.aborted) {
      onAbort();
    } else {
      a.addEventListener('abort', onAbort, { once: true });
      b.addEventListener('abort', onAbort, { once: true });
    }
    return ac.signal;
  }
  return a || b || undefined;
}

/**
 * Custom fetch wrapper for HLS manifests, keys, segments, and subtitle tracks.
 * Tries `credentials: 'omit'` first, falling back to `credentials: 'include'` on 401/403.
 */
function createResilientFetch(
  onBytesLoaded?: (deltaBytes: number) => void,
  signal?: AbortSignal,
): typeof fetch {
  const resilientFetch: typeof fetch = async (input, init) => {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const mergedSignal = combineSignals(init?.signal, signal);
    const baseInit: RequestInit = { ...init, signal: mergedSignal };
    let res: Response | null = null;
    try {
      res = await fetch(input, { ...baseInit, credentials: 'omit' });
      if (res.status === 401 || res.status === 403) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        res = await fetch(input, { ...baseInit, credentials: 'include' });
      }
    } catch (err) {
      if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        throw err;
      }
      res = await fetch(input, { ...baseInit, credentials: 'include' });
    }
    if (res.ok && onBytesLoaded) {
      const len = Number(res.headers.get('content-length')) || 0;
      if (len > 0) onBytesLoaded(len);
    }
    return res;
  };
  return resilientFetch;
}

interface ParsedSubtitleTrack {
  url: string;
  langTag: string;
}

function parseHlsAttrList(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Z0-9-]+)=("([^"]*)"|([^,]*))/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    attrs[m[1].toUpperCase()] = m[3] !== undefined ? m[3] : (m[4] || '').trim();
  }
  return attrs;
}

function sanitizeLangTag(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_\u4e00-\u9fa5-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
  return cleaned || `sub${fallbackIndex + 1}`;
}

function extractSubtitleTracksFromMaster(text: string, baseUrl: string): ParsedSubtitleTrack[] {
  const tracks: ParsedSubtitleTrack[] = [];
  const seenUrls = new Set<string>();
  const usedTags = new Set<string>();
  const lines = text.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith('#EXT-X-MEDIA:')) continue;
    const attrs = parseHlsAttrList(line.slice('#EXT-X-MEDIA:'.length));
    if (attrs.TYPE?.toUpperCase() !== 'SUBTITLES') continue;
    const uri = attrs.URI;
    if (!uri) continue;

    let resolvedUrl = '';
    try {
      resolvedUrl = new URL(uri, baseUrl).href;
    } catch {
      continue;
    }
    if (seenUrls.has(resolvedUrl)) continue;
    seenUrls.add(resolvedUrl);

    const baseTag = sanitizeLangTag(attrs.LANGUAGE || attrs.NAME || '', tracks.length);
    let langTag = baseTag;
    let suffix = 2;
    while (usedTags.has(langTag.toLowerCase())) {
      langTag = `${baseTag}_${suffix++}`;
    }
    usedTags.add(langTag.toLowerCase());
    tracks.push({ url: resolvedUrl, langTag });
    if (tracks.length >= 8) break;
  }

  return tracks;
}

function normalizeVttTimeToSrt(ts: string): string {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 2) {
    // MM:SS.mmm -> 00:MM:SS,mmm
    const [m, sec] = parts;
    const [s, ms = '000'] = sec.split('.');
    return `00:${m.padStart(2, '0')}:${s.padStart(2, '0')},${ms.padEnd(3, '0').slice(0, 3)}`;
  }
  if (parts.length === 3) {
    const [h, m, sec] = parts;
    const [s, ms = '000'] = sec.split('.');
    return `${h.padStart(2, '0')}:${m.padStart(2, '0')}:${s.padStart(2, '0')},${ms.padEnd(3, '0').slice(0, 3)}`;
  }
  return clean.replace('.', ',');
}

function convertMergedVttToSrt(vttChunks: string[]): { ext: 'srt' | 'vtt'; content: string } {
  const cues: Array<{ start: string; end: string; text: string }> = [];
  const seenCueKeys = new Set<string>();

  for (const chunk of vttChunks) {
    const blocks = chunk.replace(/^\uFEFF/, '').split(/\r?\n\r?\n+/);
    for (const rawBlock of blocks) {
      const lines = rawBlock
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter((l) => l.length > 0);
      if (lines.length === 0) continue;
      if (
        lines[0].startsWith('WEBVTT') ||
        lines[0].startsWith('NOTE') ||
        lines[0].startsWith('STYLE') ||
        lines[0].startsWith('REGION')
      ) {
        continue;
      }

      const timeIdx = lines.findIndex((l) => l.includes('-->'));
      if (timeIdx === -1) continue;
      const timeMatch = lines[timeIdx].match(
        /(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})/,
      );
      if (!timeMatch) continue;

      const textLines = lines
        .slice(timeIdx + 1)
        .map((l) => l.replace(/<\/?(?:c|v|b|i|u|lang|ruby|rt)(?:\.[^>]*)?>/gi, '').trim())
        .filter(Boolean);
      if (textLines.length === 0) continue;

      const start = normalizeVttTimeToSrt(timeMatch[1]);
      const end = normalizeVttTimeToSrt(timeMatch[2]);
      const text = textLines.join('\n');
      const dedupeKey = `${start}|${end}|${text}`;
      if (seenCueKeys.has(dedupeKey)) continue;
      seenCueKeys.add(dedupeKey);
      cues.push({ start, end, text });
    }
  }

  if (cues.length === 0) {
    return { ext: 'vtt', content: vttChunks.join('\n\n') };
  }

  const srt = cues
    .map((c, idx) => `${idx + 1}\n${c.start} --> ${c.end}\n${c.text}`)
    .join('\n\n');
  return { ext: 'srt', content: `${srt}\n` };
}

export interface HlsSubtitleAsset {
  langTag: string;
  ext: 'srt' | 'vtt';
  content: string;
  mime: string;
}

async function downloadHlsSubtitles(
  tracks: ParsedSubtitleTrack[],
  fetchFn: typeof fetch,
): Promise<HlsSubtitleAsset[]> {
  const results: HlsSubtitleAsset[] = [];

  for (const track of tracks) {
    try {
      const res = await fetchFn(track.url);
      if (!res.ok) continue;
      const playlistText = await res.text();
      const baseUrl = res.url || track.url;

      if (playlistText.includes('#EXTM3U')) {
        // Segmented WebVTT playlist (.m3u8 listing .vtt segments)
        const segUrls: string[] = [];
        for (const rawLine of playlistText.split(/\r?\n/)) {
          const line = rawLine.trim();
          if (!line || line.startsWith('#')) continue;
          try {
            segUrls.push(new URL(line, baseUrl).href);
          } catch {
            // ignore invalid segment line
          }
        }
        if (segUrls.length === 0) continue;

        const chunks: string[] = new Array(segUrls.length).fill('');
        const batchSize = 4;
        for (let i = 0; i < segUrls.length; i += batchSize) {
          const slice = segUrls.slice(i, i + batchSize);
          await Promise.all(
            slice.map(async (segUrl, offset) => {
              try {
                const segRes = await fetchFn(segUrl);
                if (segRes.ok) {
                  chunks[i + offset] = await segRes.text();
                }
              } catch {
                // skip failed single subtitle segment
              }
            }),
          );
        }
        const validChunks = chunks.filter(Boolean);
        if (validChunks.length === 0) continue;
        const converted = convertMergedVttToSrt(validChunks);
        results.push({
          langTag: track.langTag,
          ext: converted.ext,
          content: converted.content,
          mime: converted.ext === 'srt' ? 'application/x-subrip; charset=utf-8' : 'text/vtt; charset=utf-8',
        });
      } else if (playlistText.trim().length > 0) {
        // Direct single .vtt or .srt file
        const isAlreadySrt = !playlistText.trimStart().startsWith('WEBVTT') && /\.srt(?:$|\?)/i.test(track.url);
        if (isAlreadySrt) {
          results.push({
            langTag: track.langTag,
            ext: 'srt',
            content: playlistText,
            mime: 'application/x-subrip; charset=utf-8',
          });
        } else {
          const converted = convertMergedVttToSrt([playlistText]);
          results.push({
            langTag: track.langTag,
            ext: converted.ext,
            content: converted.content,
            mime: converted.ext === 'srt' ? 'application/x-subrip; charset=utf-8' : 'text/vtt; charset=utf-8',
          });
        }
      }
    } catch {
      // Ignore individual subtitle track fetch failure so main video still succeeds
    }
  }

  return results;
}

/**
 * Preflight check on an M3U8 URL:
 * 1) Validates #EXTM3U header
 * 2) Rejects unbounded live streams (no #EXT-X-ENDLIST)
 * 3) Extracts any separate `#EXT-X-MEDIA:TYPE=SUBTITLES` tracks from Master playlists
 */
async function preflightInspectM3u8(
  m3u8Url: string,
  fetchFn: typeof fetch,
): Promise<{ subtitleTracks: ParsedSubtitleTrack[] }> {
  const res = await fetchFn(m3u8Url);
  if (!res.ok) {
    throw new Error(tr('rt.hlsManifestFailed', { status: res.status }));
  }
  const text = await res.text();
  if (!text.includes('#EXTM3U')) {
    throw new Error(tr('rt.hlsInvalidPlaylist'));
  }
  const isMaster = text.includes('#EXT-X-STREAM-INF');
  if (!isMaster && text.includes('#EXTINF') && !text.includes('#EXT-X-ENDLIST')) {
    throw new Error(tr('rt.hlsLiveUnsupported'));
  }
  const subtitleTracks = isMaster ? extractSubtitleTracksFromMaster(text, res.url || m3u8Url) : [];
  return { subtitleTracks };
}

export interface HlsRemuxProgress {
  /** 0..1 overall progress */
  progress: number;
  bytesLoaded: number;
  detectedKind: 'video' | 'audio';
}

export interface HlsRemuxResult {
  /** Disk-backed OPFS File/Blob (or fallback Blob) so multi-GB files don't exhaust RAM */
  blob: Blob;
  mime: string;
  ext: 'mp4' | 'mp3';
  format: 'MP4' | 'MP3';
  kind: 'video' | 'audio';
  subtitles: HlsSubtitleAsset[];
  /** Call after upload/download finishes to remove the temporary OPFS disk file */
  cleanup: () => Promise<void>;
}

/**
 * Downloads an HLS (.m3u8) VOD stream and streams the merged output directly to OPFS disk
 * (preventing OOM on multi-GB movies):
 * - Video stream -> lossless `.mp4`
 * - Audio-only stream -> `.mp3`
 * - Optionally downloads separate `#EXT-X-MEDIA:TYPE=SUBTITLES` tracks as `.srt` / `.vtt`
 */
export async function remuxHlsStream(
  m3u8Url: string,
  options?: {
    downloadSubtitles?: boolean;
    onProgress?: (info: HlsRemuxProgress) => void;
    signal?: AbortSignal;
  },
): Promise<HlsRemuxResult> {
  const onProgress = options?.onProgress;
  const signal = options?.signal;
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  let bytesLoaded = 0;
  let lastProgress = 0;
  let detectedKind: 'video' | 'audio' = 'video';
  const fetchFn = createResilientFetch((delta) => {
    bytesLoaded += delta;
    onProgress?.({ progress: lastProgress, bytesLoaded, detectedKind });
  }, signal);

  const { subtitleTracks } = await preflightInspectM3u8(m3u8Url, fetchFn);

  const source = new UrlSource(m3u8Url, {
    fetchFn,
    parallelism: 4,
    // Keep read-ahead cache compact (16 MiB) for low memory footprint on multi-GB movies
    maxCacheSize: 16 * 1024 * 1024,
    getRetryDelay: (attempts) => (attempts < 2 ? 0.6 * (attempts + 1) : null),
  });

  const input = new Input({
    formats: HLS_FORMATS,
    source,
    formatOptions: {
      hls: {
        offsetTimestampsByDateTime: false,
      },
    },
  });

  const diskTarget = await createDiskBackedTarget();

  try {
    const videoTracks = await input.getVideoTracks();
    const audioTracks = await input.getAudioTracks();

    let bestVideo = videoTracks[0] ?? null;
    if (videoTracks.length > 1) {
      const scored = await Promise.all(
        videoTracks.map(async (track) => {
          try {
            const [w, h] = await Promise.all([track.getCodedWidth(), track.getCodedHeight()]);
            return { track, area: (w || 0) * (h || 0) };
          } catch {
            return { track, area: 0 };
          }
        }),
      );
      scored.sort((a, b) => b.area - a.area);
      bestVideo = scored[0]?.track ?? bestVideo;
    }
    const primaryAudio = audioTracks[0] ?? null;

    if (!bestVideo && !primaryAudio) {
      throw new Error(tr('rt.hlsNoTracks'));
    }

    const isAudioOnly = !bestVideo && Boolean(primaryAudio);
    detectedKind = isAudioOnly ? 'audio' : 'video';

    if (isAudioOnly) {
      ensureMp3Encoder();
    }

    const output = new Output({
      format: isAudioOnly
        ? new Mp3OutputFormat()
        : // Use fastStart: false with OPFS StreamTarget so multi-GB MP4s stream straight to disk with O(1) RAM
          new Mp4OutputFormat({ fastStart: diskTarget.usedOpfs ? false : 'in-memory' }),
      target: diskTarget.target,
    });

    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'all',
      showWarnings: false,
      video: (track) => {
        if (isAudioOnly || track !== bestVideo) {
          return { discard: true };
        }
        return {};
      },
      audio: (track) => {
        if (track !== primaryAudio) {
          return { discard: true };
        }
        if (isAudioOnly) {
          return { codec: 'mp3', bitrate: 192_000 };
        }
        return {};
      },
    });

    if (!conversion.isValid) {
      const reasons = conversion.discardedTracks
        .map((d) => d.reason)
        .filter(Boolean)
        .join(', ');
      const reasonSuffix = reasons ? ` (${reasons})` : '';
      throw new Error(
        isAudioOnly
          ? tr('rt.hlsMergeAudioFailed', { reason: reasonSuffix })
          : tr('rt.hlsMergeVideoFailed', { reason: reasonSuffix }),
      );
    }

    conversion.onProgress = (progress) => {
      lastProgress = Math.max(0, Math.min(1, progress));
      onProgress?.({ progress: lastProgress, bytesLoaded, detectedKind });
    };

    const onAbort = () => {
      void conversion.cancel().catch(() => {});
    };
    if (signal) {
      if (signal.aborted) {
        await conversion.cancel().catch(() => {});
        throw new DOMException('Aborted', 'AbortError');
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    const subtitlesPromise =
      options?.downloadSubtitles && !isAudioOnly && subtitleTracks.length > 0
        ? downloadHlsSubtitles(subtitleTracks, fetchFn)
        : Promise.resolve<HlsSubtitleAsset[]>([]);

    let subtitles: HlsSubtitleAsset[] = [];
    try {
      [, subtitles] = await Promise.all([conversion.execute(), subtitlesPromise]);
    } finally {
      signal?.removeEventListener('abort', onAbort);
    }

    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const mime = isAudioOnly ? 'audio/mpeg' : 'video/mp4';
    const blob = await diskTarget.finalizeBlob(mime);
    if (blob.size === 0) {
      throw new Error(tr('rt.hlsEmptyOutput'));
    }

    return {
      blob,
      mime,
      ext: isAudioOnly ? 'mp3' : 'mp4',
      format: isAudioOnly ? 'MP3' : 'MP4',
      kind: detectedKind,
      subtitles,
      cleanup: diskTarget.cleanup,
    };
  } catch (err) {
    await diskTarget.cleanup();
    throw err;
  } finally {
    input.dispose();
  }
}
