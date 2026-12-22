# Suspect Party 0.2

## Neu in dieser Version

Die Umkleide bietet zusätzlich Panda- und Waschbärfell, die Disco-Pose und Winken. Bereits gespeicherte Outfits behalten ihre Auswahl. Bei der Abstimmung erscheint die Figur des Gastes, über dessen Antwort der Mauszeiger steht. Nach einer Runde tanzen die Sieger auf der Bühne. Bei mehreren Siegern wechselt die Ansicht automatisch.

Hotel Disco hat eine beleuchtete Tanzfläche mit Discokugeln. In der Korallenbucht bewegt sich das mittlere Hindernis zwischen zwei Pflanzengruppen. Im Mondlabor kreist es zwischen den Reaktoren. Die Verstecke erkennt man an den Beeren. Sobald der Server die Figur in einem Busch erkennt, steht am eigenen Namen „in Deckung“. Aus der Nähe kann der Jäger sie wieder sehen.

## Windows-Schnellstart

1. ZIP ganz entpacken und **Spielen.cmd** öffnen. Das Konsolenfenster bleibt während des Spiels geöffnet. Der Browser öffnet http://127.0.0.1:3210/ . Voraussetzung ist Node.js ab 22.13 mit integriertem SQLite. Die benötigten Bibliotheken und Schriften liegen bei.
2. Unter **Umkleide** einen Namen und ein Outfit wählen und speichern. Ziehen dreht die Figur.
3. **Lobby erstellen** wählen, Modus festlegen und den Raum öffnen. In der Lobby Karte und Zeit wählen. Eine Regeländerung setzt die Bereitschaft zurück.
4. Zum lokalen Ausprobieren **Link kopieren** wählen und in zwei weiteren Tabs öffnen. Dort jeweils **Als Gast spielen** anklicken. Gastprofile gelten für die Dauer des Tabs. Es gibt keine Bots. Für eine echte Deduktionsrunde getrennte Geräte benutzen.
5. Mindestens drei Teilnehmer klicken jeweils **Bereit**, auch der Host. Der Host startet. Bei laufender Partie kommen weitere Gäste als Zuschauer hinzu. Maximal zwölf Plätze einschließlich Zuschauern.

## Bedienung

| Taste | Aktion |
| --- | --- |
| WASD oder Pfeiltasten | Laufen |
| Leertaste / T | Springen / Tanzen |
| Enter / Esc | Chat öffnen / Eingabe verlassen |
| E | Schubsen, fangen, Säule aktivieren oder Störung beheben |
| R | Seitlichen Tunnel im Versteckspiel oder Verrätermodus nutzen |
| C | Im Verrätermodus zwischen Übersichtskamera und Verfolgerkamera wechseln |
| M | Auf der roten Mitte einmal pro Verräterrunde eine Abstimmung starten |
| Q / F | Als Verräter sabotieren / nächsten Gast in Reichweite ausschalten |

Im Versteckspiel verdecken die Büsche den Aufenthaltsort vor dem Jäger, bis er nahe herankommt. Der Jäger hat acht Sekunden Startverzögerung. In der Arena bewegt sich die Plattform und schrumpft. Spring über den pinken Balken und stoße andere mit E vom Rand. Das Hotel bietet Sprungfelder, die Insel Strömungen und das Labor seitlichen Schub.

Im Chat können lebende Teilnehmer nach der Eingabe diskutieren. In Gesprächsrunden gewinnt bei Stimmengleichheit die geheime Seite. Eine Runde bringt 15 XP, ein Sieg 35 XP. Alle 100 XP steigt das Level. Im Freundemenü die ID des anderen Spielers eintragen. Nach Annahme der Anfrage sind in der Lobby Einladungen über das Freundemenü möglich.

## Betrieb über das Internet

Die lokale Adresse ist nur auf demselben Gerät erreichbar. Für andere Geräte die Anwendung zentral hosten. Der Einladungslink verwendet die aufgerufene Adresse.

Das Dockerfile ist für einen einzelnen Node-Dienst mit dauerhaftem Speicher vorbereitet. Im Projektordner mit Docker ausführen.

```sh
docker build -t suspect-party .
docker run -d --name suspect-party --restart unless-stopped -p 127.0.0.1:3210:3210 -v suspect-data:/data suspect-party
```

Auf einem Hosting-Dienst alternativ das Dockerfile als Build verwenden, einen persistenten Datenträger unter /data einhängen und den HTTP-Port 3210 oder die gesetzte Variable PORT veröffentlichen. Der HTTPS-Proxy muss den ursprünglichen Host-Header und WebSocket-Upgrades weiterleiten. Den Dienst durchgehend auf einer Instanz betreiben. Ein Neustart trennt aktive Räume. Profile bleiben auf dem Datenträger. Ein eigener Computer wird beim externen Betrieb nur als Spielgerät benötigt.

Ohne Container startet `node server.js` auf Loopback. HOST, PORT und DATA_DIR ändern Adresse, Port und Datenpfad. `node test.js` startet auf Port 34371 eine separate Testinstanz mit temporärer Datenbank. Die Dauer hängt von der ausgelosten Roulette-Folge ab.

## Stand der Spielversion

Desktop-Browser mit WebGL 2 und Tastatur. Drei Karten, neun auswählbare Modi, deutscher Fragenpool und Textchat. Die 3D-Modelle entstehen im Code. Profile sind an den lokalen Browserschlüssel gebunden. Wer die Websitedaten löscht, verliert den Zugang zum Profil. In der Lobby bleibt ein unterbrochener Platz 45 Sekunden reserviert. Bei laufenden Runden laufen die Timer weiter. Sprachchat, Kontowiederherstellung, Moderationsoberfläche und Mehrserverbetrieb fehlen. Für einen offenen Publikumsbetrieb stehen Betriebserprobung und Missbrauchstests aus.

Die Lizenzen von Three.js und ws stehen im jeweiligen Paketordner. Die Schriftlizenzen für Lilita One und Nunito liegen im Hauptordner.

## Tests

Die mitgelieferten Tests starten jeweils eine separate Spielinstanz. Sie verwenden ein temporäres Profilverzeichnis.

- `node test.js` prüft den durchgehenden Spielablauf, Roulette, Wiederverbindung und die Übertragung an zwölf Clients.
- `node round-tests.js` prüft auf Port 34375 parallel alternative Rundenausgänge, Zuschauerrechte, ungültige Eingaben, Spezialaktionen und Verstecke.

## Testumfang

- Drei getrennte Chrome-Profile spielten über die Oberfläche alle neun Modi bis zum Ergebnis. Die Konsole meldete im vollständigen Durchlauf keine JavaScript- oder WebGL-Fehler. Bei allen fünf Gesprächsmodi blieb eine begonnene Eingabe erhalten, während ein anderer Spieler seine Antwort abschickte. Die Roulette-Serie endete nach Wortspiel, Chaos Arena und Zahlenchaos mit der Siegerehrung.
- Die WebSocket-Tests prüften zusätzlich die richtige und falsche letzte Wortchance, Enttarnung und Gleichstand, geheime Antworten, doppelte Eingaben und Stimmen, unzulässige Zahlen, Zuschauerrechte und die Punktevergabe. Undercover lief dabei auch mit sechs Spielern und zwei Mitgliedern der Minderheit.
- Die Bewegungsprüfungen umfassten Schubsen, Abklingzeit, Ausscheiden, Startvorsprung der Versteckten, Fangen, Entkommen, verdeckte Positionen, Wiederauftauchen, Tunnel, Kamera, Sabotage, Reparatur und den Sieg durch vier aktivierte Stationen. Host-Wechsel und Wiederverbindung wurden ebenfalls geprüft.
- Kurzmessung aus dem entpackten Paket bei 1280 × 800 in der Arena mit zwölf Spielern. Ein Chrome-Client zeichnete alle Figuren, elf weitere Clients waren per WebSocket verbunden. Über vier Sekunden wurden 59,94 Bilder und rund 15 Positionsupdates je Sekunde gemessen. 95 Prozent der Bildabstände lagen bei höchstens 18 ms. RX 550, Internetlatenz und Dauerlast wurden nicht gezielt gemessen.
- Die Windows-Startdatei, das Docker-Image und öffentliches Hosting wurden nicht in einem vollständigen End-to-End-Test geprüft. Der Node-Server lief aus einem frisch entpackten Testarchiv.
