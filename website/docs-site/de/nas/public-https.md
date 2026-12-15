# NAS-WebDAV über öffentliches HTTPS verbinden

1. Prüfe, ob der [WebDAV-Dienst deines NAS](/de/nas/) im lokalen Netz lesen und schreiben kann. Verwende eine öffentliche HTTPS-Adresse wie `https://nas.example.com:5006/` oder `https://nas.example.com/dav/`.
2. Verwende ein Zertifikat, dem der Browser vertraut und das zum Hostnamen passt. Wenn ein Reverse Proxy eingesetzt wird, prüfe, ob er Verzeichnisabfragen, Lesezugriffe und Uploads zum WebDAV-Dienst weiterleitet.
3. Wähle unter **Savu Dashboard → Speicher & Cloud** das NAS aus. Gib die öffentliche HTTPS-WebDAV-URL und die NAS-Zugangsdaten ein, wähle einen Zielordner und klicke auf **Verbindung testen → Verbindung speichern**.
4. Speichere aus einem externen Netz eine kleine Datei und öffne sie unter **Remote-Dateien**.

Wenn sich deine öffentliche IP-Adresse ändert, richte DDNS auf dem NAS oder Router ein und verwende den Hostnamen in der WebDAV-URL. Prüfe aus einem anderen Netz, ob der HTTPS-Port erreichbar ist. [DDNS-Einrichtung bei UGREEN](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu-WebDAV-Formular mit öffentlicher HTTPS-Beispieladresse](/images/tutorial/de/nas-https.webp)

[WebDAV-Verbindungsprobleme beheben](/de/nas/webdav#troubleshooting)
