# Unterordner nach Domain oder Datum erstellen

Öffne **Dashboard → Einstellungen → Automatische Unterordner**. Für `poster.png` von `example.com`, im Dezember 2026 unter `Savu` gespeichert, ergibt sich je nach Regel folgender Pfad.

- **Keine** (Standard) ergibt `Savu/poster.png`.
- **Nach Quell-Domain** ergibt `Savu/example.com/poster.png`.
- **Nach Jahr-Monat (YYYY-MM)** ergibt `Savu/2026-12/poster.png`.
- **Nach Jahr-Monat + Domain** ergibt `Savu/2026-12/example.com/poster.png`.

![Auswahl für automatische Unterordner](/images/tutorial/de/settings-auto-folders.webp)

Prüfe den Pfad nach einem Speichervorgang im **Verlauf**. Beim [Ablegen auf einem Remote-Ordner](/de/guide/remote-drag) gilt der Ordner, auf den du die Datei gezogen hast.
