# Changelog

All notable changes to **Savu** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2026-12-22

### ✨ Features
- **Smart Contextual File Naming**: Extract clean note/video titles and author context across Xiaohongshu, Douyin, Bilibili, X/Twitter, Weibo, Wallhaven, and generic web pages; skip opaque CDN hashes, strip `#hashtags` by default, truncate English titles on word boundaries, and auto-index colliding batch filenames (`_01`, `_02`).
- **Naming Presets & Custom Templates**: Added file naming rules (`Smart Title`, `Date + Title`, `Site + Title`, `Date + Author + Title`, `Original`, and `Custom Template` with live preview and clickable variable chips) in Preferences across all 6 languages.
- **Upgraded Cross-Web File Picker**: Added **Recent Saves** and **Local Computer** categories to the in-page reuse modal, pinned the 1-click **"Choose from Local Computer..."** button in the modal header, and added unified `SAVU_READ_RECORD_FILE` support for remote & local records.

### 🐛 Fixes
- **Douyin DASH Audio Pairing**: Unified ByteDance CDN host families, recognized TOS per-object hash directories, and added ABR quality-switch audio rescue so long Douyin videos keep synced audio tracks.
- **Shadow DOM Style Hardening**: Shared the search-bar widget across modals, fixed `.savu-tree-label` truncation and horizontal overflow, hardened Shadow DOM bypass for local fallback, and added an automated `shadow-styles.test.ts` CSS contract guard.
- **Website & Docs**: Enabled live Chrome Web Store and Microsoft Edge Add-ons links across all 6 locales, synced landing page ↔ VitePress docs language bidirectionally, and refreshed tutorial screenshots.

## [1.0.0] - 2026-12-15

### ✨ Features
- Local-first, zero-relay Chromium MV3 browser extension for Chrome & Edge (`Save + Use`)
- Save web images (WebP/AVIF to PNG/JPG conversion, animated GIF preserved), lossless DASH/HLS MP4 video remuxing (OPFS disk streaming + `.srt` subtitles + synced audio preview), web audio/MP3, 3 screenshot modes, and single-file HTML snapshots
- Multi-entry capture: Hover Save Pill, Centered Drag & Drop Archive Portal with auto-scaled thumbnails & folder tree modal, Side Panel Collect Workbench, and cancelable real-time transfer progress
- Cross-web upload reuse: non-intrusive hover "Pick from Savu" chip, opt-in per-domain/page Upload Interception with 1-click Local fallback, and Side Panel Remote Files bidirectional drag-and-drop
- Storage targets: Local Computer, Private NAS via direct HTTP/HTTPS WebDAV (UGREEN UGOS Pro, Synology DSM, fnOS, ZSpace, Nextcloud, OpenList/AList), and zero-backend OAuth 2.0 Cloud Drives (Google Drive `drive.file`, Microsoft OneDrive, Dropbox, Baidu Netdisk)
- Official website (`https://savu.top`) with bilingual promo video, direct ZIP download, and 6-language VitePress documentation
