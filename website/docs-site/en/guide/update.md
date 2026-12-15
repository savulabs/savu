# Update Savu and keep your settings

If you installed Savu from the [Chrome Web Store](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) or [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh), your browser updates it **automatically** with no manual steps required.

## Updating a Manual GitHub ZIP Installation

GitHub release builds use a fixed extension ID. Reload the existing installation in the same browser profile to keep your storage connections, favorites, and save history available.

1. Download the latest [savu-latest.zip directly from savu.top](https://savu.top/downloads/savu-latest.zip) or `savu-v*.zip` from [GitHub Releases](https://github.com/savulabs/savu/releases/latest) and extract it to a temporary folder.
2. Copy the new files over the files in the folder you originally loaded. Keep `manifest.json` at the top level of the existing installation folder.
3. Open `chrome://extensions` or `edge://extensions` and click **Reload** on the existing Savu card.
4. Check the new version on the card. Refresh open webpages and check your Savu **Dashboard** or **History** to confirm your old data is available.

![Reload control on the installed Savu card in Chrome](/images/tutorial/en/update-chrome.webp)

::: warning Keep the existing installation
Removing an extension clears its local data. Use the reload control on the existing Savu card to apply an update.
:::
