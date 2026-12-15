# 在 Chrome 安装 Savu

需要桌面版 Chrome（也适用于 Brave、Arc 等 Chromium 浏览器）。

## 方式一：Chrome 应用商店一键安装（推荐）

1. 打开 [Chrome 应用商店中的 Savu](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc)，点击 **添加至 Chrome**。
2. 在工具栏的扩展菜单找到 **Savu**，可点击图钉将它固定。打开任意普通网页，点击 Savu 图标即可打开侧边栏。
3. 通过官方商店安装后会自动获取后续版本更新，无需手动操作。

## 方式二：手动加载 GitHub 离线安装包（ZIP）

无法访问商店或希望体验手动离线部署时，可下载发布包。确认解压出来的文件夹里直接包含 `manifest.json`。

1. 直接下载 [官网高速离线包 savu-latest.zip](https://savu.top/downloads/savu-latest.zip)（无需访问 GitHub），或从 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 的 **Assets** 下载 `savu-v*.zip`，解压到以后方便找到的位置，例如 `~/Extensions/savu`。
2. 在 Chrome 地址栏输入 `chrome://extensions`。打开右上角的 **开发者模式**，点击 **加载未打包的扩展程序**。部分版本显示为 **加载已解压的扩展程序**。
3. 选中包含 `manifest.json` 的文件夹。看到 Savu 卡片并处于启用状态，表示扩展已加载。
4. 在工具栏的扩展菜单找到 **Savu**，可点击图钉将它固定。打开一个普通网页，点击 Savu 图标打开侧边栏。

![Chrome 扩展管理页的开发者模式和加载未打包的扩展程序按钮](/images/tutorial/install-chrome.webp)

如果浏览器提示找不到清单，打开解压目录检查 `manifest.json` 是否在更深一层。安装前已经打开的网页可以刷新一次，再试 [第一次保存到电脑](/guide/first-save)。
