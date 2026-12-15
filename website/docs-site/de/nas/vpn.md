# NAS-WebDAV über ein VPN verbinden

1. Verbinde den entfernten Rechner mit dem bereits eingerichteten VPN deines NAS, Routers oder Gateways. Prüfe, ob NAS-Adresse und WebDAV-Port über diese Verbindung erreichbar sind. [Tailscale-Beispiel für Subnetz-Routen](https://tailscale.com/docs/features/subnet-routers)
2. Wähle unter **Savu Dashboard → Speicher & Cloud** das NAS aus. Gib die über das VPN erreichbare WebDAV-Adresse und die NAS-Zugangsdaten ein. Verwende für HTTPS den Hostnamen des vertrauenswürdigen Zertifikats.
3. Wähle den Zielordner und klicke auf **Verbindung testen → Verbindung speichern**. Speichere bei bestehender VPN-Verbindung ein kleines Bild und öffne es unter **Remote-Dateien**.

![Private Netzwerkadresse als Beispiel im Savu-WebDAV-Formular](/images/tutorial/de/nas-http.webp)
