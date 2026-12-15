# 通过 VPN 连接 NAS WebDAV

已经在家庭路由器、NAS 或常开网关配好 VPN 时，可以让 Savu 通过该网络访问平常的 WebDAV 地址。

## 准备私网地址

1. 在 NAS 上启用 WebDAV 并确认局域网内能够列出目标文件夹。按 [NAS 品牌教程](/nas/) 完成对应设置。
2. 让异地电脑加入 VPN。如果 VPN 部署在另一台设备上，确认已开通到 NAS 网段的路由，并允许当前电脑访问 WebDAV 端口。 [Tailscale 子网路由示例](https://tailscale.com/docs/features/subnet-routers)
3. 准备 VPN 内可达的 WebDAV 地址。使用 HTTPS 时，沿用浏览器信任的域名和证书。在已配置可信私网的场景下，HTTP 地址的协议和端口应与 NAS 上启用的服务一致。

## 在 Savu 中验证

在 **Savu 管理中心 → 存储与云盘** 选择对应 NAS 预设。填入私网内的 WebDAV 地址和 NAS 账号，选择目标目录，然后点击 **测试连接 → 保存连接**。保持 VPN 在线，从异地网络保存一个测试文件并通过 **远端文件** 回读。

![Savu NAS 配置界面展示 HTTP 私有地址填写方式](/images/tutorial/nas-http.webp)

_图中 IP 和端口为示例。填写经 VPN 实际可达的地址。_
