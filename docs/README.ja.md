<p align="center">
  <img src="../public/icon/logo.svg" width="92" height="92" alt="Savu Logo" />
</p>

<h1 align="center">Savu</h1>

<p align="center">
  <strong>Save + Use — Web素材の保存＆再利用：画像・ロスレス動画・音声・スクリーンショット・HTML を NAS、クラウドストレージ、ローカルへ直接保存し、あらゆる Web アップロード欄でそのまま再利用。</strong>
</p>

<p align="center">
  <a href="../README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a> · <a href="./README.zh-TW.md">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a>
</p>

<p align="center">
  <a href="https://savu.top/">公式サイト</a> ·
  <a href="https://savu.top/docs/ja/">ドキュメント</a> ·
  <a href="https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc">Chrome ウェブストア</a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh">Edge アドオン</a> ·
  <a href="https://github.com/savulabs/savu/releases/latest">GitHub Releases</a>
</p>

<p align="center">
  <a href="https://github.com/savulabs/savu/releases/latest"><img src="https://img.shields.io/github/v/release/savulabs/savu?color=176249&label=Release" alt="Release" /></a>
  <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-176249" alt="Chrome & Edge" />
  <img src="https://img.shields.io/badge/Privacy-ローカル完結%20%7C%20中継サーバーなし-176249" alt="ローカル完結・プライバシー保護" />
  <img src="https://img.shields.io/badge/Languages-多言語対応-176249" alt="多言語対応" />
</p>

<p align="center">
  <img src="./readme-cover.webp" width="900" alt="Savu · Web素材の保存＆再利用" />
</p>

---

## 概要

一般的なダウンロード拡張機能は、ファイルをローカルの「ダウンロード」フォルダに保存するだけで終わります。**Savu** はブラウザと個人のストレージを直接つなぎ、**中継サーバー一切なし**でメディアの収集・整理・Web 間での再利用を完結させる Chrome / Edge 拡張機能です。

- **あらゆる Web 素材を収集**：高解像度画像、ロスレス DASH / M3U8 動画と `.srt` 字幕、Web 音声 / MP3、3 種類のスクリーンショット、オフライン単一 HTML スナップショットに対応。
- **どの Web ページでもそのまま再利用**：NAS やクラウド上のファイルをローカルに保存し直すことなく、ChatGPT・Figma・CMS・各種フォームへ直接アップロードできます。
- **プライベート NAS & 主要クラウドへ直結**：NAS（WebDAV）、OneDrive、Dropbox、Google Drive、ローカル PC を一括管理。認証情報はブラウザ内だけに保存されます。
- **プライバシー優先・6 言語対応**：完全ローカル動作・テレメトリなし、6 言語の UI を標準搭載。

---

## 主な機能

### 1. Web 画像・動画・音声・スクリーンショットをそのまま保存

デザインギャラリーや動画・SNS サイトのオリジナル画像、ロスレス HD 動画、音声、ページ全体のロングスクリーンショットやオフライン HTML まで一括保存。WebP / AVIF の自動変換（アニメーション GIF はそのまま保持）や自動サブフォルダ分類にも対応します。

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/ja/capture-hover.webp" alt="ホバー保存と一括収集" />
      <br />
      <sub><b>ホバー保存＆サイドパネル収集</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/ja/capture-drag.webp" alt="ドラッグ保存ポータルとカスタムフォルダ" />
      <br />
      <sub><b>ドラッグ保存ポータル＆フォルダ指定</b></sub>
    </td>
  </tr>
</table>

---

### 2. 保存済みファイルをあらゆる Web ページで再利用

「クラウドや NAS から一度デスクトップへ保存して、別サイトへアップロードし直す」手間をゼロに。Web サイトのアップロード欄からリモートフォルダを直接参照して挿入でき、サイドパネルからページへの直接ドラッグ＆ドロップにも対応します。

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/ja/capture-upload.webp" width="840" alt="Web アップロード欄から NAS やクラウドのファイルを直接選択" />
</p>

---

### 3. プライベート NAS と主要クラウドストレージを接続

専用ダッシュボードでローカル PC・複数の NAS・主要クラウドアカウントを一元管理。デフォルト保存先の切り替えやフォルダツリーの視覚的な閲覧、各ストレージの Web ポータルへのワンクリックアクセスに対応しています。

| カテゴリ | 対応サービス・機器 | 接続方式 |
| --- | --- | --- |
| **ローカル** | ローカル PC（ダウンロード内サブフォルダ・自動 ZIP 対応） | 設定不要ですぐ利用可能 |
| **プライベート NAS** | **UGreen UGOS Pro**、**fnOS**、**Synology DSM**、**ZSpace**、**Nextcloud**、**OpenList / AList**、RFC 4918 準拠 WebDAV | HTTP / HTTPS WebDAV ブラウザ直結（OS マウント不要） |
| **クラウドストレージ** | **Microsoft OneDrive**、**Dropbox**、**Google Drive** *（最小権限 `drive.file`）* | 公式 OAuth 2.0 ゼロバックエンド + チャンク分割アップロード |

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/ja/storage-overview.webp" width="840" alt="Savu ストレージ＆クラウド管理画面" />
</p>

---

## インストール

- **Chrome ウェブストア（推奨）**：[Chrome ウェブストアからインストール](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc)
- **Microsoft Edge アドオン（推奨）**：[Edge アドオンからインストール](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)

### GitHub ZIP の手動読み込み

1. [GitHub Releases](https://github.com/savulabs/savu/releases/latest) から最新の **`savu-v*.zip`** をダウンロードします。
2. 任意の固定フォルダに解凍します。
3. `chrome://extensions`（または `edge://extensions`）を開き、**デベロッパーモード**を有効にして **「パッケージ化されていない拡張機能を読み込む」** から解凍先フォルダを選択します。

---

## ドキュメント

詳しい使い方や NAS WebDAV 設定、クラウド連携、各種設定項目の解説は公式ドキュメントをご覧ください：

- [クイックスタート（導入・更新）](https://savu.top/docs/ja/)
- [収集モードと双方向ドラッグ＆ドロップ](https://savu.top/docs/ja/guide/capture)
- [Web 間アップロード再利用](https://savu.top/docs/ja/guide/upload-reuse)
- [プライベート NAS（WebDAV）設定ガイド](https://savu.top/docs/ja/nas/)
- [クラウドストレージ連携ガイド（OneDrive / Dropbox / Google Drive）](https://savu.top/docs/ja/cloud/)
- [ダッシュボードと全設定ガイド](https://savu.top/docs/ja/guide/settings)
- [よくある質問 FAQ](https://savu.top/docs/ja/guide/faq)
