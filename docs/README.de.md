<p align="center">
  <img src="../public/icon/logo.svg" width="92" height="92" alt="Savu Logo" />
</p>

<h1 align="center">Savu</h1>

<p align="center">
  <strong>Save + Use — Web-Dateien speichern & nutzen: Speichere Web-Bilder, verlustfreie Videos, Audio, Screenshots und HTML direkt auf deinem NAS, in Cloud-Speichern oder lokal — und nutze sie in jedem Upload-Feld wieder.</strong>
</p>

<p align="center">
  <a href="../README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a> · <a href="./README.zh-TW.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <strong>Deutsch</strong>
</p>

<p align="center">
  <a href="https://savu.top/">Webseite</a> ·
  <a href="https://savu.top/docs/de/">Dokumentation</a> ·
  <a href="https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc">Chrome Web Store</a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh">Edge Add-ons</a> ·
  <a href="https://github.com/savulabs/savu/releases/latest">GitHub Releases</a>
</p>

<p align="center">
  <a href="https://github.com/savulabs/savu/releases/latest"><img src="https://img.shields.io/github/v/release/savulabs/savu?color=176249&label=Release" alt="Release" /></a>
  <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-176249" alt="Chrome & Edge" />
  <img src="https://img.shields.io/badge/Privacy-Local--First%20%7C%20Kein%20Relay-176249" alt="Local-First Datenschutz" />
  <img src="https://img.shields.io/badge/Languages-Mehrsprachig-176249" alt="Mehrsprachig" />
</p>

<p align="center">
  <img src="./readme-cover.webp" width="900" alt="Savu · Web-Dateien speichern & nutzen" />
</p>

---

## Überblick

Die meisten Browser-Downloader legen Dateien einfach im lokalen `Downloads`-Ordner ab. **Savu** verbindet Chrome und Edge direkt mit deinem eigenen Speicher — als privates Werkzeug zum Sammeln, Archivieren und Wiederverwenden von Web-Medien, **ganz ohne Cloud-Relay-Server**.

- **Alles im Web erfassen** — Originalbilder, verlustfreie DASH/M3U8-Videos samt `.srt`-Untertiteln, Web-Audio/MP3, 3 Screenshot-Modi und Offline-HTML-Snapshots.
- **Überall wiederverwenden** — Lade Dateien von deinem NAS oder Cloud-Speicher direkt in ChatGPT, Figma, CMS-Editoren oder beliebige Formulare hoch, ohne lokalen Umweg.
- **Direkte Speicheranbindung** — Verbinde privates NAS (WebDAV), OneDrive, Dropbox, Google Drive und lokalen Speicher parallel; alle Zugangsdaten bleiben lokal im Browser.
- **Datenschutz & 6 Sprachen** — 100 % Local-First ohne Telemetrie, mit integrierter Oberfläche in 6 Sprachen.

---

## Kernfunktionen

### 1. Web-Medien, Screenshots & Seiten direkt sammeln

Archiviere Bilder, Galerien, verlustfreie HD-Videos, Audiostreams, Screenshots und eigenständige HTML-Seiten direkt in deinem Zielordner — inklusive automatischer WebP/AVIF-Konvertierung (animierte GIFs bleiben unverändert) und automatischer Unterordner-Sortierung.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/de/capture-hover.webp" alt="Hover-Schnellspeicherung" />
      <br />
      <sub><b>Ein-Klick-Hover &amp; Seitenleisten-Sammlung</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/de/capture-drag.webp" alt="Drag-to-Save Portal" />
      <br />
      <sub><b>Drag-to-Save-Portal &amp; Ordnerwahl</b></sub>
    </td>
  </tr>
</table>

---

### 2. Remote-Dateien auf jeder Webseite wiederverwenden

Schluss mit dem Herunterladen auf den Desktop nur zum erneuten Hochladen. Wähle Dateien direkt aus deinem NAS oder Cloud-Speicher in jedem Web-Upload-Feld aus — oder ziehe Dateien direkt aus der Seitenleiste in Webseiten.

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/de/capture-upload.webp" width="840" alt="NAS- und Cloud-Dateien direkt im Upload-Feld auswählen" />
</p>

---

### 3. Privates NAS & Cloud-Speicher verbinden

Verwalte lokalen Speicher, mehrere private NAS-Geräte und Cloud-Konten zentral im übersichtlichen Vollbild-Dashboard. Wechsle jederzeit dein Standardziel, durchstöbere Ordnerbäume visuell und öffne jedes Speicher-Webportal mit einem Klick.

| Kategorie | Unterstützte Ziele | Verbindung |
| --- | --- | --- |
| **Lokal** | Lokaler Computer (`Downloads`-Unterordner & Auto-ZIP) | Sofort einsatzbereit |
| **Privates NAS** | **UGreen UGOS Pro**, **fnOS**, **Synology DSM**, **ZSpace**, **Nextcloud**, **OpenList / AList**, jedes RFC-4918-WebDAV | Direktes HTTP / HTTPS WebDAV (kein SMB-Mount nötig) |
| **Cloud-Speicher** | **Microsoft OneDrive**, **Dropbox**, **Google Drive** *(Minimalberechtigung `drive.file`)* | Offizielles Zero-Backend OAuth 2.0 + Chunked-Streaming-Upload |

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/de/storage-overview.webp" width="840" alt="Savu Speicher- & Cloud-Dashboard" />
</p>

---

## Installation

- **Chrome Web Store (Empfohlen)**: Direkt im [Chrome Web Store](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) installieren
- **Microsoft Edge Add-ons (Empfohlen)**: Direkt bei [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh) installieren

### Manuelle ZIP-Installation

1. Lade die neueste **`savu-v*.zip`** unter [GitHub Releases](https://github.com/savulabs/savu/releases/latest) herunter.
2. Entpacke das Archiv in einen dauerhaften Ordner.
3. Öffne `chrome://extensions` (oder `edge://extensions`), aktiviere den **Entwicklermodus**, klicke auf **Entpackte Erweiterung laden** und wähle den entpackten Ordner aus.

---

## Dokumentation

Ausführliche Anleitungen, NAS-WebDAV-Einrichtung, Cloud-Verbindung und die vollständige Einstellungsübersicht findest du in der Dokumentation:

- [Schnellstart & Installation](https://savu.top/docs/de/)
- [Erfassungsmodi & Bidirektionales Drag & Drop](https://savu.top/docs/de/guide/capture)
- [Dateien in Web-Uploads wiederverwenden](https://savu.top/docs/de/guide/upload-reuse)
- [Privates NAS (WebDAV) Einrichtung](https://savu.top/docs/de/nas/)
- [Cloud-Speicher (OneDrive / Dropbox / Google Drive)](https://savu.top/docs/de/cloud/)
- [Dashboard & Einstellungen](https://savu.top/docs/de/guide/settings)
- [FAQ & Fehlerbehebung](https://savu.top/docs/de/guide/faq)
