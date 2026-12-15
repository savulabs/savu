# Connect to NAS WebDAV through public HTTPS

Use this guide when your WebDAV service already has a public HTTPS endpoint. Make sure the certificate matches the hostname in the address and is trusted by your browser. Use a NAS account that has access to the target folder.

## Prepare the public URL

1. Enable the NAS's WebDAV service and check that your account can read and write in the target folder on the local network. [NAS setup guides](/en/nas/)
2. Use your NAS's HTTPS WebDAV port or an existing HTTPS reverse proxy. Include the public domain, port, and path from your setup, such as `https://nas.example.com:5006/` or `https://nas.example.com/dav/`.
3. If you use a reverse proxy, verify it can forward WebDAV requests to list, read, and write files. Check request size and timeout settings for the files you plan to save.

If your public IP changes, configure DDNS on the NAS or router to keep the hostname up to date. Use that hostname in Savu and confirm the HTTPS port is reachable from another network. [UGREEN DDNS setup](https://www.ugnas.com/tutorial-detail/id-186.html) · [ZSpace DDNS setup](https://www.zspace.cn/help/?articleId=100261)

## Connect in Savu

1. In **Savu Dashboard → Storage & Cloud**, select the NAS preset. Enter your public WebDAV URL and NAS credentials.
2. Use **Browse** to choose a default folder. Click **Test Connection**, confirm **Folder is readable & writable**, then click **Save Connection**.
3. From a different network, check that you can list the folder, save a small image, and reopen it in **Remote Files**.

![Savu WebDAV configuration showing an example public HTTPS address](/images/tutorial/en/nas-https.webp)

If you can open the NAS portal but cannot list folders, check the service URL. For a certificate error, check the hostname, certificate expiration, and trust chain. [WebDAV troubleshooting](/en/nas/webdav#troubleshooting)
