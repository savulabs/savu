# AGENTS.md — AI Coding Assistant Guide for Savu

This file documents the project architecture, workflows, constraints, and conventions for AI agents working in this repository.

## 1. Project Overview

**Savu** is a local-first, zero-relay Chromium Manifest V3 browser extension (Chrome & Edge) built with **WXT + React 19 + Tailwind CSS v4 + TypeScript**, paired with a static landing page (`website/`) and a 6-language VitePress documentation site (`website/docs-site/`).

Core capabilities:
- **Save Web Media**: Hover Save Pill, Bottom Drag Portal (Default + 5 Favorite Slots + Custom Folder Tree Modal), Side Panel Collect Workbench (images, lossless DASH/M3U8 video remuxing via `mediabunny` + Chrome OPFS streaming + `.srt` subtitles, audio/MP3, 3 screenshot modes, single-file HTML snapshots).
- **Cross-Web Reuse**: Non-intrusive hover "Pick from Savu" chip, opt-in per-domain/page Upload Interception (always with 1-click Local Computer fallback), and Side Panel Remote Files **bidirectional drag-and-drop**.
- **Storage Targets**: Local Computer, Private NAS via direct HTTP/HTTPS WebDAV (UGREEN UGOS Pro, fnOS, Synology DSM, ZSpace, Nextcloud, OpenList/AList), and zero-backend OAuth 2.0 Cloud Drives (Microsoft OneDrive, Dropbox, Google Drive with least-privilege `drive.file` scope, Baidu Netdisk).

---

## 2. Repository Structure

```text
src/
├── background/              # Modular MV3 service-worker domain handlers
│   ├── cloud-ops.ts         # Unified cloud token refresh, upload, list, mkdir, read helpers
│   ├── context-menus.ts     # Context menus, lazy content-script reinjection, stale task cleanup
│   ├── dnr.ts               # Dynamic declarativeNetRequest Referer / User-Agent rules
│   ├── offscreen-bridge.ts  # Offscreen document lifecycle, image conversion, chrome.downloads bridge
│   ├── progress.ts          # Active task counter, toolbar badge, and progress broadcaster
│   ├── save-media.ts        # Image / video / HLS / DASH media save pipeline
│   ├── save-page.ts         # HTML snapshot, screenshot, batch ZIP, clipboard PNG, local drop upload
│   └── upload-intercept.ts  # Opt-in MAIN-world file input & File System Access API intercept hook
├── components/              # Shared React UI (BrandLogo, FolderTree via @headless-tree/react)
├── content/                 # Modular Shadow DOM UI & interaction controllers
│   ├── context.ts           # Shared ContentCtx contract between content entrypoint and UI modules
│   ├── dom-utils.ts         # Overlay-penetrating media hit-test, scaled drag image, brand badges, SVGs
│   ├── drag-portal.ts       # Bottom drop portal & bidirectional Side Panel drag-and-drop bridge
│   ├── folder-save-modal.ts # Expandable remote/local custom folder-tree save modal
│   ├── quick-collect-modal.ts # In-page batch collect modal
│   ├── reuse-modal.ts       # Cross-web NAS/Cloud file picker & local fallback modal
│   ├── screenshot-crop.ts   # Interactive region crop overlay & full-page scroll capture controller
│   ├── styles.ts            # Isolated Shadow DOM CSS stylesheet
│   └── video-modal.ts       # Video preview, HLS metadata probe, stream selector & rename modal
├── entrypoints/             # Thin WXT extension entrypoints only (helpers live outside this folder)
│   ├── background.ts        # MV3 service worker lifecycle listeners & message router
│   ├── content.ts           # Shadow DOM mount, hover pill, floating shot widget & event coordinator
│   ├── offscreen/           # Offscreen document (mediabunny DASH/HLS remux, OPFS, OffscreenCanvas stitch)
│   ├── options/             # Full-page Dashboard (App.tsx + Storage/Favorites/Preferences/Sites sections)
│   └── sidepanel/           # Compact 3-tab Side Panel (Collect, Remote Files, History)
└── lib/
    ├── __tests__/           # Vitest unit tests
    ├── cloud/               # Unified Cloud Adapter Layer
    │   ├── types.ts         # `CloudProvider` interface & shared upload/list/read contracts
    │   ├── oauth-utils.ts   # Shared OAuth 2.0 PKCE & tab-based auth flow helper
    │   ├── registry.ts      # Single provider registry (`CLOUD_PROVIDERS`, `getCloudProvider`, ...)
    │   ├── onedrive.ts      # Microsoft Graph OAuth 2.0 + PKCE + resumable upload
    │   ├── dropbox.ts       # Dropbox OAuth 2.0 + PKCE + 8 MiB chunked upload
    │   ├── googledrive.ts   # Google Drive `drive.file` (Chrome Identity + Web OAuth fallback)
    │   └── baidu.ts         # Baidu Netdisk Implicit OAuth + 4 MiB chunked MD5 upload (`/apps/Savu`)
    ├── i18n/
    │   ├── index.ts         # Pure runtime locale resolver (`t`, `tr`, `setActiveRuntimeLocale`)
    │   └── locales/         # Single source of truth: 6-language dictionaries (zh-CN, zh-TW, en, ja, ko, de)
    ├── media/               # Media detection, sniffing, remuxing, snapshots & upload delivery
    │   ├── dash-remuxer.ts  # Lossless DASH MP4 remuxer (mediabunny)
    │   ├── hls-remuxer.ts   # OPFS disk-streaming HLS/M3U8 remuxer + MP3 encoder + SRT extractor
    │   ├── hls-meta.ts      # M3U8 playlist metadata parser (resolution, duration, segments)
    │   ├── html-snapshot.ts # Standalone single-file HTML snapshot serializer
    │   ├── media-detector.ts# DOM media scanner & hover video candidate resolver
    │   ├── media-sniffer.ts # Network stream sniffer & DASH/HLS pairing
    │   ├── upload-anchor.ts # Non-intrusive upload anchor detector & DataTransfer file delivery
    │   └── video-adapters/  # Site-specific video metadata adapters
    ├── storage/
    │   ├── index.ts         # chrome.storage.local persistence for storages, favorites, settings, records
    │   └── webdav.ts        # RFC 4918 WebDAV client (MV3 service-worker safe XML parser)
    ├── docs-links.ts        # Locale-aware links to official VitePress docs
    ├── filename.ts          # Filename sanitization, auto-subdir rules & byte formatting
    └── types.ts             # Shared extension TypeScript models & runtime message types
public/_locales/             # Chrome/Edge manifest i18n (en, zh_CN, zh_TW, ja, ko, de)
docs/                        # Gitignored local design docs EXCEPT docs/README.*.md & docs/readme-cover.webp
website/                     # Official landing page (HTML/CSS/JS + 6-language packs in website/locales/)
└── docs-site/               # 6-language VitePress documentation site
```

---

## 3. Essential Commands

```bash
# Extension development & verification (root directory)
pnpm install
pnpm run dev                 # Dev server with HMR -> .output/chrome-mv3-dev
pnpm test                    # Run Vitest unit tests
pnpm run typecheck           # TypeScript strict check (tsc --noEmit)
pnpm run build:chrome-store  # Store-compliant build (strips manifest.key) -> .output/chrome-mv3
pnpm run build:full          # Full unpacked build (fixed Extension ID key) -> .output/chrome-mv3

# Website + VitePress Docs (inside website/)
cd website && npm install && npm run build
```

> **Note on `build:chrome-store` vs `build:full`**: `wxt.config.ts` strips `manifest.key` when `VITE_STORE_FLAVOR=chrome-store` because Chrome Web Store rejects uploaded manifests containing a `key` field. Local unpacked builds (`full`) include the fixed key so the local Extension ID stays pinned (`dbeoakphcefjmbhkjdhdchjmhjbniiif`) for OAuth redirect URIs.

---

## 4. Coding & Localization Rules

1. **6-Language Parity Is Mandatory**:
   - Supported locales: `zh-CN`, `zh-TW`, `en`, `ja`, `ko`, `de`.
   - Every user-facing UI string, toast, progress stage, or error in `src/` MUST live in `src/lib/i18n/locales/*.ts` (typed against `Record<MessageKey, string>` from `zh-CN.ts`). Never hardcode Chinese or English user-facing strings in `background.ts`, `offscreen/main.ts`, `content.ts`, `src/background/*`, `src/content/*`, or `src/lib/*`.
   - Keep `src/lib/__tests__/i18n.test.ts` green — it verifies 100% key and `{placeholder}` parity across all 6 locales.
2. **Local-First & Zero-Relay Privacy**:
   - Never introduce backend relay servers, analytics, telemetry, or broader OAuth scopes (Google Drive MUST remain strictly `https://www.googleapis.com/auth/drive.file`).
   - All Shadow DOM UI injected into webpages (`src/entrypoints/content.ts`) must isolate styles and never hijack normal `<input type="file">` clicks unless the user explicitly enabled Upload Interception for that domain/page.
3. **Never Commit Private Local Docs**:
   - `.gitignore` ignores `/docs/*` except `!/docs/README.*.md` and `!/docs/readme-cover.webp`. Never force-add private internal notes or `.keys/` files.
4. **Verification Before Finishing**:
   - After modifying `src/` or `wxt.config.ts`: run `pnpm test && pnpm run typecheck && pnpm run build:chrome-store && pnpm run build:full`.
   - After modifying `website/` or `website/docs-site/`: run `cd website && npm run build`.
5. **Git Conventions**:
   - Write all commit messages and code comments in **English** using Conventional Commits (`feat(...)`, `fix(...)`, `docs(...)`, `test(...)`, `chore(...)`).
   - Never run `git push` or modify remote refs unless explicitly instructed by the user.
