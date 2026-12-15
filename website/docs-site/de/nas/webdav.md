# Einen WebDAV-Server verbinden

Savu kann einen bestehenden WebDAV-Dienst über HTTP oder HTTPS verwenden. Bei QNAP oder TrueNAS verwende die Adresse des Dienstes, der in deiner Version aktiviert oder separat eingerichtet wurde. [QNAP-WebDAV-Anleitung](https://www.qnap.com/en/how-to/faq/article/how-to-enable-webdav-on-qnap-nas) · [TrueNAS-WebDAV-App](https://apps.truenas.com/catalog/webdav/)

1. Öffne **Savu Dashboard → Speicher & Cloud → WebDAV / Nextcloud**.
2. Gib die vollständige **WebDAV-URL** und die Zugangsdaten ein. Wenn die URL `https://files.example.com/dav/` lautet, gehört `/dav/` zur Adresse.
3. Wähle mit **Durchsuchen** einen Speicherordner und bestätige mit **Diesen Ordner verwenden**. Der Standardordner `/Savu` entspricht mit der Beispieladresse dem Pfad `/dav/Savu/`.
4. Klicke auf **Verbindung testen**. Wenn der Ordner les- und beschreibbar ist, klicke auf **Verbindung speichern**.

![Allgemeines WebDAV-Formular mit URL und Standardordner](/images/tutorial/de/nas-webdav.webp)

![Savu-Ordnerauswahl mit einem markierten Zielordner auf dem lokalen WebDAV-Dienst](/images/tutorial/de/nas-directory-picker.webp)

Die Aufzeichnung zeigt die Verbindung mit einem lokalen WebDAV-Dienst zu Demonstrationszwecken.

_Die Oberfläche im Video ist auf vereinfachtem Chinesisch._

<DocVideo file="webdav-setup" />

## Verbindungsprobleme beheben {#troubleshooting}

- Prüfe bei **401 / 403** die Zugangsdaten und Ordnerrechte.
- Prüfe bei **404** den Port und Pfad und wähle unter **Durchsuchen** einen vorhandenen Ordner.
- Prüfe bei **HTTPS-Fehlern**, ob der Browser dem Zertifikat vertraut und der Hostname mit dem Zertifikat übereinstimmt.

![Erfolgreicher Verbindungstest mit Lese- und Schreibzugriff in Savu](/images/tutorial/de/nas-connection-test.webp)
