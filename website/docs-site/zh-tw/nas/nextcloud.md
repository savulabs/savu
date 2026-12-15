# Nextcloud（WebDAV 與應用密碼）

使用 **通用 WebDAV / Nextcloud** 預設，可以把網頁素材寫入 Nextcloud 個人檔案區。

## 準備個人 WebDAV 地址和密碼

1. 登入 Nextcloud，開啟 **檔案 → 檔案設定**，複製頁面顯示的 WebDAV 地址。自建例項有安裝子路徑時，一併保留。 [Nextcloud WebDAV 幫助](https://docs.nextcloud.com/server/latest/user_manual/zh_CN/files/access_webdav.html)
2. 開啟帳號頭像選單下的 **個人設定 → 安全**，在 **裝置和會話** 區域建立一個用於 Savu 的應用密碼。啟用了雙重驗證時，使用應用密碼授權。 [Nextcloud 應用密碼](https://docs.nextcloud.com/server/latest/user_manual/en/session_management.html#managing-devices)

## 在 Savu 中連線

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟 → 通用 WebDAV / Nextcloud**，將 **連線名稱** 改為便於識別的 `Nextcloud`。
2. 填寫複製的地址，例如 `https://cloud.example.com/remote.php/dav/files/demo/`。**帳號** 填 Nextcloud 使用者名稱，**密碼 / 應用程式密碼** 填剛建立的應用密碼。
3. 點 **瀏覽資料夾** 選擇或建立 `Savu` 資料夾。選定的 **預設儲存資料夾** 相對於個人 WebDAV 地址，例如 `/Savu`。點選 **測試連線** 確認可寫，然後 **儲存連線**。

![Savu 通用 WebDAV 表單填寫 Nextcloud 個人地址和預設目錄的範例](/images/tutorial/zh-tw/nas-nextcloud.webp)

如果帳號驗證失敗，核對 WebDAV 地址中的使用者路徑及應用密碼。要停用專用於 Savu 的密碼，可以在 Nextcloud 的 **安全 → 裝置和會話** 撤銷它。
