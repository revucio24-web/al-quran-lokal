# Al-Quran Lokal (Arabisch & Deutsch — PWA)

Eine **100 % lokale, kostenlose, offline-fähige Quran-App ohne Anmeldung** zum Lesen, Hören und Verstehen auf **Arabisch und Deutsch** — ohne API-Keys, ohne Tracking und ohne Account.

## Live-PWA (Handy & Desktop)
Öffne die App direkt über HTTPS und installiere sie als App:
**https://revucio24-web.github.io/al-quran-lokal/**

- **Android (Chrome/Edge):** Link öffnen → oben auf **„App installieren“** (oder Browser-Menü → *Zum Startbildschirm hinzufügen*) tippen.
- **iPhone / iPad (Safari):** Link öffnen → Teilen-Symbol → **„Zum Home-Bildschirm“** tippen.
- **Windows / macOS (Chrome/Edge):** Link öffnen → **„App installieren“** klicken.

## Funktionen
- **Lesen (100 % offline):** Alle 114 Suren / 6.236 Verse lokal gespeichert (Arabisch Uthmani + 4 deutsche Übersetzungen: *Bubenheim & Elyas*, *Amir Zaidan*, *Rowwad/IslamHouse* und *Abu Rida*, plus optionale Umschrift).
- **Hören (Ganzer Koran 1→114 & Hintergrund-Wiedergabe):**
  - **Durchlauf über den ganzen Koran:** Starte eine beliebige Sure — die App spielt automatisch nahtlos alle folgenden Suren (1 → 114, optional wieder ab 1) weiter, bis du selbst pausierst oder stoppst.
  - **Hintergrund & ausgeschalteter Bildschirm (Powertaste):** Im Modus **„Ganze Sure“** werden durchgehende MP3-Dateien für **Arabisch** (5 Rezitatoren) und **Deutsch** (echte deutsche Koran-MP3 für alle 114 Suren) sowie **Arabisch → Deutsch** über ein persistentes Audio-Element mit **Media Session API** abgespielt — inklusive Sperrbildschirm-Steuerung (Play, Pause, Nächste/Vorherige Sure, Zeitleiste).
  - **Vers-für-Vers-Modus:** Für Mitlesen, Hervorhebung und Auswendiglernen (Hifz) mit Vers-Wiederholung (`1×`, `3×`, `5×`, `∞`).
  - **Offline-Audio-Download:** Einzelne Suren lassen sich per Klick lokal im Browser-Cache speichern.
- **Erklärungen & Tafsir:**
  - Deutsche Fußnoten & erläuternde Vergleichs-Übersetzungen (*Zaidan*, *Rowwad*, *Abu Rida*) + Suren-Einführungen.
  - Klassischer arabischer **Tafsir Al-Muyassar** (`التفسير الميسر`) für alle 6.236 Verse lokal offline.
  - Persönliche lokale Notizen pro Vers.
- **PWA-Installation:** Im Browser (Chrome/Edge auf Windows oder Smartphone) direkt als eigenständige Offline-App installierbar.
- **Datenschutz:** Kein Konto, keine Cloud, kein Tracking. Lesezeichen & Notizen liegen lokal und lassen sich als JSON sichern/importieren.

## Starten auf Windows
Einfach Doppelklick auf **`start-quran.bat`**!
Die App öffnet sich unter `http://localhost:4173`. Dort kannst du oben rechts auf **„App installieren“** (oder das Installations-Symbol in der Browser-Adressleiste) klicken, um sie als Desktop-PWA zu installieren.

## Entwickler-Befehle
```powershell
npm install
npm run fetch-data   # Lädt alle offenen Quran- & Tafsir-Daten einmalig lokal herunter
npm run build        # Erstellt das fertige Offline-PWA-Bundle in dist/
npm run preview      # Startet die fertige PWA lokal auf Port 4173
```
