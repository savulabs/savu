# 群晖 DSM（WebDAV Server）

先在 DSM 安装 **WebDAV Server**，再用 **群晖 DSM** 预设连接。目标用户需要同时获准使用套件和访问所选共享文件夹。

## 局域网连接 {#local-access}

### 在 DSM 启用并授权

1. 打开 **套件中心**，安装并启动 **WebDAV Server**。
2. 在套件里启用 HTTP 或 HTTPS，记下端口。默认值为 HTTP `5005`、HTTPS `5006`。
3. 在 **控制面板 → 应用程序权限** 中核对用户能否使用 WebDAV Server，再在 **共享文件夹** 的权限中检查目标文件夹读写权限。 [群晖 WebDAV Server 图文教程](https://kb.synology.com/en-us/DSM/tutorial/How_to_access_files_on_Synology_NAS_with_WebDAV)

### 在 Savu 中连接

1. 打开 **Savu 管理中心 → 存储与云盘**，点击 **群晖 DSM**。
2. 输入 WebDAV 地址、DSM 账号和密码。可信局域网可使用 `http://192.168.1.40:5005/` 这类地址。使用 HTTPS 时，填与设备证书匹配的域名和实际端口。 [DSM 证书管理](https://kb.synology.com/en-us/DSM/help/DSM/AdminCenter/connection_certificate?version=7)
3. 点 **浏览目录**，选择 DSM 中对该账号开放的共享文件夹。确认 **测试连接** 显示 **当前目录可读写**，再点 **保存连接**。

![Savu 的群晖 DSM 配置表单和 WebDAV 服务地址填写示例](/images/tutorial/nas-synology.webp)

## 外网连接 {#remote-access}

使用 [VPN](/nas/vpn) 内能访问的 WebDAV 地址，或使用 [公网 HTTPS](/nas/public-https) 提供的 WebDAV Server 地址，例如 `https://dsm.example.com:5006/`。QuickConnect 的官方清单未将第三方 WebDAV 文件访问列入支持范围。 [QuickConnect 支持范围](https://kb.synology.cn/zh-cn/DSM/tutorial/Which_services_support_QuickConnect)

在 **群晖 DSM** 卡片新建连接，填入外网地址及 DSM 账号，选好共享文件夹后，从外网执行 **测试连接** 并保存。
