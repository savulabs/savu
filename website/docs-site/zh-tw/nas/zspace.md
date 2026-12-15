# 極空間 ZSpace（WebDAV）

使用 **極空間 ZSpace** 預設時，按裝置設定頁顯示的 WebDAV 連接埠和可存取目錄填寫。

## 區域網路連線 {#local-access}

### 在極空間啟用 WebDAV

1. 在極空間管理端進入 **系統設定 → 檔案及共享服務 → WebDAV**，啟用服務。
2. 記下裝置顯示的協議和連接埠。啟用 HTTPS 時，準備與憑證匹配的主機名。常見預設連接埠為 `5005` 和 `5006`。
3. 確認連線用的極空間帳號對目標目錄有讀寫權限。 [極空間系統設定圖文說明](https://www.zspace.cn/help/?articleId=100070)

### 在 Savu 中連線

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟**，點選 **極空間 ZSpace**。
2. 在 **WebDAV 服務網址** 中填入裝置提供的地址並輸入極空間帳號和密碼。裝置啟用 HTTP `5005` 時，地址形式如 `http://192.168.1.10:5005/`。
3. 點 **瀏覽資料夾** 選擇可寫目錄，點 **測試連線** 檢查寫權限，然後點選 **儲存連線**。

![Savu 的極空間 ZSpace 配置表單，連接埠需要按裝置設定填寫](/images/tutorial/zh-tw/nas-zspace.webp)

## 外網連線 {#remote-access}

使用 [VPN](/zh-tw/nas/vpn) 內的 WebDAV 網址，或依 [公網 HTTPS](/zh-tw/nas/public-https) 設定填入可達的網域名稱與 WebDAV 連接埠。使用 DDNS 時，確認網域名稱會解析為外網可存取的位址。 [極空間 DDNS 指南](https://www.zspace.cn/help/?articleId=100261)

在 **極空間 ZSpace** 卡片新增連線，填入外網網址及極空間帳號，選好可寫入的資料夾後，從外網執行 **測試連線** 並儲存。
