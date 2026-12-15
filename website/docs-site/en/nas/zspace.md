# ZSpace WebDAV

Use the **ZSpace** preset with the WebDAV port shown in your device settings.

## Local network {#local-access}

### Turn on WebDAV in ZSpace

1. In your ZSpace console open **System Settings → File & Sharing Services → WebDAV**, then enable the service.
2. Check which protocol and port the service uses. The preset suggests `5005` for HTTP and `5006` for HTTPS. For HTTPS, use the hostname on your trusted certificate.
3. Give the account read and write access to the folder you want to use. [ZSpace system settings guide](https://www.zspace.cn/help/?articleId=100070)

### Connect in Savu

1. Open **Savu Dashboard → Storage & Cloud → ZSpace**.
2. Enter the **WebDAV URL** and your ZSpace credentials. If HTTP `5005` is enabled on the device, the address can look like `http://192.168.1.50:5005/`.
3. Click **Browse**, choose a writable folder, and click **Test Connection**. If the folder is readable and writable, click **Save Connection**.

![The ZSpace WebDAV form in Savu with an example address](/images/tutorial/en/nas-zspace.webp)

## Remote access {#remote-access}

Use a [VPN](/en/nas/vpn) address or a [public HTTPS](/en/nas/public-https) hostname and port that reach the ZSpace WebDAV service. If you use DDNS, make sure the hostname resolves to an address reachable from the remote network. [ZSpace DDNS guide](https://www.zspace.cn/help/?articleId=100261)

Create a connection under **ZSpace** with the remote WebDAV URL and account credentials. Pick a writable folder, then test and save the connection from the remote network.
