# Savu aktualisieren und Einstellungen behalten

Bei Installation über den [Chrome Web Store](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) oder [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh) aktualisiert dein Browser Savu **automatisch**.

## Manuelle GitHub-ZIP-Installation aktualisieren

Die öffentlichen GitHub-Pakete verwenden eine feste Erweiterungs-ID. Verwende für ein Update dasselbe Browserprofil und denselben Installationsordner.

1. Lade die aktuelle [savu-latest.zip direkt von savu.top](https://savu.top/downloads/savu-latest.zip) oder `savu-v*.zip` von [GitHub Releases](https://github.com/savulabs/savu/releases/latest) herunter und entpacke es.
2. Kopiere die neuen Dateien über die bestehenden Dateien im ursprünglichen Ordner. `manifest.json` bleibt auf der obersten Ordnerebene.
3. Öffne `chrome://extensions` oder `edge://extensions` und klicke auf der vorhandenen Savu-Karte auf **Neu laden**.
4. Prüfe die Versionsnummer. Lade offene Webseiten neu und prüfe im **Dashboard** oder **Verlauf**, ob deine Daten weiterhin vorhanden sind.

![Funktion „Neu laden“ auf der Savu-Karte in Chrome](/images/tutorial/de/update-chrome.webp)

::: warning Erweiterung installiert lassen
Beim Entfernen der Erweiterung werden ihre lokalen Browserdaten gelöscht. Verwende für die Aktualisierung **Neu laden**.
:::
