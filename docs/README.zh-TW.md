<p align="center">
  <img src="../public/icon/logo.svg" width="92" height="92" alt="Savu Logo" />
</p>

<h1 align="center">Savu</h1>

<p align="center">
  <strong>Save + Use —— 網頁素材採集與取用：將圖片、無損影片、音訊、截圖與單檔 HTML 一鍵直存私有 NAS、雲端硬碟或本機電腦，並在任意網頁上傳框直接回選。</strong>
</p>

<p align="center">
  <a href="../README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a> · <strong>繁體中文</strong> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a>
</p>

<p align="center">
  <a href="https://savu.top/">官方網站</a> ·
  <a href="https://savu.top/docs/zh-tw/">使用文件</a> ·
  <a href="https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc">Chrome 商店</a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh">Edge 商店</a> ·
  <a href="https://github.com/savulabs/savu/releases/latest">GitHub 離線包</a>
</p>

<p align="center">
  <a href="https://github.com/savulabs/savu/releases/latest"><img src="https://img.shields.io/github/v/release/savulabs/savu?color=176249&label=Release" alt="Release" /></a>
  <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-176249" alt="Chrome 與 Edge" />
  <img src="https://img.shields.io/badge/Privacy-純本機執行%20%7C%20零雲端中轉-176249" alt="純本機零中轉" />
  <img src="https://img.shields.io/badge/Languages-多語言支援-176249" alt="多語言支援" />
</p>

<p align="center">
  <img src="./readme-cover.webp" width="900" alt="Savu · 網頁素材採集與取用" />
</p>

---

## 簡介

多數下載擴充功能只能將檔案放進瀏覽器預設的「下載」資料夾。**Savu** 串聯了瀏覽器與你的個人儲存空間，讓 Chrome 與 Edge 成為純本機執行、**零雲端中轉**的網頁素材採集、歸檔與跨網頁選用工作台。

- **全格式網頁採集**：支援高解析原圖、無損 DASH / M3U8 影片與 `.srt` 字幕、網頁音訊 / MP3、三模式網頁截圖以及離線單檔 HTML 快照。
- **跨網頁免下載選用**：無須先將 NAS 或雲端硬碟中的檔案下載到桌面，在 ChatGPT、Figma、CMS 後台或任意表單上傳框中即可直接選用上傳。
- **多儲存直連管理**：同時綁定私有 NAS（WebDAV）、OneDrive、Dropbox、Google Drive 與本機電腦，帳號憑證僅保留於本機瀏覽器。
- **隱私優先與多語言**：100% 用戶端直連、零遙測回傳，原生內建 6 種介面語言。

---

## 核心能力

### 1. 網頁素材、截圖與頁面一鍵採集

不論是靈感圖庫的高解析原圖、Bilibili / 抖音（TikTok）/ 小紅書（RedNote）影音，或是整頁捲動長截圖與離線 HTML 文章，都能自動轉換格式（如 WebP/AVIF → PNG/JPG，GIF 動圖完整保留）並整齊歸檔至目標資料夾。

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/zh-tw/capture-hover.webp" alt="懸停快存與側邊欄採集" />
      <br />
      <sub><b>網頁懸停快存與批次採集</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/zh-tw/capture-drag.webp" alt="拖曳歸檔入口與自訂資料夾" />
      <br />
      <sub><b>拖曳歸檔入口與自訂資料夾</b></sub>
    </td>
  </tr>
</table>

---

### 2. 跨網頁直接選用 NAS 與雲端硬碟檔案

告別「先從雲端／NAS 下載到本機 → 再上傳到網頁 → 最後清理桌面檔案」的繁瑣流程。在任意網頁上傳框即可瀏覽遠端資料夾一鍵注入，也可直接從側邊欄將檔案拖曳至網頁上傳。

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/zh-tw/capture-upload.webp" width="840" alt="在網頁上傳框中直接選用 NAS 與雲端檔案" />
</p>

---

### 3. 綁定私有 NAS 與主流雲端硬碟

在獨立大螢幕管理中心統一管理本機目錄、多台私有 NAS 與主流雲端帳號，一鍵切換全域預設儲存，支援視覺化資料夾樹瀏覽與一鍵開啟各儲存網頁首頁。

| 儲存類型 | 支援的平台與服務 | 連線方式 |
| --- | --- | --- |
| **本機電腦** | 瀏覽器下載子資料夾（支援大批次自動打包 ZIP） | 開箱即用，零設定 |
| **私有 NAS** | **綠聯 UGOS Pro**、**飛牛 fnOS**、**群暉 DSM**、**極空間 ZSpace**、**Nextcloud**、**OpenList / AList** 等通用 WebDAV | 瀏覽器直連 HTTP / HTTPS WebDAV（免系統掛載 SMB） |
| **雲端硬碟** | **Microsoft OneDrive**、**Dropbox**、**Google Drive** *（最小權限 `drive.file`）* | 官方 OAuth 2.0 零後端授權 + 大檔分片串流上傳 |

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/zh-tw/storage-overview.webp" width="840" alt="Savu 儲存與雲端管理中心" />
</p>

---

## 快速安裝

- **Chrome 線上應用程式商店（推薦）**：前往 [Chrome 商店一鍵安裝](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc)
- **Microsoft Edge 商店（推薦）**：前往 [Edge 商店一鍵安裝](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)

### 手動載入離線 ZIP 安裝包

1. 前往 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 下載最新的 **`savu-v*.zip`** 安裝檔。
2. 解壓縮至本機固定資料夾。
3. 開啟 `chrome://extensions`（或 `edge://extensions`），啟用右上角 **開發人員模式**，點擊 **載入未封裝項目** 並選取解壓後的資料夾即可。

---

## 使用文件

更詳細的功能圖解、NAS 區域網路／遠端 WebDAV 設定教學、雲端硬碟授權與完整偏好設定說明，請參閱官方文件站：

- [快速開始與安裝更新](https://savu.top/docs/zh-tw/)
- [採集方式與側邊欄雙向拖曳](https://savu.top/docs/zh-tw/guide/capture)
- [跨網頁選用與上傳攔截](https://savu.top/docs/zh-tw/guide/upload-reuse)
- [私有 NAS（WebDAV）圖文教學](https://savu.top/docs/zh-tw/nas/)
- [雲端硬碟（OneDrive / Dropbox / Google Drive）指南](https://savu.top/docs/zh-tw/cloud/)
- [管理中心與全部設定詳解](https://savu.top/docs/zh-tw/guide/settings)
- [常見問題 FAQ](https://savu.top/docs/zh-tw/guide/faq)
