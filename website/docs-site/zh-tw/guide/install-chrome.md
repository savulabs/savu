# 在 Chrome 安裝 Savu

需要桌面版 Chrome（也適用於 Brave、Arc 等 Chromium 瀏覽器）。

## 方式一：Chrome 線上應用程式商店一鍵安裝（推薦）

1. 開啟 [Chrome 線上應用程式商店中的 Savu](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc)，點選 **加到 Chrome**。
2. 在工具欄的擴充功能選單找到 **Savu**，可點選圖釘將它固定。開啟任意普通網頁，點選 Savu 圖示即可開啟側邊欄。
3. 透過官方商店安裝後會自動取得後續版本更新，無需手動操作。

## 方式二：手動載入 GitHub 離線安裝包（ZIP）

無法存取商店或希望手動離線部署時，可下載釋出包。確認解壓出來的資料夾裡直接包含 `manifest.json`。

1. 直接下載 [官網直連離線包 savu-latest.zip](https://savu.top/downloads/savu-latest.zip)，或從 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 的 **Assets** 下載 `savu-v*.zip`，解壓到以後方便找到的位置，例如 `~/Extensions/savu`。
2. 在 Chrome 位址列輸入 `chrome://extensions`。開啟右上角的 **開發人員模式**，點選 **載入未封裝項目**。
3. 選中包含 `manifest.json` 的資料夾。看到 Savu 卡片並處於啟用狀態，表示擴充功能已載入。
4. 在工具欄的擴充功能選單找到 **Savu**，可點選圖釘將它固定。開啟一個普通網頁，點選 Savu 圖示開啟側邊欄。

![Chrome 擴充功能管理頁的開發人員模式和載入未封裝項目按鈕](/images/tutorial/zh-tw/install-chrome.webp)

如果瀏覽器提示找不到清單，開啟解壓目錄檢查 `manifest.json` 是否在更深一層。安裝前已經開啟的網頁可以重新整理一次，再試 [第一次儲存到電腦](/zh-tw/guide/first-save)。
