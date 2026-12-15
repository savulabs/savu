# Install Savu in Chrome

Use desktop Chrome (also works on Brave, Arc, and other Chromium browsers).

## Option 1: Chrome Web Store (Recommended)

1. Open [Savu on the Chrome Web Store](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) and click **Add to Chrome**.
2. Pin **Savu** from the toolbar's extensions menu, then click its icon on any webpage to open the side panel.
3. Updates are delivered automatically by the Chrome Web Store.

## Option 2: Manual ZIP Install (GitHub Releases)

If you prefer manual installation, download the release archive and check that `manifest.json` is directly inside the folder you plan to load.

1. Download [savu-latest.zip directly from savu.top](https://savu.top/downloads/savu-latest.zip) or grab `savu-v*.zip` from **Assets** on [GitHub Releases](https://github.com/savulabs/savu/releases/latest). Extract it to a permanent folder such as `~/Extensions/savu`.
2. Open `chrome://extensions`. Enable **Developer mode** and click **Load unpacked**.
3. Select the folder containing `manifest.json`. Savu should appear on the extensions page with its toggle on.
4. Find **Savu** in the toolbar's extensions menu. You can pin it there and select it to open the side panel on a regular webpage.

![Chrome's Developer mode switch and Load unpacked button](/images/tutorial/en/install-chrome.webp)

If Chrome reports a missing manifest, check for a folder nested inside the extracted folder. Refresh any webpages that were open before you installed Savu, then [save your first image](/en/guide/first-save).
