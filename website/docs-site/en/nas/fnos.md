# fnOS WebDAV

[Local network](#local-access) · [Remote access with FN Connect](#remote-access)

## Local network {#local-access}

### Turn on WebDAV in fnOS

1. Open **System Settings (系统设置) → File Sharing Protocols (文件共享协议) → WebDAV**, then enable **WebDAV Service**.
2. Click **Set Visible Folders (设置可见文件夹范围)** and choose the shares you want Savu to reach. Give your NAS account write access to the destination folder.
3. Check the port on the WebDAV settings page. The usual defaults are `5005` for HTTP and `5006` for HTTPS. [fnOS file sharing help](https://help.fnnas.com/articles/v1/file-service)

### Connect in Savu

1. Open **Savu Dashboard → Storage & Cloud → fnOS**.
2. Enter the **WebDAV URL** and your fnOS credentials. An HTTP address on a trusted local network can look like `http://192.168.1.30:5005/`. For HTTPS, use the hostname on your trusted certificate and the port shown in fnOS.
3. Click **Browse** and choose a shared folder. Click **Test Connection**, confirm that the folder is writable, and click **Save Connection**.

![Savu fnOS form with an example local address](/images/tutorial/en/nas-fnos.webp)

## Remote access with FN Connect {#remote-access}

When fnOS shows a dedicated FN Connect WebDAV URL and setting, you can use it outside your local network. First, enable WebDAV and set the visible folders as described above.

1. Open **System Settings (系统设置) → Remote Access (远程访问) → FN Connect**. Enable FN Connect, then click **Advanced Settings (高级设置)**.

   ![The FN Connect switch and Advanced Settings button in fnOS](/images/fnos-1-remote.jpg)

2. Enable **Allow Remote WebDAV Access via FN Connect (允许通过 FN Connect 远程访问 WebDAV 服务)**.

   ![The fnOS setting that allows remote WebDAV access through FN Connect](/images/fnos-2-webdav-toggle.jpg)

3. Return to **File Sharing Protocols (文件共享协议) → WebDAV**. At the bottom, copy the WebDAV address under **Other Connection Methods (其他连接方式) → FN Connect**.

   ![Where to copy the dedicated FN Connect WebDAV URL in fnOS](/images/fnos-3-webdav-url.png)

4. Create a separate connection in **Savu Dashboard → Storage & Cloud → fnOS**. Paste the full address into **WebDAV URL** and enter your fnOS credentials.
5. Click **Browse** and choose a writable folder. Click **Test Connection** and **Save Connection**. From outside your network, save a test image and open it in **Remote Files**.

If the setting or dedicated URL is unavailable, use a [VPN](/en/nas/vpn) or [public HTTPS](/en/nas/public-https) address. [fnOS remote access guide](https://help.fnnas.com/articles/v1/access/how-access)
