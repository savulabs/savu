# 连接网盘

打开 Savu 侧边栏右上角的齿轮 → **存储与云盘**，在 **网盘直连** 中选择服务。首次连接时，跟随该网盘官方授权页面完成登录，再返回 Savu 选择保存目录。

- [Microsoft OneDrive](/cloud/onedrive)（使用微软账号授权）
- [Dropbox](/cloud/dropbox)（使用 Dropbox 账号授权）
- [Google Drive](/cloud/google-drive)（使用 Google 账号授予指定文件访问权限）
- [百度网盘](/cloud/baidu)（百度官方 OAuth 2.0 零中转授权，专属 `/apps/Savu` 目录隔离）

![Savu 管理中心的网盘直连入口，包含 OneDrive、Dropbox、Google Drive 和百度网盘](/images/tutorial/storage-overview.webp)

界面中的 115 网盘目前展示接入预告（支持前端 PKCE 零中转授权）。对于其他需要自建网关或暂未内置的网盘，如果你已部署 OpenList / AList，可以把 **已经挂载且具备相应权限** 的目录作为 WebDAV 存储连接。 [OpenList / AList 桥接教程](/nas/openlist)
