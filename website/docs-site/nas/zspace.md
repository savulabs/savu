# 极空间 ZSpace（WebDAV）

使用 **极空间 ZSpace** 预设时，按设备设置页显示的 WebDAV 端口和可访问目录填写。

## 局域网连接 {#local-access}

### 在极空间启用 WebDAV

1. 在极空间管理端进入 **系统设置 → 文件及共享服务 → WebDAV**，启用服务。
2. 记下设备显示的协议和端口。启用 HTTPS 时，准备与证书匹配的主机名。常见预设端口为 `5005` 和 `5006`。
3. 确认连接用的极空间账号对目标目录有读写权限。 [极空间系统设置图文说明](https://www.zspace.cn/help/?articleId=100070)

### 在 Savu 中连接

1. 打开 **Savu 管理中心 → 存储与云盘**，点击 **极空间 ZSpace**。
2. 在 **WebDAV 服务地址** 中填入设备提供的地址并输入极空间账号和密码。设备启用 HTTP `5005` 时，地址形式如 `http://192.168.1.50:5005/`。
3. 点 **浏览目录** 选择可写目录，点 **测试连接** 检查写权限，然后点击 **保存连接**。

![Savu 的极空间 ZSpace 配置表单，端口需要按设备设置填写](/images/tutorial/nas-zspace.webp)

## 外网连接 {#remote-access}

使用 [VPN](/nas/vpn) 内的 WebDAV 地址，或根据 [公网 HTTPS](/nas/public-https) 配置填写实际域名和设备启用的 WebDAV 端口。已设好 DDNS 时，确认域名解析到从外网可达的地址。 [极空间 DDNS 指南](https://www.zspace.cn/help/?articleId=100261)

在 **极空间 ZSpace** 卡片新建连接，填入外网地址及极空间账号，选定可写文件夹后，从外网执行 **测试连接** 并保存。
