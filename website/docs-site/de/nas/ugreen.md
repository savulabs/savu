# UGREEN UGOS Pro per WebDAV verbinden

[Lokales Netz](#local-access) · [Fernzugriff](#remote-access)

## Lokales Netz {#local-access}

1. Aktiviere in UGOS Pro unter **Systemsteuerung → Dateidienste → WebDAV** den Dienst. Die Standardports sind `5005` für HTTP und `5006` für HTTPS. Erteile dem NAS-Konto Schreib- und Leserechte für den gewünschten freigegebenen Ordner. [UGREEN-Anleitung mit Abbildungen](https://www.ugnas.com/tutorial-detail/id-223.html)
2. Öffne **Savu Dashboard → Speicher & Cloud → UGreen UGOS Pro** und trage die WebDAV-URL und die NAS-Zugangsdaten ein. In einem vertrauenswürdigen lokalen Netz kann eine HTTP-Adresse etwa `http://192.168.1.20:5005/` lauten. Verwende bei HTTPS den Hostnamen des vertrauenswürdigen Zertifikats.
3. Wähle mit **Durchsuchen** einen beschreibbaren Ordner. Klicke auf **Verbindung testen** und anschließend auf **Verbindung speichern**.

![UGREEN-WebDAV-Formular in Savu mit lokaler Adresse als Beispiel](/images/tutorial/de/nas-ugreen.webp)

Speichere zum Testen ein Bild und öffne es unter **Remote-Dateien**.

## Fernzugriff {#remote-access}

Prüfe zuerst im lokalen Netz, ob du im Zielordner lesen und schreiben kannst. Von unterwegs kannst du eine [über VPN](/de/nas/vpn) erreichbare Adresse oder eine [öffentliche HTTPS-Adresse mit DDNS](/de/nas/public-https) verwenden. Gib in Savu die Adresse des WebDAV-Dienstes ein, etwa `https://nas.example.com:5006/`. [UGREEN-WebDAV-Anleitung](https://ai.ugreen.com/blogs/how-to/access-ugreen-nas-files-via-webdav) · [UGREEN-DDNS-Anleitung](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu UGREEN-Verbindungsformular mit öffentlicher HTTPS-Beispieladresse](/images/tutorial/de/nas-https.webp)

### Für Fortgeschrittene: UGREENlink und Nginx {#ugreenlink-nginx}

Mit Nginx auf dem NAS leitest du den Pfad `/dav/` deiner UGREENlink-Domain an den lokalen WebDAV-Dienst weiter und nutzt den HTTPS-Zugang von UGREENlink direkt ohne eigene öffentliche IP oder eigenes Zertifikat. [UGREENlink-Anleitung](https://www.ugnas.com/tutorial-detail/id-187.html)

1. Stelle unter **Systemsteuerung → Dateidienste → WebDAV** sicher, dass HTTPS (Standardport `5006`) aktiviert ist.
2. Melde dich per SSH als Administrator am NAS an und erstelle bzw. bearbeite die Nginx-Konfigurationsdatei:

```bash
sudo vi /etc/nginx/conf.d/webdav.conf
```

Füge folgenden Inhalt ein und speichere die Datei:

<<< @/nas/ugreenlink-webdav.conf{nginx}

3. Prüfe die Konfiguration und lade Nginx neu:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

4. Öffne von einem externen Netz aus `https://ug.link/<UGREEN-ID>`. Hänge `/dav/` an den Hostnamen an, auf den du weitergeleitet wurdest, etwa `https://xxx.cn91.ug.link/dav/`.
5. Erstelle unter **Savu Dashboard → Speicher & Cloud → UGreen UGOS Pro** eine Verbindung für unterwegs. Gib die URL und NAS-Zugangsdaten ein, wähle den Ordner und klicke auf **Verbindung testen → Verbindung speichern**. Speichere von unterwegs ein Testbild und öffne es unter **Remote-Dateien**.

::: tip Fehlerbehebung
Prüfe bei `404` oder Verbindungsfehlern, ob WebDAV HTTPS (`5006`) läuft und Nginx neu geladen wurde. Kontrolliere `/etc/nginx/conf.d/webdav.conf` erneut nach einem Firmware-Update.
:::
