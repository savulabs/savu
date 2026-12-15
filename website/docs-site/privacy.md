# 隐私政策

**最后更新日期**：2026 年 12 月 10 日  
**适用产品**：Savu 浏览器扩展（Chrome / Edge）及官方网站与文档站（`https://savu.top`）

Savu 是一款**纯本地运行、零云端中转（Local-First）**的浏览器生产力扩展，用于将用户主动选择的网页素材直接保存到用户自有的存储空间（本地电脑、私有 WebDAV NAS、Microsoft OneDrive、Dropbox 或 Google Drive），并在网页上传框中直接复用这些已保存文件。Savu **不包含**任何 AI 图像或内容生成功能，**不托管也不分发**用户媒体，且**没有任何自建后端服务器**。

---

## 1. 我们访问与存储的数据范围

Savu **没有自建后端业务服务器**，从不向开发者服务器或第三方统计/广告平台上报你的数据。所有数据访问仅在你主动操作时于本机浏览器内完成：

### A. 通过 Google Drive API 访问的 Google 用户数据

当你选择绑定 Google Drive 时，Savu 仅申请最小且非敏感的权限范围 `https://www.googleapis.com/auth/drive.file`：

- **文件与文件夹内容/元数据**：仅用于在你主动保存时创建目录和上传文件、列出由 Savu 创建或打开的目录与文件，以及在你主动点击「从 Savu 选用」或拖拽上传时读取对应文件。Savu **无法**查看、读取或修改你 Google Drive 中的其他私人文件。
- **基础账号显示信息（`drive/v3/about`）**：仅读取你的 Google 账号显示名称与邮箱地址，用于在本地 Savu 管理中心标注当前已连接的 Google Drive 卡片。

### B. 其他存储连接与本地偏好设置

仅保存在你本机浏览器隔离的本地扩展存储（`chrome.storage.local`）中：

- **存储连接配置**：你主动填写的 NAS WebDAV 地址与凭据，以及 OneDrive、Dropbox、Google Drive 的 OAuth 令牌和账号显示信息；
- **偏好与网站规则**：界面语言、默认存储目标、常用项目目录、自动子目录规则、上传拦截白名单与网站黑名单；
- **本地保存记录**：近期保存的文件名、来源页面 URL、目标路径与传输状态，便于在侧边栏「记录」中查询、定位或重试。

### C. 我们绝不收集的数据

Savu 绝不收集、记录、出售或上传：

- 你的浏览历史或被动上网轨迹；
- 任何发送到 Savu 服务器的图片、视频、音频、截图或 HTML 快照；
- 任何埋点统计、遥测日志或广告标识符。

---

## 2. 数据用途说明

Savu 仅将本地存储数据及 Google Drive API 数据严格用于执行你主动发起的扩展核心功能：

- 将你选中的素材、截图与网页快照直接写入你指定的存储目标；
- 浏览、新建目录并从你绑定的存储中选取文件回传到网页上传框；
- 在本地界面中标识当前已授权连接的存储账号。

Savu **绝不**将任何用户数据或 Google 用户数据用于定向广告、用户画像、信用评估、第三方数据交易，或用于训练/改进任何人工智能与机器学习模型。

---

## 3. 数据共享、披露与传输方式

Savu **不会**向任何第三方、广告商或 Savu 服务器共享、出售、出租或传输你的个人数据或 Google 用户数据。

所有网络请求仅在你主动操作时，由你的浏览器通过 **HTTPS/TLS 加密直连**你所选择的存储服务：

- **私有 NAS（WebDAV）**：直连你配置的 NAS 地址；
- **Microsoft OneDrive**：通过微软官方 Graph API 与 OAuth 2.0（PKCE）直连；
- **Dropbox**：通过 Dropbox 官方 API 与 OAuth 2.0（PKCE）直连；
- **Google Drive**：通过 Google 官方 Drive API（`https://www.googleapis.com/drive/v3` 与 `https://www.googleapis.com/upload/drive/v3`）及 OAuth 2.0 直连。

---

## 4. 数据存储、安全保护、保留期限与删除方式

- **存储与安全**：所有凭据、OAuth 令牌、偏好和记录仅保存在浏览器沙盒内的 `chrome.storage.local`；所有云盘通信均采用 HTTPS/TLS 加密与官方 OAuth 2.0 授权机制。
- **保留期限**：本地数据仅在对应存储连接保留或扩展安装期间保存在你的设备上；Savu 无后端数据库，不会在远端保留任何副本。
- **删除数据与撤销授权**：
  - **在 Savu 内删除**：在 **Savu 管理中心 → 存储与云盘** 点击任意存储卡片的「移除」，立即清除其本地 OAuth 令牌与配置；在「记录」中点击「清空」可删除本地历史记录；卸载 Savu 会彻底清除全部本地存储数据。
  - **在 Google 账号撤销**：你可随时前往 [Google 账号第三方应用连接（`https://myaccount.google.com/permissions`）](https://myaccount.google.com/permissions) 撤销 Savu 的 Google Drive 访问权限。

---

## 5. Google API 用户数据政策声明（Limited Use）

Savu 对从 Google API 获取信息的使用以及向任何其他应用的传输，完全遵守 [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy)，包括其中的 **Limited Use（限制使用）** 要求。

此外：

- Savu 仅申请 `https://www.googleapis.com/auth/drive.file`，绝不申请你 Google Drive 的全盘读写权限；
- Savu **不提供**任何 AI 图像/视频生成功能，严格禁止将 Google API 用于未经当事人同意的私密图像（NCII）或违法用途；
- Savu **不会**将 Google 用户数据传输至外部服务器，也不会将其用于开发、改进或训练通用 AI/ML 模型。

---

## 6. 浏览器权限说明

- **`storage`**：在本机持久化存储配置、偏好设置与本地保存记录；
- **`downloads`**：保存文件到本地电脑下载目录及打开系统文件夹；
- **`sidePanel` / `contextMenus` / `activeTab` / `tabs` / `scripting`**：提供侧边栏工作台、右键菜单、悬停/拖拽采集、网页截图与跨网页文件复用；
- **`webRequest` / `declarativeNetRequestWithHostAccess` / `<all_urls>`**：检测当前标签页的音视频流，并仅为扩展主动发起的下载补全合法 Referer；
- **`offscreen`**：在离屏文档中完成浏览器本地无损视频混流、图片格式转换、长截图拼接与 OPFS 流式写盘；
- **`clipboardWrite`**：仅在你主动点击复制时，将截图或链接写入剪贴板；
- **`identity`**：完成 OneDrive、Dropbox 与 Google Drive 的官方 OAuth 2.0 登录流程。

---

## 7. 政策更新与联系方式

随着功能迭代或合规要求更新，我们可能会修订本隐私政策，最新版本始终发布于本页面并更新生效日期。

如果你对本隐私政策、数据安全或删除数据有任何疑问，请联系开发者：

- **电子邮箱**：`theoworks2@gmail.com`
- **GitHub Issues**：[https://github.com/savulabs/savu/issues](https://github.com/savulabs/savu/issues)
- **官方网站**：[https://savu.top/](https://savu.top/)
