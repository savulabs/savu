# Nextcloud mit WebDAV und App-Passwort verbinden

1. Kopiere in Nextcloud unter **Dateien → Dateieinstellungen** die vollständige WebDAV-URL. Sie kann etwa `https://cloud.example.com/remote.php/dav/files/savu-demo/` lauten. [Nextcloud-WebDAV-Anleitung](https://docs.nextcloud.com/server/latest/user_manual/en/files/access_webdav.html)
2. Erstelle unter **Persönliche Einstellungen → Sicherheit → Geräte und Sitzungen** ein App-Passwort für Savu. Nutze bei aktivierter Zwei-Faktor-Authentifizierung ein App-Passwort. [Nextcloud-App-Passwörter](https://docs.nextcloud.com/server/latest/user_manual/en/session_management.html#managing-devices)
3. Öffne **Savu Dashboard → Speicher & Cloud → WebDAV / Nextcloud** und trage WebDAV-URL, Nextcloud-Benutzernamen und App-Passwort ein.
4. Wähle mit **Durchsuchen** einen Ordner wie `/Savu` relativ zur WebDAV-URL. Klicke auf **Verbindung testen → Verbindung speichern**.

![Nextcloud-Adresse und Standardordner im Savu-Formular](/images/tutorial/de/nas-nextcloud.webp)
