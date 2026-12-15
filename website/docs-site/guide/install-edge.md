# 在 Edge 安装 Savu

## 方式一：Microsoft Edge 商店一键安装（推荐）

1. 打开 [Microsoft Edge 附加组件商店中的 Savu](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)，点击 **获取**。
2. 在工具栏扩展菜单中找到 **Savu**，可点击眼睛图标将其固定在工具栏上。
3. 通过官方商店安装后会自动获取后续版本更新。

## 方式二：手动加载 GitHub 离线安装包（ZIP）

1. 直接下载 [官网高速离线包 savu-latest.zip](https://savu.top/downloads/savu-latest.zip)（无需访问 GitHub），或从 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 的 **Assets** 下载 `savu-v*.zip`，解压到一个固定位置。
2. 在 Edge 地址栏输入 `edge://extensions`，打开 **开发人员模式**，点击 **加载解压缩**。
3. 选择直接包含 `manifest.json` 的文件夹。检查 **已安装的扩展** 中是否出现 Savu，并确认为启用状态。
4. 打开一个普通网页，从工具栏的扩展菜单点击 **Savu** 打开侧边栏。需要常用入口时，可以把 Savu 显示在工具栏上。

![Microsoft Edge 扩展管理页中的开发人员模式开关](https://learn.microsoft.com/zh-cn/microsoft-edge/extensions/getting-started/extension-sideloading-images/developermode-toggle.png)

截图来自微软官方安装指南。 [Edge 安装指南](https://learn.microsoft.com/zh-cn/microsoft-edge/extensions/getting-started/extension-sideloading)

安装完成后，打开 [第一次保存到电脑](/guide/first-save) 验证扩展能否读取当前网页。
