# Nextcloud（WebDAV 与应用密码）

使用 **通用 WebDAV / Nextcloud** 预设，可以把网页素材写入 Nextcloud 个人文件区。

## 准备个人 WebDAV 地址和密码

1. 登录 Nextcloud，打开 **文件 → 文件设置**，复制页面显示的 WebDAV 地址。自建实例有安装子路径时，一并保留。 [Nextcloud WebDAV 帮助](https://docs.nextcloud.com/server/latest/user_manual/zh_CN/files/access_webdav.html)
2. 打开账号头像菜单下的 **个人设置 → 安全**，在 **设备和会话** 区域创建一个用于 Savu 的应用密码。启用了双重验证时，使用应用密码授权。 [Nextcloud 应用密码](https://docs.nextcloud.com/server/latest/user_manual/en/session_management.html#managing-devices)

## 在 Savu 中连接

1. 打开 **Savu 管理中心 → 存储与云盘 → 通用 WebDAV / Nextcloud**，将 **连接名称** 改为便于识别的 `Nextcloud`。
2. 填写复制的地址，例如 `https://cloud.example.com/remote.php/dav/files/savu-demo/`。**账号** 填 Nextcloud 用户名，**密码 / 应用密码** 填刚创建的应用密码。
3. 点 **浏览目录** 选择或创建 `网页采集` 文件夹。选定的 **默认保存目录** 相对于个人 WebDAV 地址，例如 `/网页采集`。点击 **测试连接** 确认可写，然后 **保存连接**。

![Savu 通用 WebDAV 表单填写 Nextcloud 个人地址和默认目录的示例](/images/tutorial/nas-nextcloud.webp)

如果账号验证失败，核对 WebDAV 地址中的用户路径及应用密码。要停用专用于 Savu 的密码，可以在 Nextcloud 的 **安全 → 设备和会话** 撤销它。
