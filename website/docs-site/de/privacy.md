# Datenschutzerklärung

**Zuletzt aktualisiert:** 10. Dezember 2026  
**Gilt für:** Savu Browser-Erweiterung (Chrome / Edge) sowie offizielle Website und Dokumentation (`https://savu.top`)

Savu ist eine **100 % lokale Produktivitätserweiterung ohne Relay-Server**, mit der Nutzer selbst ausgewählte Web-Medien direkt auf eigenem Speicher (lokaler Computer, privates WebDAV-NAS, Microsoft OneDrive, Dropbox oder Google Drive) sichern und in Web-Upload-Feldern wiederverwenden können. Savu enthält **keine** KI-Bild- oder Inhaltsgenerierung, hostet oder verteilt keine Nutzerdaten und betreibt **keinerlei eigene Backend-Server**.

---

## 1. Welche Daten wir verarbeiten und worauf wir zugreifen

Savu betreibt **keine Entwickler-Backend-Server** und sendet weder Daten an uns noch an Drittanbieter-Analyse- oder Werbenetzwerke. Jeder Datenzugriff erfolgt ausschließlich lokal auf deinem Gerät auf deine ausdrückliche Aktion hin:

### A. Google-Nutzerdaten über die Google Drive API

Bei Verbindung mit Google Drive fordert Savu ausschließlich den minimalen, nicht-sensitiven Scope `https://www.googleapis.com/auth/drive.file` an:

- **Datei- & Ordnerinhalte / Metadaten**: Erstellen von Ordnern, Hochladen von dir ausgewählter Dateien, Auflisten der von Savu erstellten oder geöffneten Ordner/Dateien sowie Herunterladen einer von Savu erstellten Datei, wenn du sie aktiv für einen Web-Upload auswählst. Savu kann **keine** anderen privaten Dateien in deinem Google Drive einsehen oder verändern.
- **Basis-Kontoinformationen (`drive/v3/about`)**: Anzeigename und E-Mail-Adresse ausschließlich zur Beschriftung der verbundenen Google-Drive-Karte in deinem lokalen Savu-Dashboard.

### B. Weitere Speicherprofile & lokale Einstellungen

Ausschließlich im isolierten lokalen Erweiterungsspeicher (`chrome.storage.local`) gespeichert:

- **Speicherprofile**: Eingegebene NAS-WebDAV-Zugangsdaten sowie OAuth-Tokens und Anzeigedaten für OneDrive, Dropbox und Google Drive;
- **Einstellungen & Website-Regeln**: Sprache, Standardspeicher, Favoritenordner, automatische Unterordner, Upload-Erlaubnislisten und Ausschlusslisten;
- **Lokaler Verlauf**: Dateiname, Quell-URL, Zielpfad und Status der letzten Speicherungen.

### C. Daten, die wir niemals erheben

Savu erhebt, protokolliert, verkauft oder überträgt niemals Browserverläufe, gespeicherte Medien an Savu-Server, Telemetrie, Nutzungsstatistiken oder Werbe-IDs.

---

## 2. Zweck der Datenverarbeitung

Lokal gespeicherte Daten und Google-Drive-API-Daten werden ausschließlich für die vom Nutzer ausgelösten Kernfunktionen verwendet (Speichern von Medien, Durchsuchen/Erstellen von Ordnern, Wiederverwendung in Web-Uploads und Anzeige des verbundenen Kontos) – niemals für Werbung, Profiling, Weiterverkauf oder das Training von KI-/ML-Modellen.

---

## 3. Weitergabe, Offenlegung & Übertragung

Savu teilt, verkauft oder überträgt keine personenbezogenen Daten oder Google-Nutzerdaten an Dritte oder an Savu-Server. Netzwerkanfragen erfolgen nur auf aktive Nutzeraktion direkt per **HTTPS/TLS** zwischen deinem Browser und dem von dir gewählten Speicherdienst (WebDAV-NAS, Microsoft Graph API, Dropbox API oder Google Drive API).

---

## 4. Speicherung, Sicherheit, Aufbewahrung & Löschung

- **Sicherheit**: Alle Zugangsdaten, OAuth-Tokens und Verlaufsdaten verbleiben ausschließlich im Browser-Sandbox-Speicher (`chrome.storage.local`); alle Cloud-Verbindungen nutzen HTTPS/TLS und offizielle OAuth-2.0-Flows.
- **Aufbewahrungsdauer**: Lokale Daten bleiben nur so lange auf deinem Gerät gespeichert, wie die Verbindung eingerichtet bzw. die Erweiterung installiert ist. Da Savu keine Remote-Datenbank besitzt, werden keine Kopien extern vorgehalten.
- **Löschung & Widerruf**:
  - **In Savu**: Klicke im **Savu Dashboard → Speicher & Cloud** bei einer Verbindung auf **Entfernen**, um lokale OAuth-Tokens und Profildaten sofort zu löschen, oder deinstalliere Savu, um alle lokalen Daten zu entfernen.
  - **Im Google-Konto**: Du kannst den Zugriff jederzeit unter [Google-Konto – Drittanbieter-Verbindungen (`https://myaccount.google.com/permissions`)](https://myaccount.google.com/permissions) widerrufen.

---

## 5. Google API Services User Data Policy (Limited Use)

Die Verwendung und Weitergabe von Informationen aus Google APIs durch Savu entspricht strikt der [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), einschließlich der Anforderungen zur **eingeschränkten Nutzung (Limited Use)**.

- Savu fordert ausschließlich `https://www.googleapis.com/auth/drive.file` an und niemals Vollzugriff auf Google Drive;
- Savu bietet **keinerlei** KI-Bild- oder Videogenerierung und untersagt jede Nutzung von Google APIs für nicht einvernehmliche intime Bilder (NCII) oder rechtswidrige Zwecke;
- Savu überträgt Google-Nutzerdaten nicht an externe Server und nutzt sie nicht zum Trainieren oder Verbessern allgemeiner KI-/ML-Modelle.

---

## 6. Erklärung der Browser-Berechtigungen

- **`storage`**: Lokale Speicherung von Profilen, Einstellungen und Verlauf;
- **`downloads`**: Speichern von Dateien im lokalen Download-Ordner und Öffnen im Dateimanager;
- **`sidePanel` / `contextMenus` / `activeTab` / `tabs` / `scripting`**: Seitenleiste, Kontextmenü, Hover-/Drag-Erfassung, Screenshots und Datei-Wiederverwendung;
- **`webRequest` / `declarativeNetRequestWithHostAccess` / `<all_urls>`**: Erkennung aktiver Medienstreams im Tab und gültige Referer-Header ausschließlich für von Savu ausgelöste Downloads;
- **`offscreen`**: Verlustfreies lokales Video-Remuxing, Bildkonvertierung, Vollseiten-Stitching und OPFS-Streaming;
- **`clipboardWrite`**: Kopieren von Screenshots oder Links in die Zwischenablage auf Nutzerklick;
- **`identity`**: Offizielle OAuth-2.0-Anmeldung für OneDrive, Dropbox und Google Drive.

---

## 7. Kontakt

- **E-Mail**: `theoworks2@gmail.com`
- **GitHub Issues**: [https://github.com/savulabs/savu/issues](https://github.com/savulabs/savu/issues)
- **Offizielle Website**: [https://savu.top/](https://savu.top/)
