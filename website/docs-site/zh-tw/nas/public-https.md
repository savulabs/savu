# 通過公網 HTTPS 連線 NAS WebDAV

當你已經有外網可達的 HTTPS 服務，可以將其 WebDAV 地址作為異地連線。準備與網域名稱匹配且瀏覽器信任的憑證，以及有目標目錄權限的 NAS 帳號。

## 準備公網 WebDAV 地址

1. 按 [NAS 品牌教學](/zh-tw/nas/) 在內網啟用 WebDAV，先確認目標目錄正常讀寫。
2. 使用 NAS 的 HTTPS WebDAV 連接埠或已有的 HTTPS 反向代理，讓異地電腦能存取 WebDAV。配置地址時保留實際對外網域名稱、連接埠與路徑，例如 `https://nas.example.com:5006/` 或 `https://nas.example.com/dav/`。
3. 使用反向代理時，確認列目錄、檔案讀取和寫入請求均可轉發到 WebDAV 服務。按計劃儲存的檔案大小核對代理的上傳大小和超時設定。

若公網 IP 會變動，可在 NAS 或路由器設定 DDNS，讓固定的主機名稱指向最新 IP。在 Savu 填寫對應的 HTTPS WebDAV 網址，並從外部網路確認 HTTPS 連接埠可存取。 [綠聯 DDNS 設定](https://www.ugnas.com/tutorial-detail/id-186.html) · [極空間 DDNS 設定](https://www.zspace.cn/help/?articleId=100261)

## 在異地裝置中配置

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟**，按品牌新建連線。填寫公網 HTTPS 地址，並輸入 NAS WebDAV 帳號與密碼。
2. 點選 **瀏覽資料夾**，選定預設目錄。點選 **測試連線**，看到 **目前資料夾可讀寫** 後儲存。
3. 切換到異地網路或手機熱點，在 Savu 中確認能列目錄、儲存一張小圖並從 **遠端檔案** 檢視。

![Savu WebDAV 配置表單中的公網 HTTPS 地址範例](/images/tutorial/zh-tw/nas-https.webp)

出現憑證錯誤時，檢查當前網域名稱、憑證有效期及憑證鏈。能開啟管理門戶卻無法列目錄時，檢查填寫的是否為 WebDAV 服務地址。 [WebDAV 連線排查](/zh-tw/nas/webdav#troubleshooting)
