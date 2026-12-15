# 更新 Savu 并保留配置

通过 [Chrome 应用商店](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) 或 [Microsoft Edge 商店](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh) 安装的用户会由浏览器**自动静默更新**，无需手动操作。

## 更新 GitHub 手动安装包（ZIP）

GitHub Releases 发布的完整安装包使用固定扩展 ID。用原目录和原浏览器配置文件重新加载，可以继续使用已有的存储配置、常用目录和记录。

1. 直接下载新版 [官网离线包 savu-latest.zip](https://savu.top/downloads/savu-latest.zip) 或在 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 下载 `savu-v*.zip`，解压到一个临时文件夹。
2. 找到此前加载 Savu 的安装文件夹，用新版文件覆盖旧版文件，确保更新后的 `manifest.json` 仍在该目录的顶层。
3. 打开 `chrome://extensions` 或 `edge://extensions`，在原来的 Savu 卡片上点击 **重新加载**。
4. 检查卡片显示的新版本号。刷新原先打开的网页，打开 Savu 的 **管理中心** 或 **记录** 确认已有数据仍可访问。

![Chrome 扩展管理页上 Savu 卡片的重新加载入口](/images/tutorial/update-chrome.webp)

::: warning 保留原来的扩展
从浏览器移除扩展会清理该扩展的本地数据。先确认正在更新原来的扩展卡片，再继续操作。
:::
