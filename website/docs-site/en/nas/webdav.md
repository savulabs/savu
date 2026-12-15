# Generic WebDAV connection

Use **WebDAV / Nextcloud** with an existing HTTP or HTTPS WebDAV endpoint. QNAP provides setup instructions for applicable QTS and QuTS hero releases. On TrueNAS, use the endpoint provided by the WebDAV service available on your version or the one you have deployed. [QNAP WebDAV guide](https://www.qnap.com/en/how-to/faq/article/how-to-enable-webdav-on-qnap-nas) · [TrueNAS WebDAV app](https://apps.truenas.com/catalog/webdav/)

## Enter your connection details

1. Open **Savu Dashboard → Storage & Cloud → WebDAV / Nextcloud**.
2. Enter the full **WebDAV URL**, for example `https://files.example.com/dav/`. Keep the protocol, any custom port, and a service prefix such as `/dav/`.
3. Enter the username and password, then click **Browse**. Pick a folder under the WebDAV endpoint and click **Use This Folder**. In the example above, **Default Folder** `/Savu` points to `/dav/Savu/`.
4. Click **Test Connection**. If the result says **Folder is readable & writable**, click **Save Connection**. To choose this connection only when needed, clear **Set as global default storage after saving**.

![Generic WebDAV form with URL and default folder fields in Savu](/images/tutorial/en/nas-webdav.webp)

![Savu's folder picker with a directory selected on the local demonstration service](/images/tutorial/en/nas-directory-picker.webp)

## Watch the connection process

The recording connects to a local demonstration WebDAV service and shows how to enter the URL, test the connection, and pick a default folder.

_The recording uses the Simplified Chinese interface._

<DocVideo file="webdav-setup" />

## Troubleshoot the connection {#troubleshooting}

- **Authentication error (401 / 403).** Check the login, WebDAV service permissions, and folder permissions.
- **Path missing (404).** Check the port and WebDAV path. Set the default folder to `/` and use **Browse** to pick a folder provided by the service.
- **HTTPS fails.** Check that the browser trusts the certificate and that it matches the hostname in the address.
- **Read access only.** Use **Browse** to select a writable shared folder and test again. The test tries to write a small file and remove it afterward.

![Savu showing a successful WebDAV connection test with write access](/images/tutorial/en/nas-connection-test.webp)
