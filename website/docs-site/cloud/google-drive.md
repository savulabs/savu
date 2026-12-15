# 连接 Google Drive

::: info 最小权限说明（`drive.file`）
Savu 仅申请 `drive.file` 权限，目录选择器只会显示 Savu 有权访问的文件夹，不会读取你网盘中的其他私人文件。首次连接时可直接从 Savu 创建 `Savu` 目录。[Google Drive 授权范围说明](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
:::

## 登录并允许访问文件

1. 打开 **Savu 管理中心 → 存储与云盘 → 网盘直连 → Google Drive**。
2. 按需要勾选 **授权后直接设为全局默认存储**，点击 **连接并登录 Google Drive**。Chrome 优先使用浏览器身份授权，Edge 等浏览器会打开 Google 网页授权。

   ![Savu 的 Google Drive 授权窗口，说明 drive.file 权限与连接按钮](/images/tutorial/cloud-google-drive.webp)

3. 在 Google 授权页面选择要使用的账号。出现权限复选框时，勾选允许 **查看、编辑、创建和删除您在此应用中使用的特定 Google 云端硬盘文件**，再继续。

## 选择目录并验证连接

1. 返回 Savu 后，在目录选择器里点击 **新建文件夹**，创建 `Savu` 或你自己的项目目录。选中后点击 **选定此目录为默认**。
2. 保存一张测试图片，确认能在 Google Drive 网页及 Savu 的 **远端文件** 中查看。
3. 遇到 **需重登** 或权限未授予时，在 Google Drive 卡片上点击 **重新授权**，再次检查 Google 页面中的文件访问选项。
