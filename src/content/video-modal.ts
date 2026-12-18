import { formatBytes, sanitizeFilename } from '../lib/filename';
import { t } from '../lib/i18n';
import { formatDurationShort, type HlsManifestMeta } from '../lib/media/hls-meta';
import { findVideoPreviewUrl } from '../lib/media/media-detector';
import type { MediaCandidate, SaveTarget } from '../lib/types';
import type { ContentCtx } from './context';

interface DirectVideoMeta {
  width?: number;
  height?: number;
  durationSec?: number;
}

/** Extract numeric media ID shared between X/Twitter HLS URLs and poster image URLs */
function extractSocialVideoId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(/(?:amplify_video|ext_tw_video|tweet_video)(?:_thumb)?\/(\d{6,})/i);
  return m ? m[1] : null;
}

/** Collect poster URLs keyed by shared media ID (e.g. X/Twitter video_thumb IDs) from current DOM */
function collectDomPostersByVideoId(): Map<string, string> {
  const map = new Map<string, string>();
  const register = (url?: string | null) => {
    if (!url || !/^https?:/i.test(url)) return;
    const id = extractSocialVideoId(url);
    if (id && !map.has(id)) map.set(id, url);
  };
  document.querySelectorAll('video[poster]').forEach((v) => {
    register((v as HTMLVideoElement).poster);
  });
  document.querySelectorAll('img[src]').forEach((img) => {
    register((img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src);
  });
  return map;
}

export function openVideoConfirmModal(
  ctx: ContentCtx,
  candidates: MediaCandidate[],
  initialTarget: SaveTarget | null,
  isAmbiguous: boolean,
  hoveredVideoEl?: HTMLVideoElement,
) {
  if (candidates.length === 0) return;
  ctx.hideHover();
  ctx.menuEl.classList.remove('visible');

  const curLoc = ctx.loc();
  const targets = ctx.getAllWritableTargets();
  let selectedIdx = 0;
  let userEditedName = false;
  let userPickedStream = false;
  let matchedIdx = -1;
  let modalClosed = false;
  const hlsMetaMap = new Map<string, HlsManifestMeta>();
  const directMetaMap = new Map<string, DirectVideoMeta>();
  const probeVideos = new Set<HTMLVideoElement>();

  for (const c of candidates) {
    if (c.format !== 'HLS' && (c.width || c.height || c.durationSec)) {
      directMetaMap.set(c.url, {
        width: c.width,
        height: c.height,
        durationSec: c.durationSec,
      });
    }
  }

  const hoveredDuration =
    hoveredVideoEl && Number.isFinite(hoveredVideoEl.duration) && hoveredVideoEl.duration > 0.5
      ? hoveredVideoEl.duration
      : undefined;
  const hoveredHeight = hoveredVideoEl?.videoHeight || undefined;
  const hoveredPreview = hoveredVideoEl ? findVideoPreviewUrl(hoveredVideoEl) : undefined;
  const hoveredVideoId = extractSocialVideoId(hoveredPreview || hoveredVideoEl?.poster);
  const domPostersById = collectDomPostersByVideoId();

  const resolvePosterForCandidate = (c: MediaCandidate, idx: number): string | undefined => {
    if (c.previewUrl) return c.previewUrl;
    const vidId = extractSocialVideoId(c.url);
    if (vidId && domPostersById.has(vidId)) {
      return domPostersById.get(vidId);
    }
    if (candidates.length === 1 || idx === matchedIdx) {
      return hoveredPreview;
    }
    return undefined;
  };

  // Immediate exact match by shared media ID (e.g. X/Twitter tweet video ID) before async probes finish
  if (hoveredVideoId) {
    const idMatchIdx = candidates.findIndex((c) => extractSocialVideoId(c.url) === hoveredVideoId);
    if (idMatchIdx >= 0) {
      matchedIdx = idMatchIdx;
      selectedIdx = idMatchIdx;
    }
  }

  const splitFilename = (name: string) => {
    const dot = name.lastIndexOf('.');
    if (dot > 0 && dot >= name.length - 6) {
      return { stem: name.slice(0, dot), ext: name.slice(dot) };
    }
    return { stem: name, ext: '.mp4' };
  };

  ctx.modalMaskEl.innerHTML = '';
  let activeVideoEl: HTMLVideoElement | null = null;
  let activeAudioEl: HTMLAudioElement | null = null;

  const stopActiveMedia = () => {
    if (activeAudioEl) {
      activeAudioEl.pause();
      activeAudioEl.removeAttribute('src');
      activeAudioEl.load();
      activeAudioEl = null;
    }
    if (activeVideoEl) {
      activeVideoEl.pause();
      activeVideoEl.removeAttribute('src');
      activeVideoEl.load();
      activeVideoEl = null;
    }
  };

  const closeModal = () => {
    modalClosed = true;
    stopActiveMedia();
    for (const pv of probeVideos) {
      pv.removeAttribute('src');
      pv.load();
    }
    probeVideos.clear();
    ctx.modalMaskEl.classList.remove('visible');
    window.removeEventListener('keydown', onModalKey, true);
  };

  const onModalKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeModal();
    }
  };
  ctx.modalMaskEl.onclick = (ev) => {
    if (ev.target === ctx.modalMaskEl) closeModal();
  };
  window.addEventListener('keydown', onModalKey, true);

  const modal = document.createElement('div');
  modal.className = 'savu-modal savu-vc-modal';
  modal.onclick = (ev) => ev.stopPropagation();

  const head = document.createElement('div');
  head.className = 'savu-modal-head';
  const headTitle = document.createElement('span');
  headTitle.textContent = t(curLoc, 'vc.title');
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  closeBtn.onclick = closeModal;
  head.append(headTitle, closeBtn);

  const body = document.createElement('div');
  body.className = 'savu-modal-body';

  if (isAmbiguous && candidates.length > 1) {
    const tip = document.createElement('div');
    tip.className = 'savu-vc-tip';
    tip.textContent = t(curLoc, 'vc.ambiguousTip', { count: candidates.length });
    body.appendChild(tip);
  }

  const stage = document.createElement('div');
  stage.className = 'savu-vc-stage';
  body.appendChild(stage);

  const metaBar = document.createElement('div');
  metaBar.className = 'savu-vc-meta-bar';
  body.appendChild(metaBar);

  const streamsWrap = document.createElement('div');
  streamsWrap.className = 'savu-vc-streams';
  if (candidates.length > 1) {
    const streamField = document.createElement('div');
    streamField.className = 'savu-vc-field';
    const streamLabel = document.createElement('label');
    streamLabel.className = 'savu-vc-label';
    streamLabel.textContent = t(curLoc, 'vc.selectStream', { count: candidates.length });
    streamField.append(streamLabel, streamsWrap);
    body.appendChild(streamField);
  }

  const nameField = document.createElement('div');
  nameField.className = 'savu-vc-field';
  const nameLabel = document.createElement('label');
  nameLabel.className = 'savu-vc-label';
  nameLabel.textContent = t(curLoc, 'vc.filenameLabel');
  const nameRow = document.createElement('div');
  nameRow.className = 'savu-vc-name-row';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'savu-vc-input';
  nameInput.addEventListener('input', () => {
    userEditedName = true;
  });
  const extSpan = document.createElement('span');
  extSpan.className = 'savu-vc-ext';
  nameRow.append(nameInput, extSpan);
  nameField.append(nameLabel, nameRow);
  body.appendChild(nameField);

  const targetField = document.createElement('div');
  targetField.className = 'savu-vc-field';
  const targetLabel = document.createElement('label');
  targetLabel.className = 'savu-vc-label';
  targetLabel.textContent = t(curLoc, 'vc.targetLabel');
  const targetSelect = document.createElement('select');
  targetSelect.className = 'savu-vc-select';
  targets.forEach((item, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = `${item.label.replace(/^●\s*/, '')} · ${item.sub}`;
    targetSelect.appendChild(opt);
  });
  const initialIdx = initialTarget
    ? targets.findIndex(
        (x) =>
          x.target.storageId === initialTarget.storageId && x.target.dir === initialTarget.dir,
      )
    : 0;
  targetSelect.value = String(initialIdx >= 0 ? initialIdx : 0);
  targetField.append(targetLabel, targetSelect);
  body.appendChild(targetField);

  const renderMetaBar = () => {
    const cur = candidates[selectedIdx] || candidates[0];
    metaBar.innerHTML = '';
    const activeMeta = cur.format === 'HLS' ? hlsMetaMap.get(cur.url) : undefined;
    if (activeMeta) {
      const chips: string[] = [];
      if (selectedIdx === matchedIdx) chips.push(t(curLoc, 'vc.hlsMatched'));
      if (activeMeta.isMaster && activeMeta.variantCount) {
        chips.push(t(curLoc, 'vc.hlsMaster', { count: activeMeta.variantCount }));
      }
      if (activeMeta.isLive) chips.push(t(curLoc, 'vc.hlsLive'));
      if (activeMeta.width && activeMeta.height) {
        chips.push(`${activeMeta.width}×${activeMeta.height}`);
      } else if (activeMeta.height) {
        chips.push(`${activeMeta.height}P`);
      }
      if (activeMeta.durationSec) {
        chips.push(formatDurationShort(activeMeta.durationSec));
      }
      if (activeMeta.segmentCount) {
        chips.push(t(curLoc, 'vc.hlsSegs', { count: activeMeta.segmentCount }));
      }
      if (activeMeta.bandwidthKbps) {
        chips.push(
          activeMeta.bandwidthKbps >= 1000
            ? `${(activeMeta.bandwidthKbps / 1000).toFixed(1)} Mbps`
            : `${activeMeta.bandwidthKbps} kbps`,
        );
      }
      if (activeMeta.hasSubtitles) {
        chips.push('SRT');
      }
      for (const ch of chips) {
        const span = document.createElement('span');
        span.className = 'savu-vc-meta-chip';
        span.textContent = ch;
        metaBar.appendChild(span);
      }
      if (activeMeta.shortLabel) {
        const pathSpan = document.createElement('span');
        pathSpan.className = 'savu-vc-meta-path';
        pathSpan.textContent = activeMeta.shortLabel;
        pathSpan.title = cur.url;
        metaBar.appendChild(pathSpan);
      }
      metaBar.classList.add('visible');
      return;
    }

    const dm = directMetaMap.get(cur.url);
    const chips: string[] = [];
    if (selectedIdx === matchedIdx) chips.push(t(curLoc, 'vc.hlsMatched'));
    if (dm?.width && dm?.height) {
      chips.push(`${dm.width}×${dm.height}`);
    } else if (dm?.height) {
      chips.push(`${dm.height}P`);
    }
    if (dm?.durationSec) {
      chips.push(formatDurationShort(dm.durationSec));
    }
    if (cur.sizeBytes) {
      chips.push(formatBytes(cur.sizeBytes));
    }
    if (chips.length > 0) {
      for (const ch of chips) {
        const span = document.createElement('span');
        span.className = 'savu-vc-meta-chip';
        span.textContent = ch;
        metaBar.appendChild(span);
      }
      metaBar.classList.add('visible');
    } else {
      metaBar.classList.remove('visible');
    }
  };

  const renderStreamButtons = () => {
    streamsWrap.innerHTML = '';
    candidates.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `savu-vc-stream-btn${idx === selectedIdx ? ' active' : ''}`;
      const hm = item.format === 'HLS' ? hlsMetaMap.get(item.url) : undefined;
      const dm = item.format !== 'HLS' ? directMetaMap.get(item.url) : undefined;
      const prefix =
        idx === matchedIdx
          ? t(curLoc, 'vc.hlsMatched')
          : idx === 0 && isAmbiguous
            ? t(curLoc, 'vc.latestTag')
            : `#${idx + 1}`;

      let metaParts: Array<string | null | undefined>;
      if (item.format === 'HLS') {
        if (hm) {
          const resLabel = hm.height ? `${hm.height}P` : null;
          const durLabel = hm.durationSec ? formatDurationShort(hm.durationSec) : null;
          const extraLabel = hm.isLive
            ? t(curLoc, 'vc.hlsLive')
            : hm.isMaster && hm.variantCount
              ? t(curLoc, 'vc.hlsMaster', { count: hm.variantCount })
              : !resLabel && hm.segmentCount
                ? t(curLoc, 'vc.hlsSegs', { count: hm.segmentCount })
                : null;
          metaParts = [
            prefix,
            resLabel,
            durLabel,
            extraLabel || (!resLabel && !durLabel ? 'HLS' : null),
          ];
          btn.title = `${hm.shortLabel || item.url}`;
        } else {
          metaParts = [prefix, 'HLS'];
          btn.title = item.url;
        }
      } else {
        const h = dm?.height || item.height;
        const dur = dm?.durationSec || item.durationSec;
        metaParts = [
          prefix,
          item.format === 'DASH' && item.audioUrl ? t(curLoc, 'vc.muxTag') : item.format,
          h ? `${h}P` : null,
          dur ? formatDurationShort(dur) : null,
          item.sizeBytes ? formatBytes(item.sizeBytes) : null,
        ];
        btn.title = item.url;
      }
      btn.textContent = metaParts.filter(Boolean).join(' · ');
      btn.onclick = () => {
        userPickedStream = true;
        selectedIdx = idx;
        renderActiveStream();
      };
      streamsWrap.appendChild(btn);
    });
  };

  const recomputeBestMatch = (): boolean => {
    if (hoveredVideoId) {
      const idMatchIdx = candidates.findIndex((c) => extractSocialVideoId(c.url) === hoveredVideoId);
      if (idMatchIdx >= 0) {
        matchedIdx = idMatchIdx;
        if (!userPickedStream && selectedIdx !== idMatchIdx) {
          selectedIdx = idMatchIdx;
          return true;
        }
        return false;
      }
    }
    if (hoveredDuration === undefined) return false;
    let bestScore = Number.POSITIVE_INFINITY;
    let bestIdx = -1;
    candidates.forEach((c, idx) => {
      const hm = c.format === 'HLS' ? hlsMetaMap.get(c.url) : undefined;
      const dm = c.format !== 'HLS' ? directMetaMap.get(c.url) : undefined;
      const dur = hm?.durationSec ?? dm?.durationSec ?? c.durationSec;
      const h = hm?.height ?? dm?.height ?? c.height;
      if (dur && Number.isFinite(dur) && dur > 0) {
        const durDiff = Math.abs(dur - hoveredDuration);
        if (durDiff <= 1.8) {
          let score = durDiff;
          if (hoveredHeight && h && Math.abs(h - hoveredHeight) <= 16) {
            score -= 0.35;
          }
          if (score < bestScore) {
            bestScore = score;
            bestIdx = idx;
          }
        }
      }
    });
    if (bestIdx >= 0) {
      matchedIdx = bestIdx;
      if (!userPickedStream && selectedIdx !== bestIdx) {
        selectedIdx = bestIdx;
        return true;
      }
    }
    return false;
  };

  const renderActiveStream = () => {
    const cur = candidates[selectedIdx] || candidates[0];
    stopActiveMedia();
    stage.innerHTML = '';

    const renderAudioOnlyFallback = (srcUrl: string) => {
      stopActiveMedia();
      stage.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'savu-vc-audio-card';
      const badge = document.createElement('div');
      badge.style.cssText =
        'font-size:12px;font-weight:700;color:#a7f3d0;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.35);padding:4px 12px;border-radius:999px;';
      badge.textContent = `🎵 ${t(curLoc, 'vc.audioOnlyBadge')}`;
      const audio = document.createElement('audio');
      audio.src = srcUrl;
      audio.controls = true;
      audio.preload = 'metadata';
      activeAudioEl = audio;
      card.append(badge, audio);
      stage.appendChild(card);
    };

    const renderPosterFallback = (noteText: string) => {
      stopActiveMedia();
      stage.innerHTML = '';
      const posterSrc = resolvePosterForCandidate(cur, selectedIdx);
      if (posterSrc) {
        const img = document.createElement('img');
        img.src = posterSrc;
        img.alt = cur.filename;
        stage.appendChild(img);
      }
      const note = document.createElement('div');
      note.className = 'savu-vc-stage-note';
      note.textContent = noteText;
      stage.appendChild(note);
    };

    const isHls = cur.format === 'HLS';
    const isDash = cur.requiresMux && cur.format === 'DASH';
    const resolvedPoster = resolvePosterForCandidate(cur, selectedIdx);

    // Chrome/Edge 142+ natively play HLS (.m3u8) inside <video>; older browsers or CORS-restricted streams
    // gracefully fall back to the matched poster card on video error.
    {
      const vid = document.createElement('video');
      vid.src = cur.url;
      if (!isDash && resolvedPoster) vid.poster = resolvedPoster;
      vid.controls = true;
      vid.playsInline = true;
      vid.muted = Boolean(isDash && !cur.audioUrl);
      vid.preload = 'metadata';

      // When previewing a paired DASH stream, attach a synchronized hidden <audio> element
      // so the user can hear and verify the exact paired soundtrack before saving.
      let syncedAudio: HTMLAudioElement | null = null;
      if (isDash && cur.audioUrl) {
        syncedAudio = document.createElement('audio');
        syncedAudio.src = cur.audioUrl;
        syncedAudio.preload = 'metadata';
        syncedAudio.muted = vid.muted;
        syncedAudio.volume = vid.volume;
        activeAudioEl = syncedAudio;

        const syncPlay = () => {
          if (!syncedAudio || activeAudioEl !== syncedAudio) return;
          if (Number.isFinite(vid.currentTime)) {
            if (Math.abs(syncedAudio.currentTime - vid.currentTime) > 0.2) {
              syncedAudio.currentTime = vid.currentTime;
            }
          }
          syncedAudio.playbackRate = vid.playbackRate;
          syncedAudio.muted = vid.muted;
          syncedAudio.volume = vid.volume;
          syncedAudio.play().catch(() => {});
        };
        const syncPause = () => {
          if (syncedAudio && activeAudioEl === syncedAudio) syncedAudio.pause();
        };

        vid.addEventListener('play', syncPlay);
        vid.addEventListener('playing', syncPlay);
        vid.addEventListener('pause', syncPause);
        vid.addEventListener('waiting', syncPause);
        vid.addEventListener('ended', syncPause);
        vid.addEventListener('seeking', () => {
          if (syncedAudio && activeAudioEl === syncedAudio && Number.isFinite(vid.currentTime)) {
            syncedAudio.currentTime = vid.currentTime;
          }
        });
        vid.addEventListener('ratechange', () => {
          if (syncedAudio && activeAudioEl === syncedAudio) {
            syncedAudio.playbackRate = vid.playbackRate;
          }
        });
        vid.addEventListener('volumechange', () => {
          if (syncedAudio && activeAudioEl === syncedAudio) {
            syncedAudio.muted = vid.muted;
            syncedAudio.volume = vid.volume;
          }
        });
      }

      vid.addEventListener('loadedmetadata', () => {
        if (modalClosed || activeVideoEl !== vid) return;
        if (vid.videoWidth === 0 && vid.videoHeight === 0 && !isHls) {
          // Audio-only container detected by browser: switch to clean audio card
          renderAudioOnlyFallback(cur.url);
          return;
        }
        const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : undefined;
        if (isHls) {
          const prev = hlsMetaMap.get(cur.url);
          hlsMetaMap.set(cur.url, {
            url: cur.url,
            isMaster: prev?.isMaster ?? false,
            isLive: prev?.isLive ?? false,
            ...prev,
            width: prev?.width || vid.videoWidth || undefined,
            height: prev?.height || vid.videoHeight || undefined,
            durationSec: prev?.durationSec || dur,
          });
        } else {
          directMetaMap.set(cur.url, {
            width: vid.videoWidth || undefined,
            height: vid.videoHeight || undefined,
            durationSec: dur,
          });
        }
        const switched = recomputeBestMatch();
        if (switched) {
          renderActiveStream();
        } else {
          renderMetaBar();
          renderStreamButtons();
        }
      });
      vid.addEventListener('error', () => {
        if (modalClosed || activeVideoEl !== vid) return;
        renderPosterFallback(
          isHls
            ? t(curLoc, 'vc.hlsPreviewNote')
            : isDash
              ? t(curLoc, 'vc.dashPreviewNote')
              : t(curLoc, 'lightbox.noPreview'),
        );
      });
      activeVideoEl = vid;
      stage.appendChild(vid);

      if (isDash || isHls) {
        const note = document.createElement('div');
        note.className = 'savu-vc-stage-note';
        note.textContent = isHls
          ? t(curLoc, 'vc.hlsPreviewNote')
          : cur.audioUrl
            ? t(curLoc, 'vc.dashPairedBadge')
            : t(curLoc, 'vc.dashVideoOnlyBadge');
        stage.appendChild(note);
      }
    }

    const { stem, ext } = splitFilename(cur.filename);
    if (!userEditedName) {
      nameInput.value = stem;
    }
    extSpan.textContent = cur.format === 'HLS' ? '.mp4 / .mp3' : ext;

    renderMetaBar();
    renderStreamButtons();
  };

  // Asynchronously probe HLS .m3u8 playlists (tiny text files) to show real duration / resolution / segments
  const hlsUrls = candidates.filter((c) => c.format === 'HLS').map((c) => c.url);
  if (hlsUrls.length > 0) {
    chrome.runtime
      .sendMessage({
        type: 'SAVU_PROBE_HLS_META',
        payload: { urls: hlsUrls, pageUrl: location.href },
      })
      .then((res) => {
        if (modalClosed || !res?.ok || !res.metas) return;
        const metas = res.metas as Record<string, HlsManifestMeta>;
        for (const [u, meta] of Object.entries(metas)) {
          hlsMetaMap.set(u, meta);
        }
        const switched = recomputeBestMatch();
        if (switched) {
          renderActiveStream();
        } else {
          renderMetaBar();
          renderStreamButtons();
        }
      })
      .catch(() => {});
  }

  // Asynchronously probe non-HLS (MP4 / DASH) candidates' lightweight metadata when multiple streams exist
  // so we can display real resolution & duration on each pill and auto-match the currently hovered <video>.
  if (candidates.length > 1) {
    candidates.forEach((c, idx) => {
      if (c.format === 'HLS' || idx === selectedIdx) return;
      if (directMetaMap.get(c.url)?.durationSec && directMetaMap.get(c.url)?.height) return;
      const pv = document.createElement('video');
      pv.preload = 'metadata';
      pv.muted = true;
      pv.playsInline = true;
      probeVideos.add(pv);
      let settled = false;
      const cleanup = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        probeVideos.delete(pv);
        pv.removeAttribute('src');
        pv.load();
      };
      const timer = window.setTimeout(cleanup, 4500);
      pv.addEventListener(
        'loadedmetadata',
        () => {
          if (!modalClosed && (pv.videoWidth > 0 || (Number.isFinite(pv.duration) && pv.duration > 0))) {
            directMetaMap.set(c.url, {
              width: pv.videoWidth || undefined,
              height: pv.videoHeight || undefined,
              durationSec: Number.isFinite(pv.duration) && pv.duration > 0 ? pv.duration : undefined,
            });
            const switched = recomputeBestMatch();
            if (switched) {
              renderActiveStream();
            } else {
              renderMetaBar();
              renderStreamButtons();
            }
          }
          cleanup();
        },
        { once: true },
      );
      pv.addEventListener('error', cleanup, { once: true });
      pv.src = c.url;
    });
  }

  const foot = document.createElement('div');
  foot.className = 'savu-modal-foot';
  const btnCancel = document.createElement('button');
  btnCancel.type = 'button';
  btnCancel.className = 'savu-btn-secondary';
  btnCancel.textContent = t(curLoc, 'common.cancel');
  btnCancel.onclick = closeModal;

  const btnConfirm = document.createElement('button');
  btnConfirm.type = 'button';
  btnConfirm.className = 'savu-btn-primary';
  btnConfirm.textContent = t(curLoc, 'vc.confirmSave');

  const submitSave = () => {
    const cur = candidates[selectedIdx] || candidates[0];
    const chosenTarget =
      targets[Number(targetSelect.value)]?.target || initialTarget || ctx.getDefaultTarget();
    if (!chosenTarget) return;
    const { ext } = splitFilename(cur.filename);
    const cleanStem = sanitizeFilename(nameInput.value.trim());
    const finalFilename = cleanStem ? `${cleanStem}${ext}` : cur.filename;
    closeModal();
    ctx.saveCandidate(
      { ...cur, filename: finalFilename, customFilename: true },
      chosenTarget,
      'hover',
    );
  };

  btnConfirm.onclick = submitSave;
  nameInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      submitSave();
    }
  });

  foot.append(btnCancel, btnConfirm);
  modal.append(head, body, foot);
  ctx.modalMaskEl.appendChild(modal);
  renderActiveStream();
  ctx.modalMaskEl.classList.add('visible');
}
