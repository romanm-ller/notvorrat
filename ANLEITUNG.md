# Notvorrat – Web-App

Notvorrat erfassen, Strichcodes scannen, Ablaufdaten im Blick behalten.
Läuft im Browser, lässt sich wie eine App auf den Home-Bildschirm legen und funktioniert offline.

## Was die App kann

- **Live-Scanner** für Strichcodes (EAN/UPC) und QR-Codes über die Handykamera
- **Produkt nachschlagen** bei Open Food Facts, aber **nur bei unbekannten Strichcodes**
- **Produktgedächtnis**: jedes gespeicherte Produkt (inkl. deiner Korrekturen, Kategorie,
  Lagerort und üblicher Haltbarkeit) wird gemerkt. Der nächste Scan füllt alles offline aus.
- Warnungen für bald ablaufende und abgelaufene Produkte
- Meldungen auf dem Gerät + Kalenderdatei (.ics) mit Erinnerungen
- Sicherung/Wiederherstellung (JSON), CSV-Export und CSV-Import (auch aus der früheren Version)

## Online stellen mit GitHub Pages (kostenlos, ca. 10 Minuten)

Die Kamera funktioniert nur über eine sichere Adresse (https). GitHub Pages liefert das gratis.

1. Konto erstellen auf <https://github.com> (falls noch keins vorhanden).
2. Oben rechts **«+» → «New repository»**.
   - Name: `notvorrat`
   - **Public** wählen (bei Gratis-Konten nötig für Pages). Deine Vorratsdaten landen
     *nicht* im Repository – sie bleiben auf deinem Gerät.
   - «Create repository».
3. Auf der neuen Seite **«uploading an existing file»** anklicken und **alle Dateien und Ordner**
   aus diesem Ordner hineinziehen (`index.html`, `app.js`, `sw.js`, `manifest.webmanifest`,
   Ordner `icons` und `vendor`). Unten **«Commit changes»**.
4. **Settings → Pages**: bei «Branch» `main` und `/ (root)` wählen → **Save**.
5. Nach 1–2 Minuten ist die App erreichbar unter
   `https://DEIN-BENUTZERNAME.github.io/notvorrat/`

## Auf dem Handy installieren

- **iPhone (Safari):** Adresse öffnen → Teilen-Symbol → **«Zum Home-Bildschirm»**.
  Danach die App immer über das Symbol öffnen.
- **Android (Chrome):** Adresse öffnen → Menü ⋮ → **«App installieren»** bzw. «Zum Startbildschirm hinzufügen».

Beim ersten Scan fragt das Handy nach der Kamera-Erlaubnis → erlauben.

## Benutzung

1. **«Strichcode scannen»** → Code ins Bild halten. Das Handy vibriert beim Erkennen.
2. Bekanntes Produkt: alles ist ausgefüllt, nur **Ablaufdatum prüfen**.
   Neues Produkt: Name kommt von Open Food Facts (falls vorhanden) – bei Bedarf korrigieren.
3. Ablaufdatum über die Schnellknöpfe (+1 J. usw.) oder das Datumsfeld setzen → **Einlagern**.
4. In der Liste: **−1 / Verbraucht**, **Ändern**, **Löschen** (mit Rückgängig).

## Benachrichtigungen – ehrlich gesagt

Echte Push-Nachrichten «aus dem Nichts» brauchen einen eigenen Server. Den hat diese App
bewusst nicht. Stattdessen:

| Weg | Wie zuverlässig |
|---|---|
| **Kalenderdatei (.ics)** importieren | Sehr zuverlässig, auch wenn die App nie geöffnet wird. Nach neuen Einkäufen erneut importieren. |
| Meldung beim Öffnen der App (1× pro Tag) | Zuverlässig, aber nur wenn du die App öffnest. iPhone: nur als Home-Bildschirm-App. |
| Hintergrund-Prüfung | Nur Android/Chrome mit installierter App, und Chrome entscheidet selbst, wann. Bonus, nicht verlassen. |

## Wichtig: Datensicherung

Die Daten liegen **nur auf dem jeweiligen Gerät** (kein Abgleich zwischen Handy und PC).

- Safari kann Daten von Webseiten löschen, die länger nicht benutzt wurden.
  Als Home-Bildschirm-App ist das Risiko deutlich kleiner – trotzdem:
- **Alle paar Monate «Sicherung speichern»** und die Datei z. B. in iCloud/OneDrive ablegen.
- Mit derselben Datei ziehst du auf ein neues Gerät um («Sicherung laden»).

## Aus der alten Version übernehmen

In der bisherigen Notvorrat-Seite auf Claude **«Liste als CSV»** → Datei speichern →
in der neuen App **«CSV importieren»**.

## Updates

Neue Dateiversion einfach im GitHub-Repository hochladen (gleiche Namen überschreiben).
Die App holt sich die neue Version beim nächsten Öffnen mit Internet.

## Technik

Reines HTML/JavaScript, keine Installation, kein Server. Scanner: html5-qrcode 2.3.8
(Apache-2.0, Lizenz in `vendor/LICENSE`). Produktdaten: Open Food Facts (ODbL).
