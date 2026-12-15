# 按域名或年月自动建子目录

在 **管理中心 → 采集与偏好设置 → 自动按规则建子目录** 里选择归档方式。设置可用于本地电脑、NAS 和支持的网盘。

![采集与偏好设置中的自动按规则建子目录下拉框](/images/tutorial/settings-auto-folders.webp)

假设目标目录是 `Savu`，从 `example.com` 保存 `poster.png`，保存时间为 2026 年 12 月。

- **不自动建**（默认）保存为 `Savu/poster.png`。
- **按来源域名** 保存为 `Savu/example.com/poster.png`。
- **按年月 (YYYY-MM)** 保存为 `Savu/2026-12/poster.png`。
- **按年月 + 域名** 保存为 `Savu/2026-12/example.com/poster.png`。

选好后保存一个文件，在 [记录](/guide/records) 查看实际路径。文件 [直接拖进远端目录](/guide/remote-drag) 时会按投放位置保存。
