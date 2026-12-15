# 通用 WebDAV 連線

已有 HTTP 或 HTTPS WebDAV 服務的裝置，可以通過 **通用 WebDAV / Nextcloud** 預設連線。威聯通 QNAP 可按 QTS 或 QuTS hero 版本啟用 WebDAV。TrueNAS 使用者可填寫當前版本或自行部署的 WebDAV 服務提供的地址。 [QNAP WebDAV 文件](https://www.qnap.com/en/how-to/faq/article/how-to-enable-webdav-on-qnap-nas) · [TrueNAS WebDAV 應用](https://apps.truenas.com/catalog/webdav/)

## 填寫連線資訊

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟 → 通用 WebDAV / Nextcloud**。
2. 將伺服器給出的完整地址填入 **WebDAV 服務網址**，例如 `https://files.example.com/dav/`。保留協議、非預設連接埠及 `/dav/` 等服務字首。
3. 輸入服務端帳號和密碼。點 **瀏覽資料夾** 後，按服務地址的根目錄選好目標，再點 **選定此資料夾為預設**。例如上面的地址配合 `/Savu` 會儲存到 `/dav/Savu/`。
4. 點 **測試連線**，看到 **目前資料夾可讀寫** 後點擊 **儲存連線**。可取消 **儲存後直接設為全域預設儲存**，改用儲存時的目標選擇器手動挑選。

![Savu 通用 WebDAV 表單和目標目錄欄位](/images/tutorial/zh-tw/nas-webdav.webp)

![Savu 連線本機示範 WebDAV 後選擇預設資料夾的畫面](/images/tutorial/zh-tw/nas-directory-picker.webp)

## 看一次完整連線操作

錄屏連線本地演示用 WebDAV 服務，展示填寫地址、測試連線和選擇預設目錄。

_錄影使用簡體中文介面。_

<DocVideo file="webdav-setup" />

## 連線與寫入排查 {#troubleshooting}

- **認證失敗（401 / 403）**。核對帳號密碼、WebDAV 服務權限和目標資料夾權限。
- **目標路徑不存在（404）**。核對服務地址的連接埠和字首，先將預設目錄填為 `/`，再用 **瀏覽資料夾** 選實際目錄。
- **HTTPS 連線失敗**。確認憑證在瀏覽器內受信任，且地址主機名與憑證匹配。
- **目錄可讀，無法寫入**。點 **瀏覽資料夾** 切換到可寫共享資料夾，再測試。測試會嘗試寫入一個小檔案，寫入成功後再嘗試刪除它。

![Savu 在所選預設目錄顯示測試連線成功及當前目錄可讀寫](/images/tutorial/zh-tw/nas-connection-test.webp)
