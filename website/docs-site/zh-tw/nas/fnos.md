# 飛牛 fnOS WebDAV 設定

[區域網路連線](#local-access) · [透過 FN Connect 遠端連線](#remote-access)

## 區域網路連線 {#local-access}

### 在飛牛開啟 WebDAV

1. 在 fnOS 開啟 **系統設定 → 檔案共享協議 → WebDAV**，啟用 **WebDAV 服務**。
2. 點 **設定可見資料夾範圍**，選擇需要通過 WebDAV 存取的共享資料夾，並確認帳號具備寫入權限。
3. 記下設定頁顯示的 HTTP 或 HTTPS 連接埠。常見預設值為 `5005` 或 `5006`。

### 在 Savu 中連線

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟**，點選 **飛牛 fnOS**。
2. 填入 WebDAV 服務地址和飛牛帳號密碼。可信區域網路 HTTP 範例為 `http://192.168.1.10:5005/`。啟用 HTTPS 時，使用瀏覽器信任的憑證對應的主機名和實際連接埠。
3. 點 **瀏覽資料夾** 選好共享資料夾，再點 **測試連線**。確認 **目前資料夾可讀寫** 後，點選 **儲存連線**。

![Savu 的飛牛 fnOS 配置表單和區域網路地址範例](/images/tutorial/zh-tw/nas-fnos.webp)

## 透過 FN Connect 遠端連線 {#remote-access}

裝置顯示 FN Connect 的 WebDAV 開關和專用網址時，可用它從外網連線。請先啟用上述 WebDAV 服務並設定可見資料夾。

1. 在 fnOS 開啟 **系統設定（系统设置）→ 遠端存取（远程访问）→ FN Connect**。啟用服務後點選 **進階設定（高级设置）**。

   ![飛牛遠端存取頁的 FN Connect 開關和進階設定入口](/images/fnos-1-remote.jpg)

2. 開啟 **允許透過 FN Connect 遠端存取 WebDAV 服務（允许通过 FN Connect 远程访问 WebDAV 服务）**。

   ![FN Connect 進階設定中的遠端 WebDAV 開關](/images/fnos-2-webdav-toggle.jpg)

3. 回到 **檔案共享協定（文件共享协议）→ WebDAV**，從頁面底部的 **其他連線方式（其他连接方式）→ FN Connect** 複製 WebDAV 網址。

   ![飛牛 WebDAV 頁面底部複製 FN Connect 專用網址的位置](/images/fnos-3-webdav-url.png)

4. 在 **Savu 管理中心 → 儲存與雲端硬碟 → 飛牛 fnOS** 新增連線。將複製的完整網址貼到 **WebDAV 服務網址**，填入飛牛 NAS 帳號和密碼。
5. 點選 **瀏覽資料夾** 選擇可寫入的資料夾。**測試連線** 成功後點選 **儲存連線**。從外網儲存一張測試圖片，再從 **遠端檔案** 開啟。

若裝置沒有顯示該開關或專用網址，可使用 [VPN](/zh-tw/nas/vpn) 或 [公網 HTTPS](/zh-tw/nas/public-https)。 [飛牛官方遠端存取說明](https://help.fnnas.com/articles/v1/access/how-access)
