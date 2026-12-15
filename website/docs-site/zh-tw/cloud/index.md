# 連線雲端硬碟

開啟 Savu 側邊欄右上角的齒輪 → **儲存與雲端硬碟**，在 **雲端硬碟直連** 中選擇服務。首次連線時，跟隨該雲端硬碟官方授權頁面完成登入，再返回 Savu 選擇儲存目錄。

- [Microsoft OneDrive](/zh-tw/cloud/onedrive)（使用微軟帳號授權）
- [Dropbox](/zh-tw/cloud/dropbox)（使用 Dropbox 帳號授權）
- [Google Drive](/zh-tw/cloud/google-drive)（使用 Google 帳號授予指定檔案存取權限）
- [百度網盤](/zh-tw/cloud/baidu)（百度官方 OAuth 2.0 零中轉授權，專屬 `/apps/Savu` 目錄隔離）

![Savu 管理中心的雲端硬碟直連入口，包含 OneDrive、Dropbox、Google Drive 和百度網盤](/images/tutorial/zh-tw/storage-overview.webp)

介面中的 115 雲端硬碟目前展示連線預告（支援前端 PKCE 零中轉授權）。對於其他需要自建閘道或暫未內建的雲端硬碟，如果你已部署 OpenList / AList，可以把 **已經掛載且具備相應權限** 的目錄作為 WebDAV 儲存連線。 [OpenList / AList 橋接教學](/zh-tw/nas/openlist)
