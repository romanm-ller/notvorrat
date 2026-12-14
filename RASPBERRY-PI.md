# Raspberry Pi mit Home Assistant aufsetzen

Ziel: Ein Raspberry Pi als Zentrale für die Hausautomation. Später laufen darauf auch die Daten
des Notvorrats, und das Handy bekommt echte Push-Benachrichtigungen.

> **Hinweis:** Menünamen und Preise können sich ändern. Wo ich unsicher bin, steht es dabei.
> Massgebend ist die offizielle Anleitung: <https://www.home-assistant.io/installation/raspberrypi>

---

## 0. Vorher entscheiden: Pi oder «Home Assistant Green»?

| | Raspberry Pi 5 (Selbstbau) | Home Assistant Green (fertiges Gerät) |
|---|---|---|
| Kosten (ca., ungeprüft) | CHF 150–200 inkl. SSD, Netzteil, Gehäuse | ca. CHF 100–130 |
| Aufwand | Teile zusammensuchen, Software aufspielen | Auspacken, einstecken, fertig |
| Leistung / Ausbau | Mehr Leistung, flexibel, auch für anderes nutzbar | Reicht für Home Assistant gut, sonst nichts |
| Speicher | SSD selbst wählen | 32 GB eMMC fest verbaut (reicht meist) |

**Empfehlung:** Wenn du nur Home Assistant willst: *Green* ist einfacher und günstiger.
Wenn du basteln oder den Pi auch für anderes nutzen willst: *Pi 5*. Diese Anleitung behandelt den Pi.

---

## 1. Einkaufsliste

| Teil | Empfehlung | Warum |
|---|---|---|
| Raspberry Pi | **Pi 5 mit 4 GB oder 8 GB** (Pi 4 mit 4 GB geht auch) | 4 GB reichen, 8 GB geben Reserve |
| Netzteil | **Offizielles Pi-5-Netzteil 27 W USB-C** | Billige Netzteile sind die häufigste Absturzursache |
| Speicher | **SSD statt SD-Karte**: NVMe-SSD (128–256 GB) mit «M.2 HAT+» oder Gehäuse mit M.2-Slot – *oder* USB-SSD | SD-Karten gehen im Dauerbetrieb kaputt |
| Kühlung | Offizieller «Active Cooler» oder Gehäuse mit Lüfter | Pi 5 wird warm |
| Gehäuse | Passend zur SSD-Lösung (z. B. Gehäuse mit NVMe-Platz) | |
| Netzwerkkabel | LAN-Kabel zum Router | Stabiler als WLAN |
| Zum Aufspielen | USB-Adapter für die SSD (NVMe-USB-Gehäuse) *oder* eine SD-Karte als Zwischenschritt | Siehe Schritt 2 |
| Optional später | Zigbee-/Thread-Stick (z. B. «Home Assistant Connect ZBT-1») | Für Funk-Sensoren, Lampen usw. |

Bezugsquellen in der Schweiz z. B. Digitec Galaxus oder spezialisierte Pi-Shops.
Tipp: Es gibt «Pi 5 Kits» mit Netzteil, Gehäuse und Kühler zusammen.

---

## 2. Home Assistant aufspielen (am PC)

1. **Raspberry Pi Imager** herunterladen und installieren: <https://www.raspberrypi.com/software/>
2. SSD per USB-Adapter (oder SD-Karte) an den PC anschliessen.
3. Im Imager:
   - **Gerät wählen:** Raspberry Pi 5 (bzw. 4)
   - **OS wählen:** *Other specific-purpose OS* → *Home assistants and home automation* →
     *Home Assistant* → **Home Assistant OS** (die Version für deinen Pi)
   - **Speicher wählen:** deine SSD/SD-Karte – *Achtung, alles darauf wird gelöscht*
   - **Schreiben** und warten, bis «erfolgreich» erscheint.
4. SSD in den Pi einbauen bzw. anschliessen.

> **SSD bootet nicht?** Ältere Pi-5-Firmware startet evtl. nicht direkt von NVMe/USB.
> Lösung: einmal Raspberry Pi OS von einer SD-Karte starten und die Firmware aktualisieren
> (oder im Imager unter *Misc utility images → Bootloader* die Boot-Reihenfolge setzen).
> Bei Problemen meld dich – das ist der häufigste Stolperstein. *(Hier bin ich nicht sicher,
> ob neue Geräte das ab Werk schon können.)*

---

## 3. Erster Start

1. Pi mit **LAN-Kabel** an den Router, dann Netzteil einstecken.
2. **5–20 Minuten warten.** Beim ersten Start lädt Home Assistant Updates.
3. Am PC im Browser öffnen: **http://homeassistant.local:8123**
   - Klappt das nicht: im Router (z. B. Swisscom Internet-Box, Sunrise, UPC) nach dem Gerät
     «homeassistant» suchen und dessen IP verwenden, z. B. `http://192.168.1.50:8123`.
4. **Einrichtung:**
   - Benutzer anlegen (starkes Passwort!)
   - Standort setzen (für Wetter, Sonnenauf-/-untergang)
   - Einheiten: metrisch, Währung CHF
   - Gefundene Geräte im Netz kannst du später hinzufügen.

---

## 4. Grundeinstellungen

1. **Feste IP-Adresse:** Im Router für den Pi eine *DHCP-Reservierung* einrichten.
   So bleibt die Adresse immer gleich.
2. **Updates:** *Einstellungen → System → Updates* – alles aktualisieren.
3. **Zwei-Faktor-Anmeldung:** Klick unten links auf deinen Namen → *Sicherheit* →
   Multifaktor-Authentifizierung aktivieren.
4. **Erweiterter Modus:** Profil → «Erweiterter Modus» einschalten (zeigt mehr Optionen).
5. **Nützliche Add-ons** (*Einstellungen → Add-ons → Add-on Store*;
   *in neueren Versionen evtl. anders benannt*):
   - **File editor** – Konfigurationsdateien im Browser bearbeiten
   - **Terminal & SSH** – für spätere Schritte
   - **Samba share** – Ordner vom PC aus erreichbar machen (praktisch für Backups/Dateien)

---

## 5. Handy-App (für Push-Benachrichtigungen)

1. App **«Home Assistant»** aus dem App Store / Play Store installieren.
2. Im WLAN zu Hause öffnen → findet den Pi automatisch → anmelden.
3. Benachrichtigungen erlauben.
4. Test: *Entwicklerwerkzeuge → Aktionen* → Aktion `notify.mobile_app_<dein_handy>` →
   Nachricht «Test» → ausführen. Kommt die Meldung an, funktioniert Push.

---

## 6. Zugriff von unterwegs + HTTPS (nötig für den Scanner!)

Die Handy-Kamera funktioniert im Browser nur über **https**. Ausserdem willst du den Vorrat
auch im Laden sehen. **Niemals** Port 8123 im Router freigeben (Portweiterleitung) – unsicher.

| Variante | Kosten | Aufwand |
|---|---|---|
| **Home Assistant Cloud (Nabu Casa)** | Abo, einige CHF/Monat (*Preis prüfen*); finanziert die Entwicklung | Am einfachsten: *Einstellungen → Home Assistant Cloud* → anmelden → fertig |
| **Tailscale** (Add-on) | gratis für Privatnutzung | Tailscale-Konto, App auf jedem Handy, etwas Einrichtung |

**Empfehlung:** Nabu Casa, wenn dir einfach wichtiger ist als die Abokosten. Sonst Tailscale –
dabei helfe ich dir gern Schritt für Schritt.

---

## 7. Datensicherung (wichtig!)

1. *Einstellungen → System → Backups* → **automatische Backups** einrichten (z. B. täglich, 7 behalten).
2. **Speicherort ausserhalb des Pi** wählen: NAS, Netzwerkfreigabe oder Home Assistant Cloud.
   Ein Backup nur auf dem Pi selbst nützt nichts, wenn die SSD stirbt.
3. Den **Verschlüsselungsschlüssel / das «Notfall-Kit»**, das Home Assistant anzeigt,
   **ausdrucken oder im Passwort-Manager speichern**. Ohne ihn ist das Backup wertlos.

---

## 8. Danach: Notvorrat auf den Pi

Wenn der Pi läuft, gibt es zwei Wege (siehe Gespräch mit Claude):

- **A) Grocy** ausprobieren – fertige Vorratsverwaltung als Add-on
  (*ob es im Add-on Store direkt verfügbar ist, bitte prüfen*).
- **B) Die Notvorrat-App** mit kleinem Server auf dem Pi – auf dich zugeschnitten,
  gemeinsame Liste für alle Geräte, Push-Benachrichtigungen über die Home-Assistant-App.

Bis dahin läuft die Notvorrat-App über GitHub Pages auf dem Handy. Mit «Sicherung speichern»
nimmst du die Daten später mit.

---

## Checkliste

- [ ] Pi oder Green entschieden und bestellt
- [ ] Home Assistant OS auf SSD aufgespielt
- [ ] Erster Start, Benutzer angelegt
- [ ] Feste IP im Router
- [ ] Zwei-Faktor-Anmeldung aktiv
- [ ] Handy-App installiert, Test-Benachrichtigung erhalten
- [ ] Fernzugriff (Nabu Casa oder Tailscale) eingerichtet
- [ ] Automatische Backups ausserhalb des Pi + Schlüssel gesichert
