# 連線 Google Drive

::: info 最小權限說明（`drive.file`）
Savu 僅申請 `drive.file` 權限，目錄選擇器只會顯示 Savu 有權存取的資料夾，不會讀取你雲端硬碟中的其他私人檔案。首次連線時可直接從 Savu 建立 `Savu` 資料夾。[Google Drive 授權範圍說明](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
:::

## 登入並允許存取檔案

1. 開啟 **Savu 管理中心 → 儲存與雲端硬碟 → 雲端硬碟直連 → Google Drive**。
2. 按需要勾選 **授權後直接設為全域預設儲存**，點選 **連線並登入 Google Drive**。Chrome 優先使用瀏覽器身份授權，Edge 等瀏覽器會開啟 Google 網頁授權。

   ![Savu 的 Google Drive 授權視窗，說明 drive.file 權限與連線按鈕](/images/tutorial/zh-tw/cloud-google-drive.webp)

3. 在 Google 授權頁面選擇要使用的帳號。出現權限核取方塊時，勾選允許 **檢視、編輯、建立和刪除您在此應用中使用的特定 Google 雲端硬碟檔案**，再繼續。

## 選擇目錄並驗證連線

1. 返回 Savu 後，在目錄選擇器裡點選 **新增資料夾**，建立 `Savu` 或你自己的專案目錄。選中後點擊 **選定此資料夾為預設**。
2. 儲存一張測試圖片，確認能在 Google Drive 網頁及 Savu 的 **遠端檔案** 中檢視。
3. 遇到 **需重登** 或權限未授予時，在 Google Drive 卡片上點選 **重新授權**，再次檢查 Google 頁面中的檔案存取選項。
