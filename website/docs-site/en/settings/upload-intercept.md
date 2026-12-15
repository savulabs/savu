# Enable upload interception for a website

Use interception when a site creates the file input after clicking the upload button and the hover picker does not appear.

1. Right-click the webpage and choose **Savu → Toggle upload intercept for this page**. For the same setting across the domain, choose **Toggle upload intercept for this domain**.
2. Click the webpage upload button. If Savu's picker opens, choose a remote file or click **Choose from Local Computer...** for the browser's file dialog.

   ![Savu picker with upload interception on and a button for choosing a local file](/images/tutorial/en/capture-upload-intercept.webp)

3. Open **Dashboard → Site Lists** to manage saved rules. Under **Upload Intercept Allowlist**, enter a domain and click **Add Domain**, or click **Remove** next to an existing domain or page.

![Upload Intercept Allowlist with domain entry and page rules](/images/tutorial/en/settings-site-allowlist.webp)

A page rule matches the site's origin and path. If the picker still does not open, refresh and check whether the page is in the [hidden capture list](/en/settings/blacklist). Then see [Pick a remote file from Savu](/en/guide/upload-reuse).
