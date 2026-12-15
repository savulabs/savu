# 綠聯 UGOS Pro WebDAV 設定

[區域網路連線](#local-access) · [外網連線](#remote-access)

## 區域網路連線 {#local-access}

### 在綠聯開啟 WebDAV

1. 登入 UGOS Pro，開啟 **控制面板 → 檔案服務 → WebDAV**，啟用服務。
2. 記下啟用的協議和連接埠。裝置的預設連接埠是 HTTP `5005` 和 HTTPS `5006`，以設定頁實際顯示為準。
3. 為登入用的 NAS 帳號授予目標共享資料夾的讀寫權限。 [綠聯官方圖文教學](https://www.ugnas.com/tutorial-detail/id-223.html)

### 在 Savu 中連線

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟**，點選 **綠聯 UGOS Pro**。
2. 在 **WebDAV 服務網址** 中填入實際地址，例如可信區域網路內的 `http://192.168.1.10:5005/`。如果已為 HTTPS 配置受信任的憑證，填寫憑證對應的主機名和實際連接埠。輸入 NAS 帳號和密碼。
3. 點 **瀏覽資料夾**，選中有寫權限的共享資料夾，例如 `/Savu`。回到表單後點擊 **測試連線**，看到 **目前資料夾可讀寫** 後點擊 **儲存連線**。

![Savu 的綠聯 UGOS Pro 配置表單，包含 WebDAV 地址、帳號、預設儲存目錄和測試按鈕](/images/tutorial/zh-tw/nas-ugreen.webp)

選一張測試圖片儲存到綠聯，再開啟 Savu 側邊欄的 **遠端檔案**，進入所選資料夾檢視。

## 外網連線 {#remote-access}

先完成區域網路設定，確認帳號可以讀寫目標資料夾。已有私人網路時，可使用 [VPN](/zh-tw/nas/vpn)。已有外網可達的網域名稱和受信任的憑證時，可設定 [公網 HTTPS 與 DDNS](/zh-tw/nas/public-https)。在 Savu 填入實際的 WebDAV 網址，例如 `https://nas.example.com:5006/`。 [綠聯 WebDAV 外網存取](https://ai.ugreen.com/blogs/how-to/access-ugreen-nas-files-via-webdav) · [綠聯 DDNS](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu 綠聯設定表單中的公網 HTTPS 範例](/images/tutorial/zh-tw/nas-https.webp)

### 進階方案：透過 UGREENlink 和 Nginx 連線 {#ugreenlink-nginx}

透過 NAS 上的 Nginx 將 UGREENlink 網域的 `/dav/` 路徑轉發到本機 WebDAV 服務，可直接共用 UGREENlink 的 HTTPS 入口，無需公網 IP 或自建憑證。[UGREENlink 官方教學](https://www.ugnas.com/tutorial-detail/id-187.html)

1. 在 **控制面板 → 檔案服務 → WebDAV** 確認已啟用 HTTPS（預設連接埠 `5006`）。
2. 以管理員身分透過 SSH 登入 NAS，新增或編輯 Nginx 設定檔：

```bash
sudo vi /etc/nginx/conf.d/webdav.conf
```

貼上以下內容並儲存：

<<< @/nas/ugreenlink-webdav.conf{nginx}

3. 驗證設定並重新載入 Nginx：

```bash
sudo nginx -t && sudo systemctl reload nginx
```

4. 從外網開啟 `https://ug.link/你的UGREENid`，複製重新導向後的網域名稱並加上 `/dav/`，例如 `https://xxx.cn91.ug.link/dav/`。
5. 在 **Savu 管理中心 → 儲存與雲端硬碟 → 綠聯 UGOS Pro** 新增外網連線。填入網址及 NAS 帳號、密碼，選好資料夾後點選 **測試連線**。確認可讀寫後點選 **儲存連線**，從外網儲存一張圖片並透過 **遠端檔案** 開啟。

::: tip 排查提示
若出現 `404` 或連線失敗，請確認 WebDAV HTTPS 服務（`5006`）已啟動且 Nginx 已重新載入；系統韌體更新後若失效，重新檢查 `/etc/nginx/conf.d/webdav.conf` 即可。
:::
