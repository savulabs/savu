# fnOS per WebDAV verbinden

[Lokales Netz](#local-access) · [Fernzugriff mit FN Connect](#remote-access)

## Lokales Netz {#local-access}

1. Öffne in fnOS **Systemeinstellungen (系统设置) → Dateifreigabeprotokolle (文件共享协议) → WebDAV**. Aktiviere den Dienst und wähle unter **Sichtbare Ordner festlegen (设置可见文件夹范围)** die Freigaben aus. Das NAS-Konto benötigt Schreibrechte im Zielordner.
2. Prüfe den Port in fnOS. Die üblichen Standardports sind `5005` für HTTP und `5006` für HTTPS. [fnOS-Hilfe zur Dateifreigabe](https://help.fnnas.com/articles/v1/file-service)
3. Öffne **Savu Dashboard → Speicher & Cloud → fnOS** und gib WebDAV-Adresse und NAS-Zugangsdaten ein. In einem vertrauenswürdigen lokalen Netz kann eine HTTP-Adresse `http://192.168.1.30:5005/` lauten.
4. Wähle mit **Durchsuchen** einen beschreibbaren Ordner und klicke auf **Verbindung testen → Verbindung speichern**.

![fnOS-Verbindungsformular in Savu](/images/tutorial/de/nas-fnos.webp)

## Fernzugriff mit FN Connect {#remote-access}

Wenn fnOS eine WebDAV-Option für FN Connect und eine eigene WebDAV-URL anzeigt, kannst du diese Adresse von unterwegs verwenden. Aktiviere zuerst WebDAV und lege die sichtbaren Ordner fest.

1. Öffne **Systemeinstellungen (系统设置) → Fernzugriff (远程访问) → FN Connect**. Aktiviere FN Connect und klicke auf **Erweiterte Einstellungen (高级设置)**.

   ![FN Connect in fnOS mit der Schaltfläche für erweiterte Einstellungen](/images/fnos-1-remote.jpg)

2. Aktiviere **WebDAV-Fernzugriff über FN Connect erlauben (允许通过 FN Connect 远程访问 WebDAV 服务)**.

   ![fnOS-Schalter für den WebDAV-Fernzugriff über FN Connect](/images/fnos-2-webdav-toggle.jpg)

3. Kehre zu **Dateifreigabeprotokolle (文件共享协议) → WebDAV** zurück. Kopiere unten unter **Weitere Verbindungsarten (其他连接方式) → FN Connect** die WebDAV-Adresse.

   ![Schaltfläche zum Kopieren der FN-Connect-WebDAV-Adresse in fnOS](/images/fnos-3-webdav-url.png)

4. Erstelle unter **Savu Dashboard → Speicher & Cloud → fnOS** eine Verbindung. Gib die vollständige URL und die NAS-Zugangsdaten ein, wähle einen beschreibbaren Ordner und klicke auf **Verbindung testen → Verbindung speichern**. Speichere aus einem externen Netz ein Testbild und öffne es unter **Remote-Dateien**.

Wenn die Option oder die eigene WebDAV-Adresse fehlt, kannst du [VPN](/de/nas/vpn) oder [öffentliches HTTPS](/de/nas/public-https) verwenden. [fnOS-Anleitung zum Fernzugriff](https://help.fnnas.com/articles/v1/access/how-access)
