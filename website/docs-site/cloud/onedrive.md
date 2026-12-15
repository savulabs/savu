# 连接 Microsoft OneDrive

从微软官方登录页授权后，可将网页素材保存到 OneDrive。工作或学校账号的授权取决于组织对应用访问的设置。 [Microsoft Graph 授权说明](https://learn.microsoft.com/graph/permissions-reference#filesreadwrite)

## 登录并选择默认目录

1. 打开 **Savu 管理中心 → 存储与云盘 → 网盘直连 → OneDrive**。
2. 按需要勾选 **授权后直接设为全局默认存储**，点击 **连接并登录 OneDrive**。

   ![Savu 的 OneDrive 授权窗口，包含默认存储选项和登录按钮](/images/tutorial/cloud-onedrive.webp)

3. 在微软授权标签页确认要使用的账号和权限。如果当前浏览器已经登录微软账号，授权页可能沿用该会话。确认授权后返回 Savu。
4. 在目录选择器中选择已有目录，或点击 **新建文件夹** 创建 `Savu`，然后点 **选定此目录为默认**。以后可以在 OneDrive 卡片上点击 **选默认目录** 修改。

## 验证并重新授权

保存一张测试图片，在 OneDrive 网页或 Savu 的 **远端文件** 中查看。授权过期或需要切换 OneDrive 账号时，回到 **存储与云盘**，点击卡片上的 **重新授权**。

## 其他网盘

<a id="dropbox"></a>

[查看 Dropbox 接入步骤](/cloud/dropbox)

<a id="google-drive"></a>

[查看 Google Drive 接入步骤](/cloud/google-drive)
