# 通用 WebDAV 连接

已有 HTTP 或 HTTPS WebDAV 服务的设备，可以通过 **通用 WebDAV / Nextcloud** 预设接入。威联通 QNAP 可按 QTS 或 QuTS hero 版本启用 WebDAV。TrueNAS 用户可填写当前版本或自行部署的 WebDAV 服务提供的地址。 [QNAP WebDAV 文档](https://www.qnap.com/en/how-to/faq/article/how-to-enable-webdav-on-qnap-nas) · [TrueNAS WebDAV 应用](https://apps.truenas.com/catalog/webdav/)

## 填写连接信息

1. 打开 **Savu 管理中心 → 存储与云盘 → 通用 WebDAV / Nextcloud**。
2. 将服务器给出的完整地址填入 **WebDAV 服务地址**，例如 `https://files.example.com/dav/`。保留协议、非默认端口及 `/dav/` 等服务前缀。
3. 输入服务端账号和密码。点 **浏览目录**，按服务地址的根目录选好目标后，点 **选定此目录为默认**。例如上面的地址配合 `/网页采集` 会保存到 `/dav/网页采集/`。
4. 点 **测试连接**，看到 **当前目录可读写** 后点击 **保存连接**。可取消 **保存后直接设为全局默认存储**，改用保存时的目标选择器手动挑选。

![Savu 通用 WebDAV 表单和目标目录字段](/images/tutorial/nas-webdav.webp)

![连接本地演示 WebDAV 后，选中「网页采集」目录并可点击「选定此目录为默认」](/images/tutorial/nas-directory-picker.webp)

## 看一次完整连接操作

录屏连接本地演示用 WebDAV 服务，展示填写地址、测试连接和选择默认目录。

<DocVideo file="webdav-setup" />

## 连接与写入排查 {#troubleshooting}

- **认证失败（401 / 403）**。核对账号密码、WebDAV 服务权限和目标文件夹权限。
- **目标路径不存在（404）**。核对服务地址的端口和前缀，先将默认目录填为 `/`，再用 **浏览目录** 选实际目录。
- **HTTPS 连接失败**。确认证书在浏览器内受信任，且地址主机名与证书匹配。
- **目录可读，无法写入**。点 **浏览目录** 切换到可写共享文件夹，再测试。测试会尝试写入一个小文件，写入成功后再尝试删除它。

![Savu 在所选默认目录显示测试连接成功及当前目录可读写](/images/tutorial/nas-connection-test.webp)
