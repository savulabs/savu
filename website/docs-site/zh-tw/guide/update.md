# 更新 Savu 並保留配置

透過 [Chrome 線上應用程式商店](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) 或 [Microsoft Edge 商店](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh) 安裝的使用者會由瀏覽器**自動更新**，無需手動操作。

## 更新 GitHub 手動安裝包（ZIP）

GitHub Releases 釋出的完整安裝包使用固定擴充功能 ID。用原目錄和原瀏覽器配置檔案重新載入，可以繼續使用已有的儲存配置、常用目錄和記錄。

1. 直接下載新版 [官網離線包 savu-latest.zip](https://savu.top/downloads/savu-latest.zip) 或在 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 下載 `savu-v*.zip`，解壓到一個臨時資料夾。
2. 找到此前載入 Savu 的安裝資料夾，用新版檔案覆蓋舊版檔案，確保更新後的 `manifest.json` 仍在該目錄的頂層。
3. 開啟 `chrome://extensions` 或 `edge://extensions`，在原來的 Savu 卡片上點選 **重新載入**。
4. 檢查卡片顯示的新版本號。重新整理原先開啟的網頁，開啟 Savu 的 **管理中心** 或 **記錄** 確認已有資料仍可存取。

![Chrome 擴充功能管理頁上 Savu 卡片的重新載入入口](/images/tutorial/zh-tw/update-chrome.webp)

::: warning 保留原來的擴充功能
從瀏覽器移除擴充功能會清理該擴充功能的本地資料。先確認正在更新原來的擴充功能卡片，再繼續操作。
:::
