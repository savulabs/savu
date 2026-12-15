# 隱私權政策

**最後更新日期**：2026 年 12 月 10 日  
**適用產品**：Savu 瀏覽器擴充功能（Chrome / Edge）及官方網站與文件站（`https://savu.top`）

Savu 是一款**純本機執行、零雲端中轉（Local-First）**的瀏覽器生產力擴充功能，用於將使用者主動選取的網頁素材直接儲存至自有儲存空間（本機電腦、私有 WebDAV NAS、Microsoft OneDrive、Dropbox 或 Google Drive），並在網頁上傳框中直接複用這些檔案。Savu **不包含**任何 AI 影像或內容生成功能，**不託管亦不分發**使用者媒體，且**沒有任何自建後端伺服器**。

---

## 1. 我們存取與儲存的資料範圍

Savu **沒有自建後端伺服器**，絕不向開發者伺服器或第三方統計/廣告平台上報你的資料。所有資料存取皆僅於你主動操作時在本機瀏覽器內完成：

### A. 透過 Google Drive API 存取的 Google 使用者資料

當你選擇連結 Google Drive 時，Savu 僅申請最小且非敏感的權限範圍 `https://www.googleapis.com/auth/drive.file`：

- **檔案與資料夾內容/中繼資料**：僅用於你主動儲存時建立資料夾與上傳檔案、列出由 Savu 建立或開啟的資料夾與檔案，以及在你主動點選「從 Savu 選用」或拖曳上傳時讀取對應檔案。Savu **無法**檢視、讀取或修改你 Google Drive 中的其他私人檔案。
- **基本帳號顯示資訊（`drive/v3/about`）**：僅讀取你的 Google 帳號顯示名稱與電子郵件，用於在本機 Savu 管理中心標示目前連線的 Google Drive 卡片。

### B. 其他儲存連線與本機偏好設定

僅儲存於本機瀏覽器隔離的擴充功能儲存區（`chrome.storage.local`）：

- **儲存連線設定**：你主動填寫的 NAS WebDAV 網址與憑證，以及 OneDrive、Dropbox、Google Drive 的 OAuth 權杖與帳號顯示資訊；
- **偏好與網站規則**：介面語言、預設儲存目標、常用專案目錄、自動子目錄規則、上傳攔截白名單與網站黑名單；
- **本機儲存紀錄**：近期儲存的檔名、來源頁面 URL、目標路徑與傳輸狀態，方便查詢或重試。

### C. 我們絕不收集的資料

Savu 絕不收集、記錄、出售或上傳你的瀏覽紀錄、已儲存素材、遙測日誌或任何廣告識別碼。

---

## 2. 資料用途說明

Savu 僅將本機資料及 Google Drive API 資料嚴格用於執行你主動觸發的核心功能（儲存素材、瀏覽與新建目錄、跨網頁檔案複用及標示已連線帳號），**絕不**用於廣告投放、使用者側寫、第三方資料交易或訓練任何 AI/ML 模型。

---

## 3. 資料共享、揭露與傳輸方式

Savu **不會**向任何第三方或 Savu 伺服器共享、出售或傳輸你的個人資料。所有網路連線僅於你主動操作時，由瀏覽器經 **HTTPS/TLS 加密直連**你選定的儲存服務（WebDAV NAS、Microsoft Graph API、Dropbox API 或 Google Drive API）。

---

## 4. 資料儲存、安全保護、保留期限與刪除方式

- **儲存與安全**：所有憑證、OAuth 權杖與紀錄僅存於瀏覽器沙盒內的 `chrome.storage.local`；雲端 API 傳輸全程採用 HTTPS/TLS 與官方 OAuth 2.0 授權。
- **保留期限**：本機資料僅在連線維持或擴充功能安裝期間保留於你的裝置；Savu 無遠端資料庫，不會在雲端留存副本。
- **刪除與撤銷授權**：
  - **在 Savu 內**：於 **Savu 管理中心 → 儲存與雲端硬碟** 移除連線即可立即刪除本機 OAuth 權杖與設定；卸载擴充功能將清除所有本機資料。
  - **在 Google 帳號**：隨時可至 [Google 帳號第三方存取權限（`https://myaccount.google.com/permissions`）](https://myaccount.google.com/permissions) 撤銷 Savu 的授權。

---

## 5. Google API 使用者資料政策聲明（Limited Use）

Savu 對從 Google API 取得資訊的使用與傳輸，完全遵守 [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy)，包含其中的 **Limited Use（限制使用）** 規範。

- Savu 僅申請 `https://www.googleapis.com/auth/drive.file`；
- Savu **不提供**任何 AI 影像生成功能，並嚴格禁止將 Google API 用於未經同意的私密影像（NCII）或違法用途；
- Savu **不會**將 Google 使用者資料傳送至外部伺服器或用於訓練通用 AI/ML 模型。

---

## 6. 瀏覽器權限說明

- **`storage`**：於本機保存儲存設定、偏好與紀錄；
- **`downloads`**：將檔案下載至本機電腦並開啟下載資料夾；
- **`sidePanel` / `contextMenus` / `activeTab` / `tabs` / `scripting`**：提供側邊欄工作台、右鍵選單、懸停/拖曳擷取、截圖與跨站檔案複用；
- **`webRequest` / `declarativeNetRequestWithHostAccess` / `<all_urls>`**：偵測目前分頁的影音串流並為擴充功能主動下載補上合法 Referer；
- **`offscreen`**：於離屏文件中完成瀏覽器本地無損影片混流、格式轉換、長截圖拼接與 OPFS 串流寫盤；
- **`clipboardWrite`**：僅於主動點擊複製時寫入剪貼簿；
- **`identity`**：完成官方 OAuth 2.0 雲端授權流程。

---

## 7. 政策更新與聯絡方式

如對本隱私權政策或資料刪除有任何疑問，請聯絡開發者：

- **電子郵件**：`theoworks2@gmail.com`
- **GitHub Issues**：[https://github.com/savulabs/savu/issues](https://github.com/savulabs/savu/issues)
- **官方網站**：[https://savu.top/](https://savu.top/)
