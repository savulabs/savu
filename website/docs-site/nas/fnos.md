# 飞牛 fnOS WebDAV 配置

[局域网连接](#local-access) · [通过 FN Connect 远程连接](#remote-access)

## 局域网连接 {#local-access}

### 在飞牛开启 WebDAV

1. 在 fnOS 打开 **系统设置 → 文件共享协议 → WebDAV**，启用 **WebDAV 服务**。
2. 点 **设置可见文件夹范围**，选择需要通过 WebDAV 访问的共享文件夹，并确认账号具备写入权限。
3. 记下设置页显示的 HTTP 或 HTTPS 端口。常见默认值为 `5005` 或 `5006`。 [飞牛文件共享协议帮助](https://help.fnnas.com/articles/v1/file-service)

### 在 Savu 中连接

1. 打开 **Savu 管理中心 → 存储与云盘**，点击 **飞牛 fnOS**。
2. 填入 WebDAV 服务地址和飞牛账号密码。可信局域网 HTTP 示例为 `http://192.168.1.30:5005/`。启用 HTTPS 时，使用浏览器信任的证书对应的主机名和实际端口。
3. 点 **浏览目录** 选好共享文件夹，再点 **测试连接**。确认 **当前目录可读写** 后，点击 **保存连接**。

![Savu 的飞牛 fnOS 配置表单和局域网地址示例](/images/tutorial/nas-fnos.webp)

## 通过 FN Connect 远程连接 {#remote-access}

设备显示 FN Connect 的 WebDAV 开关和专用地址时，可用它从外网连接。先开启上面的 WebDAV 服务，并设置好可见文件夹范围。

1. 在 fnOS 打开 **系统设置 → 远程访问 → FN Connect**。开启 FN Connect 后，点击 **高级设置**。

   ![飞牛远程访问页面中的 FN Connect 开关和高级设置入口](/images/fnos-1-remote.jpg)

2. 开启 **允许通过 FN Connect 远程访问 WebDAV 服务**。

   ![FN Connect 高级设置中用于启用远程 WebDAV 的开关](/images/fnos-2-webdav-toggle.jpg)

3. 回到 **系统设置 → 文件共享协议 → WebDAV**。在页面底部 **其他连接方式 → FN Connect** 复制 WebDAV 地址。

   ![飞牛 WebDAV 页面底部的 FN Connect 专用地址复制入口](/images/fnos-3-webdav-url.png)

4. 在 **Savu 管理中心 → 存储与云盘 → 飞牛 fnOS** 新建连接。将复制的完整地址粘贴到 **WebDAV 服务地址**，输入飞牛 NAS 账号和密码。
5. 点 **浏览目录** 选择可写文件夹，确认 **测试连接** 成功后点 **保存连接**。从外网保存一张测试图片，再通过 **远端文件** 打开。

如果设备没有显示该开关或专用地址，可用 [VPN](/nas/vpn) 或 [公网 HTTPS](/nas/public-https)。 [飞牛官方远程访问说明](https://help.fnnas.com/articles/v1/access/how-access)
