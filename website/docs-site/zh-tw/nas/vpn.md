# 通過 VPN 連線 NAS WebDAV

已經在家庭路由器、NAS 或常開閘道器配好 VPN 時，可以讓 Savu 通過該網路存取平常的 WebDAV 地址。

## 準備私網地址

1. 在 NAS 上啟用 WebDAV 並確認區域網路內能夠列出目標資料夾。按 [NAS 品牌教學](/zh-tw/nas/) 完成對應設定。
2. 讓異地電腦加入 VPN。如果 VPN 部署在另一臺裝置上，確認已開通到 NAS 網段的路由，並允許當前電腦存取 WebDAV 連接埠。 [Tailscale 子網路由範例](https://tailscale.com/docs/features/subnet-routers)
3. 準備 VPN 內可達的 WebDAV 地址。使用 HTTPS 時，沿用瀏覽器信任的網域名稱和憑證。在已配置可信私網的場景下，HTTP 地址的協議和連接埠應與 NAS 上啟用的服務一致。

## 在 Savu 中驗證

在 **Savu 管理中心 → 儲存與雲端硬碟** 選擇對應 NAS 預設。填入私網內的 WebDAV 地址和 NAS 帳號，選擇目標目錄，然後點選 **測試連線 → 儲存連線**。保持 VPN 線上，從異地網路儲存一個測試檔案並通過 **遠端檔案** 回讀。

![Savu NAS 配置介面展示 HTTP 私有地址填寫方式](/images/tutorial/zh-tw/nas-http.webp)

_圖中 IP 和連接埠為範例。填寫經 VPN 實際可達的地址。_
