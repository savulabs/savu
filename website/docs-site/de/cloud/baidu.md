# Baidu Netdisk verbinden

Starte die Autorisierung in Savu und melde dich auf der offiziellen OAuth-2.0-Seite von Baidu Netdisk an. Die Verbindung läuft zu 100 % direkt im Browser ohne Relay-Server; dein Token bleibt lokal gespeichert.

## Anmelden und Standardordner wählen

1. Öffne **Savu Dashboard → Speicher & Cloud → Cloud-Speicher → Baidu Netdisk**.
2. Aktiviere bei Bedarf **Nach Anmeldung als globalen Standardspeicher festlegen** und klicke auf **Mit Baidu Netdisk anmelden**.

   ![Savu-Autorisierungsdialog für Baidu Netdisk](/images/tutorial/de/cloud-baidu.webp)

3. Melde dich auf der offiziellen Baidu-Seite an und bestätige den Zugriff. Danach kehrst du automatisch zum Dashboard zurück.
4. Wähle einen Zielordner aus oder erstelle über **Neuer Ordner** einen Unterordner und klicke auf **Diesen Ordner verwenden**. Über **Standardordner** auf der Karte lässt sich der Pfad jederzeit ändern.

## App-Sandbox & direkter Ordner-Sprung

- **Isolierter App-Ordner**: Gemäß den Richtlinien der Baidu Netdisk Open Platform liest und schreibt Savu ausschließlich unter `/apps/Savu`, sodass deine übrigen Cloud-Dateien privat bleiben.
- **Direkt zum Zielordner**: Pfade in Savu (`/` oder Unterordner) werden automatisch unter `/apps/Savu` abgebildet. Ein Klick auf **Startseite öffnen** springt direkt in den konfigurierten Ordner.

## Testen und Zugriff erneuern

Speichere ein Testbild in Baidu Netdisk und öffne bzw. nutze es über **Remote-Dateien** wieder. Implicit-OAuth-Tokens sind **30 Tage** gültig; nach Ablauf oder bei der Anzeige **Abgelaufen** genügt ein Klick auf **Neu autorisieren**.
