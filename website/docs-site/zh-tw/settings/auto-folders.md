# 按網域名稱或年月自動建子目錄

在 **管理中心 → 採集與偏好設定 → 自動依規則建立子資料夾** 裡選擇歸檔方式。設定可用於本地電腦、NAS 和支援的雲端硬碟。

![採集與偏好設定中的自動按規則建子目錄下拉框](/images/tutorial/zh-tw/settings-auto-folders.webp)

假設目標目錄是 `Savu`，從 `example.com` 儲存 `poster.png`，儲存時間為 2026 年 12 月。

- **不自動建立**（預設）儲存為 `Savu/poster.png`。
- **依來源網域** 儲存為 `Savu/example.com/poster.png`。
- **依年月 (YYYY-MM)** 儲存為 `Savu/2026-12/poster.png`。
- **依年月 + 網域** 儲存為 `Savu/2026-12/example.com/poster.png`。

選好後儲存一個檔案，在 [記錄](/zh-tw/guide/records) 檢視實際路徑。檔案 [直接拖進遠端目錄](/zh-tw/guide/remote-drag) 時會按投放位置儲存。
