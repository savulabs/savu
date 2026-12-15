# Synology DSM mit WebDAV Server verbinden

## Lokales Netz {#local-access}

1. Installiere **WebDAV Server** im **Paket-Zentrum** und starte das Paket. Aktiviere HTTP oder HTTPS und prüfe den eingestellten Port. Standardmäßig sind das `5005` und `5006`. [Synology-Anleitung mit Abbildungen](https://kb.synology.com/en-us/DSM/tutorial/How_to_access_files_on_Synology_NAS_with_WebDAV)
2. Erlaube dem DSM-Konto den Zugriff auf WebDAV Server und gib ihm Schreib- und Leserechte für den gewünschten freigegebenen Ordner.
3. Öffne **Savu Dashboard → Speicher & Cloud → Synology DSM** und trage die WebDAV-URL und die DSM-Zugangsdaten ein. Verwende für HTTPS den Hostnamen, der zum vertrauenswürdigen Zertifikat gehört.
4. Wähle mit **Durchsuchen** einen Ordner. Klicke auf **Verbindung testen**. Wenn der Ordner les- und beschreibbar ist, klicke auf **Verbindung speichern**.

![Verbindungsformular für Synology DSM in Savu](/images/tutorial/de/nas-synology.webp)

## Fernzugriff {#remote-access}

Verwende eine WebDAV-Server-Adresse, die [über VPN](/de/nas/vpn) oder [über öffentliches HTTPS](/de/nas/public-https) erreichbar ist. Der Dateizugriff per Drittanbieter-WebDAV fehlt in der offiziellen Liste der von QuickConnect unterstützten Dienste. [QuickConnect-Dienste](https://kb.synology.com/en-us/DSM/tutorial/Which_services_support_QuickConnect)

Erstelle unter **Synology DSM** eine Verbindung mit der WebDAV-Adresse für unterwegs, den DSM-Zugangsdaten und dem gewünschten freigegebenen Ordner. Teste und speichere die Verbindung aus einem externen Netz.
