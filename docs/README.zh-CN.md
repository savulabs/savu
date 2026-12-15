<p align="center">
  <img src="../public/icon/logo.svg" width="92" height="92" alt="Savu Logo" />
</p>

<h1 align="center">Savu</h1>

<p align="center">
  <strong>Save + Use —— 网页素材采集与取用：将图片、无损视频、音频、截图与单文件 HTML 一键直存私有 NAS、云盘或本地电脑，并在任意网页上传框直接回选。</strong>
</p>

<p align="center">
  <a href="../README.md">English</a> · <strong>简体中文</strong> · <a href="./README.zh-TW.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a>
</p>

<p align="center">
  <a href="https://savu.top/">官方网站</a> ·
  <a href="https://savu.top/#video">产品宣传片</a> ·
  <a href="https://savu.top/docs/">使用文档</a> ·
  <a href="https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc">Chrome 应用商店</a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh">Edge 商店</a> ·
  <a href="https://savu.top/downloads/savu-latest.zip">官网高速离线包</a>
</p>

<p align="center">
  <a href="https://github.com/savulabs/savu/releases/latest"><img src="https://img.shields.io/github/v/release/savulabs/savu?color=176249&label=Release" alt="Release" /></a>
  <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-176249" alt="Chrome 与 Edge" />
  <img src="https://img.shields.io/badge/Privacy-纯本地运行%20%7C%20零云端中转-176249" alt="纯本地零中转" />
  <img src="https://img.shields.io/badge/Languages-多语言支持-176249" alt="多语言支持" />
</p>

<p align="center">
  <img src="./readme-cover.webp" width="900" alt="Savu · 网页素材采集与取用" />
</p>

---

## 简介

大多数下载插件只能把文件丢进浏览器默认「下载」目录。**Savu** 打通了浏览器与个人存储空间，让 Chrome / Edge 成为你纯本地运行、**零云端中转**的网页素材采集、归档与跨网复用工作台。

- **全格式网页采集**：支持高清原图、无损 DASH / M3U8 视频与 `.srt` 字幕、网页音频 / MP3、三模式网页截图以及离线单文件 HTML 快照。
- **跨网页免下载选用**：无需先把 NAS 或云盘里的素材下载到桌面，在 ChatGPT、Figma、公众号后台或任意表单上传框中即可直接选用上传。
- **多存储直连管理**：同时绑定私有 NAS（WebDAV）、OneDrive、Dropbox、Google Drive 与本地电脑，账号凭据仅保存在本地浏览器。
- **隐私优先与多语言**：100% 客户端直连、零遥测上报，原生内置 6 种界面语言。

---

## 核心能力

### 1. 网页素材、截图与页面一键采集

无论是日常刷到的高清图库、B 站 / 抖音（TikTok）/ 小红书（RedNote）音视频，还是整页长截图与离线 HTML 文章，都能按需自动转换格式（如 WebP/AVIF → PNG/JPG，动图 GIF 始终保留）并精准归档至目标目录。

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/capture-hover.webp" alt="悬停快存与侧边栏采集" />
      <br />
      <sub><b>网页悬停快存与批量采集</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/capture-drag.webp" alt="拖拽归档门户与自定义目录" />
      <br />
      <sub><b>拖拽归档门户与自定义目录</b></sub>
    </td>
  </tr>
</table>

---

### 2. 跨网页直接选用 NAS 与云盘文件

彻底告别“先从网盘/NAS 下载到本地 → 再上传到网页 → 最后清理桌面垃圾”的繁琐流程。在任意网页上传框即可浏览远端目录一键注入，也可直接从侧边栏将文件拖拽进网页上传。

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/capture-upload.webp" width="840" alt="在网页上传框中直接选用 NAS 与云盘文件" />
</p>

---

### 3. 绑定私有 NAS 与主流云盘

在独立大屏管理中心统一管理本地目录、多台私有 NAS 与主流云盘账号，一键切换全局默认存储，支持可视化目录树浏览与一键直达各存储网页主页。

| 存储类型 | 支持的平台与服务 | 连接方式 |
| --- | --- | --- |
| **本地电脑** | 浏览器下载子目录（支持大批量自动打包 ZIP） | 开箱即用，零配置 |
| **私有 NAS** | **绿联 UGOS Pro**、**飞牛 fnOS**、**群晖 DSM**、**极空间 ZSpace**、**Nextcloud**、**OpenList / AList** 等通用 WebDAV | 浏览器直连 HTTP / HTTPS WebDAV（免系统挂载 SMB） |
| **云端网盘** | **Microsoft OneDrive**、**Dropbox**、**Google Drive** *（最小权限 `drive.file`）* | 官方 OAuth 2.0 零后端授权 + 大文件分片流式上传 |

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/storage-overview.webp" width="840" alt="Savu 存储与云盘管理中心" />
</p>

---

## 快速安装

- **Chrome 应用商店（推荐）**：前往 [Chrome 应用商店一键安装](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc)
- **Microsoft Edge 商店（推荐）**：前往 [Microsoft Edge 商店一键安装](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)

### 手动加载离线 ZIP 安装包

1. 前往 [GitHub Releases](https://github.com/savulabs/savu/releases/latest) 下载最新的 **`savu-v*.zip`** 安装包。
2. 解压到本地固定文件夹。
3. 打开 `chrome://extensions`（或 `edge://extensions`），开启右上角 **开发者模式**，点击 **加载已解压的扩展程序** 并选中解压目录即可。

---

## 使用文档

更详细的功能图解、NAS 公网/局域网 WebDAV 配置教程、云盘授权指南与全量设置说明，请前往官方文档站查看：

- [快速开始与安装更新](https://savu.top/docs/)
- [采集方式与侧边栏双向拖拽](https://savu.top/docs/guide/capture)
- [跨网页选件回传与上传拦截](https://savu.top/docs/guide/upload-reuse)
- [私有 NAS（WebDAV）图文配置教程](https://savu.top/docs/nas/)
- [云端网盘（OneDrive / Dropbox / Google Drive）指南](https://savu.top/docs/cloud/)
- [管理中心与全部配置详解](https://savu.top/docs/guide/settings)
- [常见问题 FAQ](https://savu.top/docs/guide/faq)
