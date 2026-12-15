# プライバシーポリシー

**最終更新日**：2026年12月10日  
**対象**：Savu ブラウザ拡張機能（Chrome / Edge）および公式サイト・ドキュメント（`https://savu.top`）

Savu は、ユーザーが選択した Web 素材を自身のストレージ（ローカル PC、プライベート WebDAV NAS、Microsoft OneDrive、Dropbox、Google Drive）へ直接保存し、任意の Web サイトのアップロード欄で再利用するための **100% ローカル完結・中継サーバーゼロ** のブラウザ生産性拡張機能です。AI による画像・コンテンツ生成機能は一切含まず、開発者サーバーでのデータ保管・再配信も行いません。

---

## 1. アクセスおよび保存するデータ

Savu は開発者管理のバックエンドサーバーを持たず、ユーザーデータを外部へ収集・送信・販売することはありません。すべての処理はユーザーの明示的な操作に応じてブラウザ内で完結します。

### A. Google Drive API を通じてアクセスする Google ユーザーデータ

Google Drive 連携時、Savu は最小権限かつ非機密スコープである `https://www.googleapis.com/auth/drive.file` のみを要求します：

- **ファイル・フォルダの内容およびメタデータ**：ユーザーが明示的に保存したファイルのアップロード、フォルダ作成、Savu が作成・開いたフォルダ／ファイルの一覧表示、およびユーザーが明示的に選択したファイルのダウンロード（Web フォーム添付用）にのみ使用します。Google Drive 内の他のプライベートファイルは一切閲覧・変更できません。
- **基本アカウント表示情報（`drive/v3/about`）**：接続中の Google Drive カードをローカル UI に表示するため、表示名とメールアドレスのみを読み取ります。

### B. その他のストレージ設定・ローカル設定

ブラウザの隔離ストレージ（`chrome.storage.local`）のみに保存されます：

- **ストレージ接続設定**：NAS WebDAV 情報、OneDrive / Dropbox / Google Drive の OAuth トークンと表示情報；
- **設定・サイトルール**：言語、既定保存先、お気に入りフォルダ、自動サブフォルダ規則、許可・除外リスト；
- **保存履歴**：最近の保存ファイル名、元ページ URL、保存先パス、転送状態。

### C. 収集しないデータ

閲覧履歴、保存素材データ、アクセス解析、テレメトリ、広告識別子は一切収集・送信しません。

---

## 2. データの利用目的

ローカル保存データおよび Google Drive API データは、ユーザー操作に基づくファイル保存・フォルダ操作・クロスサイト再利用・接続アカウント表示のみに使用します。広告、プロファイリング、第三者提供、AI/ML モデルの学習には一切使用しません。

---

## 3. 共有・開示・転送

Savu がユーザーデータや Google ユーザーデータを第三者や開発者サーバーへ共有・販売・転送することはありません。通信はユーザーの操作時のみ、ブラウザから対象ストレージ API（WebDAV NAS / Microsoft Graph / Dropbox / Google Drive）へ HTTPS/TLS で直接行われます。

---

## 4. 保存・セキュリティ・保持期間・削除方法

- **セキュリティ**：すべてのトークンと設定は端末内の `chrome.storage.local` にのみ保存され、クラウド通信は HTTPS/TLS および公式 OAuth 2.0 を使用します。
- **保持期間**：接続を維持している間、または拡張機能がインストールされている間のみ端末内に保持されます（リモート保管はゼロ）。
- **削除と権限取り消し**：
  - **Savu 内**：**Savu ダッシュボード → ストレージとクラウド** で接続を削除すると、ローカルの OAuth トークンと設定が即座に消去されます。拡張機能のアンインストールですべてのローカルデータが削除されます。
  - **Google アカウント**：[Google アカウントのサードパーティ接続（`https://myaccount.google.com/permissions`）](https://myaccount.google.com/permissions) からいつでもアクセス権を取り消せます。

---

## 5. Google API Services User Data Policy（Limited Use）

Savu による Google API から取得した情報の使用および他のアプリへの転送は、**Limited Use** 要件を含む [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy) に厳密に準拠します。

- `https://www.googleapis.com/auth/drive.file` のみを使用し、Google Drive 全体へのアクセスは要求しません；
- AI 画像生成機能を持たず、非同意性的画像（NCII）や違法用途での Google API 利用を固く禁じます；
- Google ユーザーデータを外部サーバーへ転送したり、汎用 AI/ML モデルの学習・改善に使用することはありません。

---

## 6. ブラウザ権限の説明

- **`storage`**：設定・ストレージ情報・保存履歴のローカル保存；
- **`downloads`**：ローカル PC へのファイル保存および保存先フォルダの表示；
- **`sidePanel` / `contextMenus` / `activeTab` / `tabs` / `scripting`**：サイドパネル、右クリックメニュー、ホバー／ドラッグ保存、スクリーンショット、ファイル再利用機能；
- **`webRequest` / `declarativeNetRequestWithHostAccess` / `<all_urls>`**：再生中ストリーム検出およびダウンロード時の正規 Referer 付与；
- **`offscreen`**：ブラウザ内ローカルでの無劣化動画結合、画像変換、長尺スクショ合成、OPFS ストリーミング処理；
- **`clipboardWrite`**：ユーザーがコピーを押した際のクリップボード書き込み；
- **`identity`**：OneDrive / Dropbox / Google Drive 公式 OAuth 2.0 認証。

---

## 7. お問い合わせ

- **メール**：`theoworks2@gmail.com`
- **GitHub Issues**：[https://github.com/savulabs/savu/issues](https://github.com/savulabs/savu/issues)
- **公式サイト**：[https://savu.top/](https://savu.top/)
