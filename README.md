<p align="center">
  <img src="./public/icon/logo.svg" width="92" height="92" alt="Savu Logo" />
</p>

<h1 align="center">Savu</h1>

<p align="center">
  <strong>Save + Use — Save web images, lossless videos, audio, screenshots, and HTML straight to your NAS, Cloud Drives, or Local, and reuse them in any webpage upload box.</strong>
</p>

<p align="center">
  <strong>English</strong> · <a href="./docs/README.zh-CN.md">简体中文</a> · <a href="./docs/README.zh-TW.md">繁體中文</a> · <a href="./docs/README.ja.md">日本語</a> · <a href="./docs/README.ko.md">한국어</a> · <a href="./docs/README.de.md">Deutsch</a>
</p>

<p align="center">
  <a href="https://savu.top/">Website</a> ·
  <a href="https://savu.top/#video">Promo Video</a> ·
  <a href="https://savu.top/docs/en/">Documentation</a> ·
  <a href="https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc">Chrome Web Store</a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh">Edge Add-ons</a> ·
  <a href="https://savu.top/downloads/savu-latest.zip">Direct ZIP</a>
</p>

<p align="center">
  <a href="https://github.com/savulabs/savu/releases/latest"><img src="https://img.shields.io/github/v/release/savulabs/savu?color=176249&label=Release" alt="Release" /></a>
  <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-176249" alt="Chrome and Edge" />
  <img src="https://img.shields.io/badge/Privacy-Local--First%20%7C%20Zero%20Relay-176249" alt="Local-First Privacy" />
  <img src="https://img.shields.io/badge/Languages-Multilingual-176249" alt="Multilingual" />
</p>

<p align="center">
  <img src="./docs/readme-cover.webp" width="900" alt="Savu · Save & Reuse Web Files" />
</p>

---

## Overview

Most browser downloaders drop files into your local `Downloads` folder and leave the rest to you. **Savu** bridges the browser with your personal storage — turning Chrome and Edge into a private, direct-to-storage media archiving and cross-web reuse workspace with **zero cloud relay servers**.

- **Collect Everything** — Original images, lossless DASH/M3U8 videos & `.srt` subtitles, web audio/MP3, multi-mode screenshots, and offline single-file HTML snapshots.
- **Reuse Anywhere** — Upload files from your NAS or Cloud Drives straight into ChatGPT, Figma, CMS editors, or any webpage form without downloading them locally first.
- **Direct Storage Connections** — Connect Private NAS (WebDAV), OneDrive, Dropbox, Google Drive, and Local Computer side by side, with all credentials staying strictly in your browser.
- **Private & Multilingual** — 100% local-first execution with zero telemetry and built-in support for 6 languages.

---

## Core Capabilities

### 1. Collect Web Media, Screenshots & Pages

Archive images, galleries, lossless HD videos, audio streams, webpage screenshots, and standalone HTML snapshots directly to your target folder — with automatic WebP/AVIF format conversion, animated GIF preservation, and organized auto-subfolders.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./website/docs-site/public/images/tutorial/en/capture-hover.webp" alt="Hover Quick Save" />
      <br />
      <sub><b>One-Click Hover &amp; Side Panel Collection</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="./website/docs-site/public/images/tutorial/en/capture-drag.webp" alt="Drag-to-Save Portal" />
      <br />
      <sub><b>Drag-to-Save Portal &amp; Custom Folders</b></sub>
    </td>
  </tr>
</table>

---

### 2. Reuse Remote Files Across Any Webpage

Stop downloading assets from your NAS or cloud drive to Desktop just to upload them somewhere else. Pick directly from your connected storage inside any web upload box, or drag remote files straight from the Side Panel into webpages.

<p align="center">
  <img src="./website/docs-site/public/images/tutorial/en/capture-upload.webp" width="840" alt="Pick Remote Files Directly in Webpage Upload Box" />
</p>

---

### 3. Connect Private NAS & Major Cloud Drives

Manage Local Computer, multiple Private NAS devices, and Cloud Drives simultaneously in a dedicated full-page Dashboard. Switch your default vault anytime, browse remote folder trees visually, and jump to any storage web portal in one click.

| Category | Supported Destinations | Connection Method |
| --- | --- | --- |
| **Local** | Local Computer (`Downloads` subfolder & auto-ZIP) | Built-in, zero setup |
| **Private NAS** | **UGreen UGOS Pro**, **fnOS**, **Synology DSM**, **ZSpace**, **Nextcloud**, **OpenList / AList**, any RFC 4918 WebDAV | Direct HTTP / HTTPS WebDAV (no OS SMB mount) |
| **Cloud Drives** | **Microsoft OneDrive**, **Dropbox**, **Google Drive** *(least-privilege `drive.file` scope)* | Official zero-backend OAuth 2.0 + chunked streaming upload |

<p align="center">
  <img src="./website/docs-site/public/images/tutorial/en/storage-overview.webp" width="840" alt="Savu Storage & Cloud Dashboard" />
</p>

---

## Installation

- **Chrome Web Store (Recommended)**: Install directly from [Chrome Web Store](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc)
- **Microsoft Edge Add-ons (Recommended)**: Install directly from [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)

### Manual ZIP Install

1. Download the latest **`savu-v*.zip`** from [GitHub Releases](https://github.com/savulabs/savu/releases/latest).
2. Unzip it to a permanent folder on your computer.
3. Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select the unzipped folder.

---

## Documentation

For detailed walkthroughs, NAS WebDAV setup guides, cloud authorization, and preference explanations, visit the official documentation:

- [Quick Start & Installation](https://savu.top/docs/en/)
- [Capture Modes & Bidirectional Drag-Drop](https://savu.top/docs/en/guide/capture)
- [Cross-Web Upload Reuse](https://savu.top/docs/en/guide/upload-reuse)
- [Private NAS (WebDAV) Guides](https://savu.top/docs/en/nas/)
- [Cloud Drive Guides (OneDrive / Dropbox / Google Drive)](https://savu.top/docs/en/cloud/)
- [Dashboard & Preferences Reference](https://savu.top/docs/en/guide/settings)
- [FAQ & Troubleshooting](https://savu.top/docs/en/guide/faq)
