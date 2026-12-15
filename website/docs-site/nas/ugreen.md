# 绿联 UGOS Pro WebDAV 配置

[局域网连接](#local-access) · [外网连接](#remote-access)

## 局域网连接 {#local-access}

### 在绿联开启 WebDAV

1. 登录 UGOS Pro，打开 **控制面板 → 文件服务 → WebDAV**，启用服务。
2. 记下启用的协议和端口。设备的默认端口是 HTTP `5005` 和 HTTPS `5006`，以设置页实际显示为准。
3. 为登录用的 NAS 账号授予目标共享文件夹的读写权限。 [绿联官方图文教程](https://www.ugnas.com/tutorial-detail/id-223.html)

### 在 Savu 中连接

1. 打开 **Savu 管理中心 → 存储与云盘**，点击 **绿联 UGOS Pro**。
2. 在 **WebDAV 服务地址** 中填入实际地址，例如可信局域网内的 `http://192.168.1.20:5005/`。如果已为 HTTPS 配置可信证书，填写证书对应的主机名和实际端口。输入 NAS 账号和密码。
3. 点 **浏览目录**，选中有写权限的共享文件夹，例如 `/共享文件夹/网页采集`。回到表单后点击 **测试连接**，看到 **当前目录可读写** 后点击 **保存连接**。

![Savu 的绿联 UGOS Pro 配置表单，包含 WebDAV 地址、账号、默认保存目录和测试按钮](/images/tutorial/nas-ugreen.webp)

选一张测试图片保存到绿联，再打开 Savu 侧边栏的 **远端文件**，进入配置时所选目录查看。

## 外网连接 {#remote-access}

先完成上面的局域网步骤，确认账号可读写目标共享文件夹。已有私网时，可使用 [VPN 接入](/nas/vpn)。已有公网域名和可信证书时，可使用 [公网 HTTPS 和 DDNS](/nas/public-https)。在 Savu 中填入实际的 WebDAV 地址，例如 `https://nas.example.com:5006/`。 [绿联 WebDAV 外网访问](https://ai.ugreen.com/blogs/how-to/access-ugreen-nas-files-via-webdav) · [绿联 DDNS](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu 绿联配置表单中的公网 HTTPS WebDAV 地址示例](/images/tutorial/nas-https.webp)

### 进阶方案：通过 UGREENlink 和 Nginx 连接 {#ugreenlink-nginx}

通过 NAS 上的 Nginx 将 UGREENlink 域名的 `/dav/` 路径转发到本机 WebDAV 服务，可直接复用 UGREENlink 的 HTTPS 入口，无需公网 IP 或自建证书。[UGREENlink 官方教程](https://www.ugnas.com/tutorial-detail/id-187.html)

1. 在 **控制面板 → 文件服务 → WebDAV** 确认已启用 HTTPS（默认端口 `5006`）。
2. 以管理员身份通过 SSH 登录 NAS，新建或编辑 Nginx 配置文件：

```bash
sudo vi /etc/nginx/conf.d/webdav.conf
```

粘贴以下内容并保存：

<<< @/nas/ugreenlink-webdav.conf{nginx}

3. 校验配置并重载 Nginx：

```bash
sudo nginx -t && sudo systemctl reload nginx
```

4. 从外网访问 `https://ug.link/你的UGREENid`，复制跳转后的实际域名，再附上 `/dav/`，例如 `https://xxx.cn91.ug.link/dav/`。
5. 在 **Savu 管理中心 → 存储与云盘 → 绿联 UGOS Pro** 新建外网连接。填入该地址和 NAS 账号密码，选好目录后点 **测试连接**。确认 **当前目录可读写** 后点 **保存连接**，再从外网保存一张测试图片并通过 **远端文件** 打开。

::: tip 排查提示
如遇 `404` 或连接失败，请确认 WebDAV HTTPS 服务（`5006`）已启动且 Nginx 配置已重载；系统固件升级后如失效，重新检查 `/etc/nginx/conf.d/webdav.conf` 即可。
:::
