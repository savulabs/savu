# OpenList / AList per WebDAV verbinden

1. Binde den gewünschten Cloud-Speicher in OpenList oder AList ein und aktiviere den lesenden WebDAV-Zugriff für dein Konto. Zum Speichern sind zusätzlich WebDAV-Verwaltungsrechte und die Rechte zum Hochladen oder Anlegen von Ordnern erforderlich. [OpenList-Berechtigungen](https://doc.oplist.org/guide/advanced/webdav) · [AList-WebDAV-Anleitung](https://alistgo.com/guide/webdav.html)
2. Öffne **Savu Dashboard → Speicher & Cloud → WebDAV / Nextcloud**. Gib die vollständige Adresse ein, etwa `https://files.example.com/dav/`, und verwende das Konto deines OpenList- oder AList-Servers.
3. Wähle über **Durchsuchen** einen beschreibbaren Ordner im eingebundenen Cloud-Speicher. Klicke auf **Verbindung testen → Verbindung speichern**.

![OpenList- oder AList-WebDAV-Adresse als Beispiel in Savu](/images/tutorial/de/nas-alist.webp)

Wenn du einen Ordner lesen, aber keine Datei speichern kannst, prüfe die Kontorechte und ob der Treiber des eingebundenen Speichers das Schreiben unterstützt.
