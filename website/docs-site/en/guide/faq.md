# Troubleshooting

## Media collection

### The Collect list is empty after installation

Open a regular webpage, refresh it once, and click **Collect → Refresh** in the side panel. Turn on **Small imgs** if you need small icons or images. Built-in browser pages, such as the extensions manager and the new-tab page, are restricted. See [Save your first image](/en/guide/first-save).

### The video I played does not appear in Collect

Play it briefly, then open **Collect → Videos** and refresh. Preview any candidate tracks that appear. What Savu can detect depends on the site's player, your login session, and content protection. See [Preview and save video](/en/guide/media-video).

### Local files are saved separately with Auto-ZIP enabled

ZIP applies to a batch of at least four selected items saved to **Local Computer**. A batch with HLS or DASH streams that need merging is saved as separate files. See [ZIP for local batches](/en/settings/zip).

## Screenshots and uploads

### The screenshot button is missing from the bottom right

The floating button is off by default. Open **Collect → Capture** in the side panel, or enable the button in **Preferences**. See [Floating screenshot button](/en/settings/screenshot-float).

### Pick from Savu does not appear on a webpage

Some sites create their file input only after you click the upload button. You can turn on upload interception for that page or try dragging the file from **Remote Files** to an upload area. See [Enable upload interception](/en/settings/upload-intercept).

### I hid the capture controls and want them back

Open **Dashboard → Site Lists** and choose **Restore** next to the affected site or page. If you turned off the hover pill globally, re-enable it in **Preferences**. See [Hide or restore capture controls](/en/settings/blacklist).

## NAS and cloud drives

### The NAS connection works, but Savu cannot save a file

Open **Default Folder** on the storage card and select a shared folder with write access. Try saving one image to check permissions. For device-specific addresses or certificates, see [NAS setup](/en/nas/).

### Where are NAS passwords and OAuth tokens stored?

Savu keeps WebDAV credentials and OAuth tokens in the extension's local browser storage. File transfers go from the browser to the selected storage service. Removing the extension clears its local data. See [Dashboard settings](/en/guide/settings).

### Why does Google Drive show only Savu files or folders?

Savu uses the `drive.file` permission. The list shows files and folders Savu can access, such as items created through Savu. See [Google Drive setup](/en/cloud/google-drive).
