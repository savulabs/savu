# Connect Google Drive

::: info Least-privilege access (`drive.file`)
Savu requests only the `drive.file` scope, so the folder picker displays folders Savu can access without touching your other private Drive files. You can create a `Savu` folder directly from the picker on your first connection. [Google Drive authorization scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
:::

## Sign in and grant file access

1. Open **Savu Dashboard → Storage & Cloud → Cloud Drives → Google Drive**.
2. Set **Set as global default storage after sign-in** as desired, then click **Sign in with Google Drive**. Chrome first tries native browser sign-in. Edge and other browsers can use Google's web authorization flow.

   ![Savu Google Drive dialog describing drive.file access and showing the sign-in button](/images/tutorial/en/cloud-google-drive.webp)

3. Select the account to connect. If Google shows permission checkboxes, enable the option to **see, edit, create, and delete only the specific Google Drive files you use with this app**, then continue.

## Choose a folder and verify

1. Back in Savu, click **New Folder** to create `Savu` or a project folder. Select it and click **Use This Folder**.
2. Save a small test image and check that it opens in Google Drive and in Savu's **Remote Files**.
3. If the card says **Expired** or reports missing access, click **Re-auth** and confirm the file permission again.
