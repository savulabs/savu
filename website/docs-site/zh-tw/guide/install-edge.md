# 在 Edge 安裝 Savu

## 方式一：Microsoft Edge 商店一鍵安裝（推薦）

1. 開啟 [Microsoft Edge 附加元件商店中的 Savu](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)，點選 **取得**。
2. 在工具欄擴充功能選單中找到 **Savu**，可將它固定顯示在工具欄上。
3. 透過官方商店安裝後會自動取得後續版本更新。

## 方式二：手動載入 GitHub 離線安裝包（ZIP）

1. 直接下載 [官網直連離線包 savu-latest.zip](https://savu.top/downloads/savu-latest.zip)，或從 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 的 **Assets** 下載 `savu-v*.zip`，解壓到一個固定位置。
2. 在 Edge 位址列輸入 `edge://extensions`，開啟 **開發人員模式**，點選 **載入解壓縮**。
3. 選擇直接包含 `manifest.json` 的資料夾。檢查 **已安裝的擴充功能** 中是否出現 Savu，並確認為啟用狀態。
4. 開啟一個普通網頁，從工具欄的擴充功能選單點選 **Savu** 開啟側邊欄。需要常用入口時，可以把 Savu 顯示在工具欄上。

![Microsoft Edge 擴充功能管理頁中的開發人員模式開關](https://learn.microsoft.com/zh-tw/microsoft-edge/extensions/getting-started/extension-sideloading-images/developermode-toggle.png)

截圖來自微軟的擴充功能安裝指南。 [Microsoft Learn](https://learn.microsoft.com/zh-tw/microsoft-edge/extensions/getting-started/extension-sideloading)

安裝完成後，開啟 [第一次儲存到電腦](/zh-tw/guide/first-save) 驗證擴充功能能否讀取當前網頁。
