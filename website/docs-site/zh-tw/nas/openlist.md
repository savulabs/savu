# OpenList / AList（WebDAV 橋接）

已有 OpenList 或 AList 服務時，可以用它提供的 WebDAV 存取已掛載目錄。能否上傳或建立目錄由橋接服務的使用者權限和實際儲存驅動共同決定。

## 在 OpenList / AList 中授權

1. 在 OpenList / AList 後臺確認目標雲端硬碟已經掛載。先用準備連線 Savu 的使用者開啟掛載目錄，確認該使用者能存取目標路徑。
2. 為該使用者啟用 **WebDAV 讀取**。需要儲存檔案時，再授予 **WebDAV 管理** 及當前版本要求的上傳、建目錄等操作權限。測試連線可能嘗試刪除臨時測試檔案。 [OpenList WebDAV 權限說明](https://doc.oplist.org/guide/advanced/webdav) · [AList WebDAV 文件](https://alistgo.com/guide/webdav.html)
3. 確定裝置能存取的 WebDAV 完整地址。公網 HTTPS 地址可形如 `https://files.example.com/dav/`，區域網路地址可形如 `http://192.168.1.70:5244/dav/`。有代理字首時保留實際路徑。

## 在 Savu 中連線

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟 → 通用 WebDAV / Nextcloud**，填入 WebDAV 地址和橋接服務的帳號密碼。
2. 點選 **瀏覽資料夾**，進入對應雲端硬碟掛載目錄，選擇可寫的目標子目錄。在 **預設儲存資料夾** 中保留掛載名及目錄路徑，例如 `/素材盤/Savu`。
3. 點選 **測試連線**。需要儲存檔案時，確認所選目錄顯示 **目前資料夾可讀寫**，再儲存連線。

![Savu 通用 WebDAV 配置表單填寫帶 dav 路徑的橋接服務地址](/images/tutorial/zh-tw/nas-alist.webp)

目錄可讀、寫入失敗時，分別檢查使用者權限、掛載的驅動能力以及該雲端硬碟目錄能否在 OpenList / AList 網頁端上傳。
