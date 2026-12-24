# Suspect Party 5.0 – Aufbau und Datenfluss

## Server

- **server.js** betreibt HTTP, WebSockets, Profile, Lobby, Zeitsteuerung und Auswertung in einem Node-Prozess. Räume bleiben im Arbeitsspeicher. Genau eine Instanz je Spielwelt verwenden.
- **words.json** enthält die deutschen Begriffe. Nur der Server liest sie. Die HTTP-Liste freigegebener Ressourcen enthält weder diese Datei noch die Datenbank. Die vom Host gewählte Kategorie wird auf gültige Einträge geprüft.
- **shared.js** enthält gemeinsame Darstellungsdaten und die Intro-Dauer. Die Phasenfolge ist `lobby → arrival → intro → role → hint → discuss → vote → reveal → verdict → hint`. Ein Sieg führt über `victory` zu `end`. Jede Phase erhält eine Sequenznummer, Startzeit und gegebenenfalls eine feste Frist. Bei einer Nachricht nach Fristablauf wechselt zuerst der Server die Phase.
- Jeder Socket bekommt einen eigenen Zustand. Vor der Rollenverteilung fehlen private Begriffe. Das Wortfeld fehlt beim Impostor durchgehend. Die Validierung eigener Eingaben des Impostors hängt nicht vom geheimen Wort ab. Inhaltliche Hinweise und freiwillige Aussagen im Sprachchat kann der Server nicht geheim halten.
- Für Hinweise und Stimmen werden Zug, Phase, Absender und Sequenz geprüft. Das Ziel muss bei Bestätigung aktiv sein. Die Wahl bleibt lokal, bis sie bestätigt wird. Die versiegelte Auswertung bleibt bei Austritten während der Animation erhalten.
- **cloud.js** und **supabase.sql** behalten die bestehende Speicherung. Profile, Inventar, Login und bisherige Statistiken bleiben in derselben Struktur. Die Serverkonfiguration ist in der [Betriebsanleitung](README.md) beschrieben.

## Browser

- **index.html**, **style.css** und **update.css** platzieren Bedienelemente vor einer fensterfüllenden 3D-Ansicht. Auf kleinen Bildschirmen können Listen innerhalb ihres eigenen Bereichs scrollen.
- **ui.js** verbindet die WebSocket-Zustände mit Lobby, Uhr, Rollenkarte, Eingaben, Abstimmung und Finale. **expansion.js** integriert die Konten, sozialen Funktionen und die Sammlung. **locale.js** enthält bisherige Übersetzungen. Der neue Spielablauf und die Begriffe sind deutsch.
- **world.js** erzeugt den Salon, Stühle, Tisch und die Figuren mit Three.js. Die Perspektive richtet sich nach dem Seitenverhältnis. Die Kamera interpoliert zwischen Tischansicht und Sitzplätzen. Ein Strahl von der Zeigerposition ermittelt die angeklickte Figur. Namensschilder haben denselben Auswahlpfad.
- **noir.js** erzeugt Dreiteiler und Schuhe als eigene Geometrie an den Gelenken der Figur. Verdeckte Partien werden beim Anlegen ersetzt. **party.js** und **rules.js** führen den Anzug als dauerhaften Gegenstand 240 im Kleidungsslot 13. Er fällt nicht aus Kisten und wird neuen wie vorhandenen Profilen automatisch hinzugefügt.
- **audio.js** erzeugt Musik und Effekte mit Web Audio. **voice.js** schaltet die Mikrofonspur nach freiwilliger Freigabe und Sprechphase. Die Browser senden Audio direkt per WebRTC. Es gibt keinen zentralen Sprachmischer und keinen TURN-Dienst.

## Bewegung und Inszenierung

**motion.js** liefert Spawnpunkte, Sitzplätze und Kollisionsrechtecke für Server und Browser. Die Eingabe besteht aus einem begrenzten Richtungsvektor und den Aktionen Rennen und Springen. Nach 350 ms ohne Eingabe stoppt der Server die horizontale Bewegung. Er sendet kompakte Positionslisten unabhängig von Profilen. Der Browser simuliert die lokale Bewegung voraus und glättet Abweichungen sowie fremde Bewegungen. Die Kameraposition bleibt lokal. Die Felder vx, vz und vy folgen dem Sitzindex im Bewegungspaket. Die Simulation unterteilt Zeitschritte auf höchstens 1/120 s und merkt sich Sprungeingaben für 135 ms. Eine neue Positionsmeldung ersetzt die vorherige Korrektur.

**Mimik** in world.js nutzt öffentliche Hinweise, Diskussionsbeiträge, Reaktionen und aufgedeckte Stimmen. Ein lokaler AnalyserNode in voice.js misst bei aktiviertem Sprachchat den Audiopegel vorhandener Streams. Es gibt keine zusätzlichen Sprachpakete und keine Speicherung der Messwerte. Beim Abschalten werden die Messknoten getrennt.

**mansion.js** baut den Raum einmal auf, fasst wiederholte Geometrien zusammen und steuert Eingaben, Kamerakollision, die Flügeltür und Stationen. Die Spielfiguren nutzen das bisherige Modell aus **world.js**. Die Wohnung ist eine eigene Szenengruppe und während der Partie ausgeblendet.

Die Dauer des Showdowns entsteht aus der tatsächlichen Stimmenverteilung. Bei Wahlende überträgt der Server die Stimmzuordnungen gemeinsam. Der Browser spielt sie nacheinander ab. Der Server sendet die Rolle des gewählten Spielers erst in der Entscheidungsphase und die Identität des Impostors als allgemeines Ergebnis erst bei einem Sieg. Bei der Revanche fällt der Weg durch die Mansion weg.
**locker.js** hält eine lokale Anprobe getrennt vom gespeicherten Profil. Die 208-Pixel-Vorschauen liegen in previews.json. Der Server liefert statt des vollständigen Modulkatalogs nur gemeinsame Konstanten, eigene Freischaltungen sowie Modellnummern für sichtbare Mitspieler. **rules.js** prüft Besitz und Slots und migriert alte Looks inklusive benannter Sets. Die ID-Zuordnung liegt in **party.js**. Die durchgehende Ansicht in der Lobby verwendet Pointer Lock und gibt die Maus bei Phasenwechsel, Eingabefokus und Dialogen frei.

**rules.js** berechnet Kistenpools und Belohnungen. Eine fortlaufende Nummer pro Profil schützt vor wiederholten Öffnungsanfragen. Das Ergebnis wird vor der Animation in SQLite geschrieben. Der Supabase-Abgleich läuft wie bisher asynchron. Rollen, Züge und Stimmen liegen im Arbeitsspeicher einer Instanz. Die neue Verbindung findet ihren Platz über die Profil-ID. Lobbygesten, Reaktionen und Filmsequenzen orientieren sich an Serverzeitstempeln. Die Lösung wird dem Impostor erst nach der Entscheidung im Feld solution übertragen.
