# ZSpace per WebDAV verbinden

## Lokales Netz {#local-access}

1. Aktiviere in ZSpace unter **Systemeinstellungen → Datei- und Freigabedienste → WebDAV** den Dienst. Prüfe das Protokoll und den Port am Gerät. Gib dem Konto die nötigen Rechte am Zielordner. [ZSpace-Systemeinstellungen mit Abbildungen](https://www.zspace.cn/help/?articleId=100070)
2. Öffne **Savu Dashboard → Speicher & Cloud → ZSpace** und trage die WebDAV-URL und die Zugangsdaten ein. Wenn HTTP auf Port `5005` aktiv ist, kann die Adresse im vertrauenswürdigen lokalen Netz `http://192.168.1.50:5005/` lauten.
3. Wähle mit **Durchsuchen** den Zielordner und klicke auf **Verbindung testen → Verbindung speichern**.

![ZSpace-WebDAV-Formular in Savu](/images/tutorial/de/nas-zspace.webp)

## Fernzugriff {#remote-access}

Verwende die Adresse und den Port des ZSpace-WebDAV-Dienstes, die [über VPN](/de/nas/vpn) oder [öffentliches HTTPS](/de/nas/public-https) erreichbar sind. Wenn du DDNS einsetzt, prüfe, ob die Domain zu einer aus dem externen Netz erreichbaren Adresse aufgelöst wird. [ZSpace-DDNS-Anleitung](https://www.zspace.cn/help/?articleId=100261)

Erstelle unter **ZSpace** eine Verbindung mit der WebDAV-Adresse und den Zugangsdaten. Wähle einen beschreibbaren Ordner, teste die Verbindung aus einem externen Netz und speichere sie.
