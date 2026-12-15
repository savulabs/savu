# 通过公网 HTTPS 连接 NAS WebDAV

当你已经有外网可达的 HTTPS 服务，可以将其 WebDAV 地址作为异地连接。准备与域名匹配且浏览器信任的证书，以及有目标目录权限的 NAS 账号。

## 准备公网 WebDAV 地址

1. 按 [NAS 品牌教程](/nas/) 在内网启用 WebDAV，先确认目标目录正常读写。
2. 使用 NAS 的 HTTPS WebDAV 端口或已有的 HTTPS 反向代理，让异地电脑能访问 WebDAV。配置地址时保留实际对外域名、端口与路径，例如 `https://nas.example.com:5006/` 或 `https://nas.example.com/dav/`。
3. 使用反向代理时，确认列目录、文件读取和写入请求均可转发到 WebDAV 服务。按计划保存的文件大小核对代理的上传大小和超时设置。

公网 IP 会变化时，可以在 NAS 或路由器上配置 DDNS，让固定域名跟随公网 IP 更新。在 Savu 中填写这个域名对应的 HTTPS WebDAV 地址。仍需确认异地网络能访问 HTTPS 端口。 [绿联 DDNS 配置](https://www.ugnas.com/tutorial-detail/id-186.html) · [极空间 DDNS 配置](https://www.zspace.cn/help/?articleId=100261)

## 在异地设备中配置

1. 打开 **Savu 管理中心 → 存储与云盘**，按品牌新建连接。填写公网 HTTPS 地址，并输入 NAS WebDAV 账号与密码。
2. 点击 **浏览目录**，选定默认目录。点击 **测试连接**，看到 **当前目录可读写** 后保存。
3. 切换到异地网络或手机热点，在 Savu 中确认能列目录、保存一张小图并从 **远端文件** 查看。

![Savu WebDAV 配置表单中的公网 HTTPS 地址示例](/images/tutorial/nas-https.webp)

出现证书错误时，检查当前域名、证书有效期及证书链。能打开管理门户却无法列目录时，检查填写的是否为 WebDAV 服务地址。 [WebDAV 连接排查](/nas/webdav#troubleshooting)
