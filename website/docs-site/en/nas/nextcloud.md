# Nextcloud WebDAV with an app password

Use the **WebDAV / Nextcloud** preset to save web files to your Nextcloud account.

## Find your WebDAV URL and create an app password

1. In Nextcloud, open **Files → Files Settings** and copy your WebDAV URL. Keep any subpath used by your installation. [Nextcloud WebDAV guide](https://docs.nextcloud.com/server/latest/user_manual/en/files/access_webdav.html)
2. Open **Personal Settings → Security** from your account menu and create an app password for Savu under **Devices & sessions**. Use an app password when your account has two-factor authentication. [Nextcloud app passwords](https://docs.nextcloud.com/server/latest/user_manual/en/session_management.html#managing-devices)

## Connect in Savu

1. Open **Savu Dashboard → Storage & Cloud → WebDAV / Nextcloud**. Set **Display Name** to `Nextcloud`.
2. Paste the URL, such as `https://cloud.example.com/remote.php/dav/files/savu-demo/`. Enter your Nextcloud username and the app password you created.
3. Click **Browse** to select or create a folder. The **Default Folder** path is relative to your WebDAV URL, for example `/Savu`. Click **Test Connection**, then **Save Connection** on success.

![Savu form with a personal Nextcloud WebDAV URL and a default folder](/images/tutorial/en/nas-nextcloud.webp)

If authentication fails, check the username in your URL and the app password. To disconnect Savu's access at the account level, revoke its app password under **Devices & sessions** in Nextcloud.
