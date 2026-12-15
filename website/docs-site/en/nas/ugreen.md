# UGreen UGOS Pro WebDAV

[Local network](#local-access) · [Remote access](#remote-access)

## Local network {#local-access}

### Turn on WebDAV in UGOS Pro

1. Open **Control Panel → File Services → WebDAV**, then enable WebDAV.
2. Check the protocol and port. The usual defaults are `5005` for HTTP and `5006` for HTTPS.
3. Give your NAS account read and write access to the shared folder you plan to use. [UGreen illustrated WebDAV guide](https://www.ugnas.com/tutorial-detail/id-223.html)

### Connect in Savu

1. Open **Savu Dashboard → Storage & Cloud → UGreen UGOS Pro**.
2. Enter the **WebDAV URL** and your NAS credentials. For HTTP on a trusted local network, the address can look like `http://192.168.1.20:5005/`. For HTTPS, use the hostname on your trusted certificate and the device's HTTPS port.
3. Click **Browse** and choose a writable shared folder such as `/Savu`. Click **Test Connection** and look for **Folder is readable & writable**, then click **Save Connection**.

![Savu UGreen WebDAV form with URL, credentials, default folder, and connection test](/images/tutorial/en/nas-ugreen.webp)

Save a small test image and check the folder in **Remote Files**.

## Remote access {#remote-access}

Complete local setup and check that your NAS account can read and write in the destination folder. You can use an address reachable [through a VPN](/en/nas/vpn), or a [public HTTPS and DDNS](/en/nas/public-https) address such as `https://nas.example.com:5006/`. Enter the WebDAV endpoint in Savu. [UGreen WebDAV access guide](https://ai.ugreen.com/blogs/how-to/access-ugreen-nas-files-via-webdav) · [UGreen DDNS guide](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu UGreen preset with a public HTTPS WebDAV address as an example](/images/tutorial/en/nas-https.webp)

### Advanced: UGREENlink and Nginx {#ugreenlink-nginx}

This setup uses Nginx on your NAS to forward `/dav/` on your UGREENlink domain to the local WebDAV service, reusing UGREENlink's built-in HTTPS entry without a public IP or custom SSL certificate. [UGREENlink guide](https://www.ugnas.com/tutorial-detail/id-187.html)

1. In **Control Panel → File Services → WebDAV**, make sure HTTPS (default port `5006`) is enabled.
2. Sign in to the NAS over SSH as an administrator and create or edit the Nginx config file:

```bash
sudo vi /etc/nginx/conf.d/webdav.conf
```

Paste the following configuration and save:

<<< @/nas/ugreenlink-webdav.conf{nginx}

3. Validate the Nginx configuration and reload it:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

4. Open `https://ug.link/<your-UGREEN-ID>` from outside your network. Copy the destination hostname and append `/dav/`, for example `https://xxx.cn91.ug.link/dav/`.
5. Create a separate connection in **Savu Dashboard → Storage & Cloud → UGreen UGOS Pro**. Enter that URL and your NAS credentials. Choose a folder, click **Test Connection**, and save after confirming it is writable. From the remote network, save a test image and open it in **Remote Files**.

::: tip Troubleshooting
If you receive `404` or a connection error, confirm WebDAV HTTPS (`5006`) is running and Nginx reloaded cleanly. Re-check `/etc/nginx/conf.d/webdav.conf` after firmware updates.
:::
