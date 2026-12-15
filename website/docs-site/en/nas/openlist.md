# OpenList / AList WebDAV bridge

Use the WebDAV endpoint from your existing OpenList or AList server to reach mounted cloud drives. Upload and folder creation depend on both account permissions and the capabilities of the mounted storage driver.

## Set WebDAV permissions

1. Confirm that the cloud drive is mounted. Sign in with the account you plan to use in Savu and check that it can reach the target folder.
2. Enable **WebDAV Read** for the account. For uploads, enable **WebDAV Manage** and the specific permissions required by your version, such as uploading and creating folders. The connection test may also attempt to delete a temporary file. [OpenList WebDAV permissions](https://doc.oplist.org/guide/advanced/webdav) · [AList WebDAV guide](https://alistgo.com/guide/webdav.html)
3. Get the full WebDAV endpoint, such as `https://files.example.com/dav/` or `http://192.168.1.70:5244/dav/` on your private network. Keep any proxy prefix.

## Connect in Savu

1. Open **Savu Dashboard → Storage & Cloud → WebDAV / Nextcloud**. Enter the WebDAV URL and your OpenList or AList login.
2. Click **Browse**, open the mounted drive, and choose a writable folder. The **Default Folder** should include the mount name, for example `/CloudDrive/Savu`.
3. Click **Test Connection**, confirm that the folder is writable if you intend to save files there, and click **Save Connection**.

![Savu WebDAV form with a sample OpenList or AList endpoint and folder](/images/tutorial/en/nas-alist.webp)

If you can list the folder but cannot save to it, check account permissions and try uploading a small file to the same folder in OpenList or AList.
