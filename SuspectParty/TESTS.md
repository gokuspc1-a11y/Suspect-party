# SuspectParty 6.0 – Abnahme

## Automatisierte Tests

- npm test lief mit allen sechs Skripten erfolgreich durch. Der bestehende Umfang umfasst Bewegungsphysik, 7.800 Kollisionsschritte, die klassische Rollenverteilung für drei, sechs und zwölf Personen, Unentschieden, Revanche, Reconnect, Hostwechsel, ältere Profile, Noir, Kisten, Sets und das einmalige Verbuchen der Auswertung.
- double-tests.js prüft die 400 unterschiedlichen Paare und 800 verschiedenen Fragetexte, die HTTP-Sperre der Datenbank, beide Einstellungen der Rollenanzeige, eigene Fragen, gesperrte Doppelabgabe, geheime Nachrichten, Wiederbeitritt nach Antwort, Zeitablauf, Losverfahren für das Finale, letzte Worte, Sieg, Gleichstand und nächstes Paar mit drei WebSocket-Clients. Das Skript beschleunigt die Serveruhr nur im Testprozess.
- Die Cloud-Simulation prüfte Laden und Schreiben lokal.

## Browserprüfung mit Playwright

- Chrome mit zwei WebSocket-Mitspielern durchlief beide Modi bis zur Auswertung. Im klassischen Modus wurde während des Votings neu geladen. Double Question umfasste Moduswahl, private Antwort, Detektivtafel, Touch-Abstimmung, letzte Worte und Requisite.
- In Firefox waren bei zwölf simulierten Plätzen alle elf wählbaren Ziele in sechs Fenstergrößen von 320 × 568 bis 1366 × 768 erreichbar. Eine gesonderte Prüfung in Chrome wählte im Hochformat das letzte Ziel bei langen Antworten aus.
- Chrome prüfte die Anprobe der acht Requisiten, Drehung, Zoom, Speicherung, das Anlegen eines Fragenpaares im Touch-Layout sowie Laufwege und Einsätze an Korb, Darts und Zielscheibe. Alle 63 Vorschaubilder wurden in Three.js mit 208 × 208 Pixeln erzeugt und auf sichtbaren Inhalt geprüft. Stichproben umfassten Noir, Klinge, Konfettikanone und den Sterneffekt.
- In einer Kurzprobe der Abstimmung mit acht simulierten Plätzen auf einer Radeon RX 550 bei 1366 × 768, niedrige Grafik, ergaben 45 Bildintervalle nach zwei Sekunden Aufwärmzeit rund 60,6 FPS. Das 95. Perzentil lag bei 18,1 ms.

## Umfang und Grenzen

Die Charaktere verwenden das weiterentwickelte prozedurale Skelett der vorhandenen Tierarten. Einzelne Kombinationen mit großen Ohren, Kopfbedeckungen und langen Requisiten können sich bei extremen Posen überschneiden. Die Trainingseinheiten bewerten Blickrichtung der Figur und Abstand zum Stand. Die Audioeffekte variieren den bestehenden Pfotenklang in Geschwindigkeit und Rhythmus. Der Chaos-Schalter verkürzt Fristen. Die deutschen Eigenfragen bleiben im jeweiligen Raum. Tests auf echten Mobilgeräten, Internet-Latenz und Live-Deployments bei Render und Supabase stehen aus.

## Dateien seit 5.0

- Neu sind atelier.js, questions.json und double-tests.js.
- Geändert wurden server.js, motion.js, mansion.js, party.js, audio.js, world.js, ui.js, locker.js, expansion.js, index.html, wild.css, previews.json, package.json, README.md, GDD.md und TESTS.md.

---

# Suspect Party 5.0 – Testbericht

- npm test erfolgreich. Neu in mansion-tests.js sind Beschleunigung, Bremsweg, diagonale Höchstgeschwindigkeit, beide Sprunghöhen und ein gepufferter Folgesprung bei 30, 60 und 144 simulierten Bildern pro Sekunde.
- Chrome mit lokalem Server und Playwright prüfte Pointer Lock, Sprint, Sprung, Stopp, Kameraeinstellungen, Inventar, Kiste und eine mobile Runde mit zwei WebSocket-Mitspielern bis zur Auszahlung einschließlich Neuladen bei der Abstimmung.
- Zwei Chrome-Kontexte mit simulierten Mikrofonen prüften die WebRTC-Verbindung, einen messbaren Pegel beim Gegenüber und das Entfernen des Audioempfängers nach Abschalten.
- Simulierte Szenen mit fünf Plätzen prüften die Augen- und Kopfbewegung bei fünf Reaktionen und drei Hinweisgebern. Im mobilen Layout wurden der Totbereich des Joysticks, der Stopp an der Wand und ein kurzer Sprung geprüft.
- Firefox mit zwölf simulierten Plätzen erreichte alle elf Abstimmungsziele in sechs Größen von 320 × 568 bis 1366 × 768.
- Kurzmessung während der Entwicklung in Chrome auf AMD Radeon RX 550 bei 1366 × 768, niedrige Grafik, acht simulierte Plätze in der Abstimmung. Nach zwei Sekunden Aufwärmzeit ergaben 45 Bildintervalle für 4.0 rund 60,3 FPS und für 5.0 rund 60,7 FPS. Das 95. Perzentil der Bildintervalle lag bei 18,6 bzw. 17,4 ms. Dieser kurze Vergleich belegt keinen Geschwindigkeitsgewinn.
- Supabase-Lesen und Schreiben wurden lokal simuliert. Kein Produktivzugriff, kein Test über reale Fernverbindungen oder auf physischen Mobilgeräten.

## Geänderte Dateien

motion.js, mansion.js, world.js, server.js, voice.js, audio.js, ui.js, index.html, wild.css, locale.js, Dockerfile, package.json, mansion-tests.js, README.md, ARCHITEKTUR.md und TESTS.md. Neu ist paw.wav für Absprung und Landung.

## Bisheriger Bericht zu 4.0


**Automatisierte Abnahme** über `npm test` mit isolierten Datenbanken. Zusätzlich zu den bisherigen Tests prüft wild-tests.js unter anderem sichtbare Inventardaten, Modellbilder, Set-Limit, Änderung und Löschen, Emote-Berechtigung, Reaktionssperre, Anime, Rückkehr mit Profil ohne Raumcode, zweite Stimme und erneute Anmeldung nach der Auszahlung. party-tests.js prüft auch Kistenpools, Gold, Sequenznummern und Erfolge.

**Browserprüfung** mit Chrome und Firefox über Playwright. Für die Layoutprüfung wurde eine Abstimmung mit zwölf Plätzen simuliert. Alle elf Ziele wurden bei 320 × 568, 360 × 740, 412 × 915, 844 × 390, 768 × 1024 und 1366 × 768 per Touch ausgewählt. Separat lief eine Partie in Chrome mit zwei WebSocket-Mitspielern, Berührungseingaben, Diskussion, Abstimmung, Neuladen und Rundenabschluss. Die ursprüngliche blaue Vollbildanzeige trat in der Testumgebung nicht auf. Die kleinen, schlecht unterscheidbaren Schaltflächen ließen sich nachstellen. Safari und echte Mobilgeräte bleiben für den Gerätetest offen.

**Darstellung** mit lokaler WebGL-Softwaredarstellung. Die 50 Modellbilder wurden dekodiert und auf sichtbaren Inhalt geprüft. Stichproben mit allen Rassen und Animationen sowie kombinierten Kleidungsstücken. Die Modellprüfung verwendete ein isoliertes Testprofil mit allen Freischaltungen. Keine Messung auf Zielhardware und keine Garantie für jede einzelne Pose.

## Historische Testberichte

# Suspect Party 3.2 – Spind und Kamera

- **Automatisch** prüft npm test unter anderem die Migration älterer Looks und Sets, wiederholte Migration, Inventarberechtigungen, alle Kistentypen, volle Sammlung, Multiplayer-Kleidung, Reconnect und Spielphasen.
- **Browser** mit lokalem Chrome und isolierten Testprofilen. Spind am Desktop und bei 390 × 844, Anprobe der Varianten, Filter, Set, Drehung, Noir, Kisten, drei Clients und synchronisierte Änderungen. Pointer Lock per Klick, Esc, Chat, erneuter Klick und automatische Freigabe beim Start. Niedrige Grafikstufe mit zwei simulierten Gegenstellen bis zur abgegebenen Stimme.
- Stichproben mit Software-WebGL. Keine vollständige Prüfung aller Kombinationen in jedem Animationsframe oder auf echter mobiler Hardware.

# Suspect Party 3.1 – Abnahme

## Mansion und Showdown

`npm test` führt jetzt vier Testprogramme aus. In `mansion-tests.js` werden zwölf Startplätze, 7.800 Bewegungsschritte gegen die Möbelgrenzen, ungültige Bewegungsdaten, Springen, die entfernte Ansicht von Positionen, Hinsetzen, Wiederverbindung, Chat und unterschiedliche Schnitte des Showdowns geprüft. Der erweiterte Mehrspielertest prüft auch den Wiedereinstieg während der Enthüllung, das Ausbleiben vorzeitiger Ergebnisfelder und den Schutz gegen einen verfrühten Neustart.

Erfolgreiche lokale Browserläufe mit Chrome und Software-Rendering

- Drei getrennte Browserprofile mit privaten Rollen, Hinweisen, Chat, Wahl eines Zivilisten, Impostor-Sieg und Rückkehr in die Mansion.
- Ein Browser mit fünf simulierten Mitspielern, knapper Abstimmung, Showdown, Zivilistensieg und Stimmenübersicht. Die Lobby wurde bei 1280 × 720, 1366 × 768, 1920 × 1080, 2560 × 1440, 2560 × 1080, 1024 × 768, 390 × 844 und 844 × 390 ohne horizontale Dokumentüberbreite gerendert.
- Ein Browser mit elf simulierten Mitspielern, zwölf Hinweisen, Wechsel der Auswahl per Klick auf zwei 3D-Modelle, Rollenenthüllung und Rückkehr.
- Tastatur, Maus und Bildschirmsteuerung einschließlich Springen, Rennen, Sofaplatz, Atelier, Wänden, Emotes und Joystick. Der Cloud-Test verwendete simulierte Antworten.

Kein Lasttest mit zwölf physischen Geräten, kein Live-Deploy und keine Messung der Bildrate auf Zielhardware. Die ältere Layoutmessung unten beschreibt die Tischlobby der Vorversion. In 3.1 ist die Lobby frei begehbar.

## Vorversion 3.0 und Kleidung

## Reproduzierbare Tests im Paket

Im Projektordner `npm test` ausführen. Die drei Tests starten eigene lokale Server und verwenden getrennte temporäre Datenbanken ohne produktive Supabase-Zugangsdaten. Die Partien im ersten Test laufen mit realen Fristen. Einige Minuten einplanen.

| Test | Erfolgreich geprüfte Fälle |
| --- | --- |
| test.js | 3, 6 und 12 WebSocket-Clients. Gleicher Phasenbeginn, genau ein Impostor, identisches Wort der Zivilisten, kein Wortfeld für den Impostor. Eindeutigkeit des Wortbestands, fremde und doppelte Eingaben, Wiederverbindung und Host-Wechsel, Chat, ungültige Selbstwahl und veraltete Stimmen, verdeckte Zuordnungen, Überspringen, Gleichstand, beide Gewinnerseiten, Belohnung, Revanche und Lobby. |
| round-tests.js | Fünf Clients mit beschleunigter Uhr im Testprozess. Expliziter Host-Wechsel, Startrecht, 30.000 ms für Diskussion, Ausscheiden eines Zivilisten, zwei versäumte Hinweise, ausgeschlossene Spieler, Austritt eines Zuschauers während der Enthüllung. |
| party-tests.js | Übernahme älterer Profile, Gast und Konto, Login, Inventar, Kisten, kostenloser Anzug bei null XP und gespeicherte Auswahl. |

## Zusätzliche lokale Abnahme

- Drei isolierte Chrome-Browserkontexte in einem Spiel. Anzug anlegen, Lobby erstellen, Thema wählen, per Link beitreten, Bereitschaft, Kamerafahrt, private Rollen, Hinweise, Gespräch, geänderte Auswahl, Überspringen, Bestätigung, Enthüllung, Zivilistensieg und Rückkehr. Keine protokollierten Browserfehler im erfolgreichen Durchlauf.
- Zwölf Plätze mit einem Chrome-Client und elf simulierten Mitspielern. Zwei Figuren über die 3D-Geometrie ausgewählt, geänderte Wahl bestätigt und Finale erreicht. Am Web-Audio-Ausgang wurde ein Signal gemessen.
- Fenstergrößen 1366 × 768, 1920 × 1080, 2560 × 1080, 1024 × 768, 390 × 844 und 844 × 390. Sitzbeschriftungen im sichtbaren Bereich und keine horizontale Dokumentüberbreite. Ein- und Ausklappen verschob die gemessenen Sitzpositionen um 0 Pixel.
- Noir in der Umkleide und am Tisch, in Nahaufnahme und aus mehreren Winkeln. Stichproben an 52 Bewegungssituationen mit je 96 Zeitpunkten. Alle sechs geprüften Mindestabstände vereinfachter Hüllkörper an Kopf, Pfoten, Manschetten, Sakko und Schwanz blieben nach der Korrektur positiv. Das ist keine vollständige Dreiecksprüfung aller Kombinationen mit Accessoires.
- Wiederherstellung und Schreibfolge des Cloud-Adapters mit simulierten Antworten. Die zusätzlichen Browser- und Cloud-Prüfungen sind separate lokale Abnahmeläufe und gehören nicht zu `npm test`.

## Offene Prüfungen vor öffentlichem Betrieb

Der Test verwendete lokale Chrome-Profile, simulierte Fenstergrößen und Software-Rendering. Vor einer öffentlichen Freigabe auf echten Mobilgeräten und schwacher Grafikhardware testen. Sprache zwischen unterschiedlichen Netzen, die Lautstärkemischung über Kopfhörer und die Speicherung nach einem echten Neustart des Render-Dienstes mit dem vorgesehenen Supabase-Projekt prüfen. Die Tests haben weder den produktiven Dienst noch dessen Daten geändert.
