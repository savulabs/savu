# 連線 NAS 與 WebDAV

1. 開啟 Savu 側邊欄，點選右上角的齒輪，進入 **Savu 管理中心**。

   ![Savu 側邊欄右上角開啟管理中心的齒輪按鈕](/images/tutorial/zh-tw/open-dashboard.webp)

2. 開啟 **儲存與雲端硬碟**，在 **新增 NAS** 中選擇品牌。Nextcloud、OpenList / AList 和其他 WebDAV 服務使用 **通用 WebDAV / Nextcloud** 卡片。

   ![Savu 管理中心的 NAS 品牌卡片](/images/tutorial/zh-tw/storage-overview.webp)

## 按裝置或服務選擇

- [綠聯 UGOS Pro](/zh-tw/nas/ugreen)（區域網路和外網）
- [飛牛 fnOS](/zh-tw/nas/fnos)（區域網路和 FN Connect）
- [群暉 DSM](/zh-tw/nas/synology)（WebDAV Server 套件）
- [極空間 ZSpace](/zh-tw/nas/zspace)（檔案及共享服務）
- [Nextcloud](/zh-tw/nas/nextcloud)（個人 WebDAV 地址和應用密碼）
- [OpenList / AList](/zh-tw/nas/openlist)（已掛載儲存的 WebDAV 橋接）
- [通用 WebDAV](/zh-tw/nas/webdav)（已有 WebDAV 服務的其他裝置）

## 通用遠端連線

- [通過 VPN 連線](/zh-tw/nas/vpn)（使用 VPN 內可達的 WebDAV 地址）
- [通過公網 HTTPS 連線](/zh-tw/nas/public-https)（使用公網網域名稱、受信任的憑證和 WebDAV 路徑）

**測試連線失敗時**，在家請確認電腦和 NAS 連在同一個 Wi‑Fi 或區域網路，並核對 NAS 設定中已啟用的 WebDAV 連接埠。在外網時，請開啟上方對應品牌的教學，依該頁的遠端連線步驟填寫網址。 [WebDAV 連線排查](/zh-tw/nas/webdav#troubleshooting)
