# OpenList / AList（WebDAV 桥接）

已有 OpenList 或 AList 服务时，可以用它提供的 WebDAV 访问已挂载目录。能否上传或创建目录由桥接服务的用户权限和实际存储驱动共同决定。

## 在 OpenList / AList 中授权

1. 在 OpenList / AList 后台确认目标网盘已经挂载。先用准备连接 Savu 的用户打开挂载目录，确认该用户能访问目标路径。
2. 为该用户启用 **WebDAV 读取**。需要保存文件时，再授予 **WebDAV 管理** 及当前版本要求的上传、建目录等操作权限。测试连接可能尝试删除临时测试文件。 [OpenList WebDAV 权限说明](https://doc.oplist.org/guide/advanced/webdav) · [AList WebDAV 文档](https://alistgo.com/guide/webdav.html)
3. 确定设备能访问的 WebDAV 完整地址。公网 HTTPS 地址可形如 `https://files.example.com/dav/`，局域网地址可形如 `http://192.168.1.70:5244/dav/`。有代理前缀时保留实际路径。

## 在 Savu 中连接

1. 打开 **Savu 管理中心 → 存储与云盘 → 通用 WebDAV / Nextcloud**，填入 WebDAV 地址和桥接服务的账号密码。
2. 点击 **浏览目录**，进入对应网盘挂载目录，选择可写的目标子目录。在 **默认保存目录** 中保留挂载名及目录路径，例如 `/示例挂载/网页采集`。
3. 点击 **测试连接**。需要保存文件时，确认所选目录显示 **当前目录可读写**，再保存连接。

![Savu 通用 WebDAV 配置表单填写带 dav 路径的桥接服务地址](/images/tutorial/nas-alist.webp)

目录可读、写入失败时，分别检查用户权限、挂载的驱动能力以及该网盘目录能否在 OpenList / AList 网页端上传。
