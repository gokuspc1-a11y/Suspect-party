# Suspect Party 3.0 – Aufbau und Datenfluss

## Server

- **server.js** betreibt HTTP, WebSockets, Profile, Lobby, Zeitsteuerung und Auswertung in einem Node-Prozess. Räume bleiben im Arbeitsspeicher. Genau eine Instanz je Spielwelt verwenden.
- **words.json** enthält die deutschen Begriffe. Nur der Server liest sie. Die HTTP-Liste freigegebener Ressourcen enthält weder diese Datei noch die Datenbank. Die vom Host gewählte Kategorie wird auf gültige Einträge geprüft.
- **shared.js** enthält gemeinsame Darstellungsdaten und die Intro-Dauer. Die Phasenfolge ist `lobby → intro → role → hint → discuss → vote → reveal → verdict → hint`. Ein Sieg führt zu `end`. Jede Phase erhält eine Sequenznummer, Startzeit und gegebenenfalls eine feste Frist. Bei einer Nachricht nach Fristablauf wechselt zuerst der Server die Phase.
- Jeder Socket bekommt einen eigenen Zustand. Vor der Rollenverteilung fehlen private Begriffe. Das Wortfeld fehlt beim Impostor durchgehend. Die Validierung eigener Eingaben des Impostors hängt nicht vom geheimen Wort ab. Inhaltliche Hinweise und freiwillige Aussagen im Sprachchat kann der Server nicht geheim halten.
- Für Hinweise und Stimmen werden Zug, Phase, Absender und Sequenz geprüft. Das Ziel muss bei Bestätigung aktiv sein. Die Wahl bleibt lokal, bis sie bestätigt wird. Die versiegelte Auswertung bleibt bei Austritten während der Animation erhalten.
- **cloud.js** und **supabase.sql** behalten die bestehende Speicherung. Profile, Inventar, Login und bisherige Statistiken bleiben in derselben Struktur. Die Serverkonfiguration ist in der [Betriebsanleitung](README.md) beschrieben.

## Browser

- **index.html**, **style.css** und **update.css** platzieren Bedienelemente vor einer fensterfüllenden 3D-Ansicht. Auf kleinen Bildschirmen können Listen innerhalb ihres eigenen Bereichs scrollen.
- **ui.js** verbindet die WebSocket-Zustände mit Lobby, Uhr, Rollenkarte, Eingaben, Abstimmung und Finale. **expansion.js** integriert die Konten, sozialen Funktionen und die Sammlung. **locale.js** enthält bisherige Übersetzungen. Der neue Spielablauf und die Begriffe sind deutsch.
- **world.js** erzeugt den Salon, Stühle, Tisch und die Figuren mit Three.js. Die Perspektive richtet sich nach dem Seitenverhältnis. Die Kamera interpoliert zwischen Tischansicht und Sitzplätzen. Ein Strahl von der Zeigerposition ermittelt die angeklickte Figur. Namensschilder haben denselben Auswahlpfad.
- **noir.js** erzeugt Dreiteiler und Schuhe als eigene Geometrie an den Gelenken der Figur. Verdeckte Partien werden beim Anlegen ersetzt. **party.js** und **rules.js** führen den Anzug als dauerhaften Gegenstand 240 im Kleidungsslot 13. Er fällt nicht aus Kisten und wird neuen wie vorhandenen Profilen automatisch hinzugefügt.
- **audio.js** erzeugt Musik und Effekte mit Web Audio. **voice.js** schaltet die Mikrofonspur nach freiwilliger Freigabe und Sprechphase. Die Browser senden Audio direkt per WebRTC. Es gibt keinen zentralen Sprachmischer und keinen TURN-Dienst.
