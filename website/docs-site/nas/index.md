# 连接 NAS 与 WebDAV

1. 打开 Savu 侧边栏，点击右上角的齿轮，进入 **Savu 管理中心**。

   ![Savu 侧边栏右上角打开管理中心的齿轮按钮](/images/tutorial/open-dashboard.webp)

2. 打开 **存储与云盘**，在 **添加 NAS** 中选择你的 NAS 品牌。Nextcloud、OpenList / AList 和其他 WebDAV 服务使用 **通用 WebDAV / Nextcloud** 卡片。

   ![Savu 管理中心「存储与云盘」页面中的 NAS 品牌卡片](/images/tutorial/storage-overview.webp)

## 按设备或服务选择

- [绿联 UGOS Pro](/nas/ugreen)（局域网和外网）
- [飞牛 fnOS](/nas/fnos)（局域网和 FN Connect）
- [群晖 DSM](/nas/synology)（WebDAV Server 套件）
- [极空间 ZSpace](/nas/zspace)（文件及共享服务）
- [Nextcloud](/nas/nextcloud)（个人 WebDAV 地址和应用密码）
- [OpenList / AList](/nas/openlist)（已挂载存储的 WebDAV 桥接）
- [通用 WebDAV](/nas/webdav)（已有 WebDAV 服务的其他设备）

## 通用远程接入

- [通过 VPN 连接](/nas/vpn)（使用 VPN 内可达的 WebDAV 地址）
- [通过公网 HTTPS 连接](/nas/public-https)（使用公网域名、可信证书和 WebDAV 路径）

**测试连接失败时**，在家先确认电脑和 NAS 连在同一个 Wi‑Fi 或局域网，并核对 NAS 设置中已启用的 WebDAV 端口。人在外网时，请打开上方对应的品牌页，按该页的远程连接步骤填写地址。 [WebDAV 连接排查](/nas/webdav#troubleshooting)
