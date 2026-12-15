# 群暉 DSM（WebDAV Server）

先在 DSM 安裝 **WebDAV Server**，再用 **群暉 DSM** 預設連線。目標使用者需要同時獲准使用套件和存取所選共享資料夾。

## 區域網路連線 {#local-access}

### 在 DSM 啟用並授權

1. 開啟 **套件中心**，安裝並啟動 **WebDAV Server**。
2. 在套件裡啟用 HTTP 或 HTTPS，記下連接埠。預設值為 HTTP `5005`、HTTPS `5006`。
3. 在 **控制面板 → 應用程式權限** 中核對使用者能否使用 WebDAV Server，再在 **共享資料夾** 的權限中檢查目標資料夾讀寫權限。 [群暉 WebDAV Server 圖文教學](https://kb.synology.com/en-us/DSM/tutorial/How_to_access_files_on_Synology_NAS_with_WebDAV)

### 在 Savu 中連線

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟**，點選 **群暉 DSM**。
2. 輸入 WebDAV 地址、DSM 帳號和密碼。可信區域網路可使用 `http://192.168.1.10:5005/` 這類地址。使用 HTTPS 時，填與裝置憑證匹配的網域名稱和實際連接埠。 [DSM 憑證管理](https://kb.synology.com/en-us/DSM/help/DSM/AdminCenter/connection_certificate?version=7)
3. 點 **瀏覽資料夾**，選擇 DSM 中對該帳號開放的共享資料夾。確認 **測試連線** 顯示 **目前資料夾可讀寫**，再點 **儲存連線**。

![Savu 的群暉 DSM 配置表單和 WebDAV 服務地址填寫範例](/images/tutorial/zh-tw/nas-synology.webp)

## 外網連線 {#remote-access}

使用 [VPN](/zh-tw/nas/vpn) 內可存取的 WebDAV 網址，或使用 [公網 HTTPS](/zh-tw/nas/public-https) 提供的 WebDAV Server 網址，例如 `https://dsm.example.com:5006/`。QuickConnect 的官方清單未將第三方 WebDAV 檔案存取列入支援範圍。 [QuickConnect 支援範圍](https://kb.synology.cn/zh-cn/DSM/tutorial/Which_services_support_QuickConnect)

在 **群暉 DSM** 卡片新增連線，填入外網網址及 DSM 帳號，選好共享資料夾後，從外網執行 **測試連線** 並儲存。
