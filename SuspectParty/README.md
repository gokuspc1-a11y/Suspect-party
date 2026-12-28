# Suspect Party 6.0 – The Double Trouble Update

Wählt zwischen Impostor und Double Question. Ein Browser pro Person, 1 bis 12 Gäste in der Mansion, mindestens 3 Personen zum Spielen. [Spielregeln](GDD.md) · [Technik](ARCHITEKTUR.md) · [Abnahmetests](TESTS.md)

## Die erste Partie

1. ZIP vollständig entpacken. Node.js ab 22.13 und einen Browser mit WebGL 2 verwenden. In Windows **Spielen.cmd** starten und das Fenster offen lassen. Alternativ im entpackten Ordner `npm start` ausführen und [lokal spielen](http://127.0.0.1:3210/). Die ZIP enthält bereits die benötigten Laufzeitdateien.
2. Im **Spind** eine Kategorie und eine Kachel wählen. Die Figur durch Ziehen drehen. Der Haken zeigt die gespeicherte Auswahl, der goldene Rahmen die Anprobe. Über **Sets & Spielername** die Kombination benennen und **Ausrüsten & speichern** drücken. Noir und seine Einzelteile sind kostenlos. Der Spind zeigt ausschließlich eigene Gegenstände. Unter Tiere & Rassen gibt es eine freie Farbwahl für die Hauskatze. Andere Rassen haben eigene Fellzeichnungen. Ein Stern im Emote-Rad zeigt das bevorzugte Emote. Zurücksetzen verwirft die Anprobe.
3. Einen Raum erstellen und den Link oder den sechsstelligen Code teilen. 127.0.0.1 funktioniert nur auf demselben Rechner. Für einen lokalen Versuch getrennte Browserprofile verwenden. Für eine private Rollenverteilung bekommt jede Person ihren eigenen Bildschirm.
4. Der Host öffnet **Modus & Regeln**, wählt Impostor oder Double Question und bestätigt mit **Übernehmen**. Der Host wählt ein Thema oder lässt **Alle** für eine zufällige Kategorie stehen. Alle Anwesenden inklusive Host klicken **Bereit**. Der Host startet. Über das Menü oben links lässt sich die Lobby vollständig ein- und ausklappen.
5. Bei Double Question beantworten alle gleichzeitig ihre eigene Frage. Bei Impostor die Rollenkarte privat lesen. Im eigenen Zug ein Hinweiswort eingeben. Nach der Diskussion auf dem Smartphone einen Namen mit Hinweis auswählen. Am PC geht das über die Figur, das Namensschild oder die Spielerliste. Erst mit Bestätigen wird die Stimme gezählt. Auch Überspringen ist möglich. Der Host entscheidet nach dem Finale über Revanche oder Rückkehr in die Lobby.

Für Sprachchat Mikrofon nur bei Bedarf freigeben. Direkte WebRTC-Verbindungen erfordern localhost oder HTTPS und können bei restriktiven Netzwerken scheitern. Es gibt keinen Relay-Server. Das Textspiel funktioniert unabhängig davon. Bei geringer Bildrate die Grafikoptionen reduzieren.

## Double Question und Sonderregeln

Der Host stellt unter **Modus & Regeln** das Thema und den Zeitpunkt der Rollenanzeige ein. Die 400 deutschen Paare sind nach Themen sortiert. **Eigenes Paar hinzufügen** legt bis zu 50 Paare für die aktuelle Lobby an. Nach dem Speichern ist **Eigene** ausgewählt. Wer die Fragen schreibt, kennt beide Texte. Welche Frage die Mehrheit bekommt, wird ausgelost.

Nach Abgabe aller aktiven Spieler oder Ablauf der Zeit erscheinen die Mehrheitsfrage und alle abgegebenen Antworten. Die **Detektivtafel** zeigt während der Diskussion den Verlauf der Partie. Bei Gleichstand oder Enthaltung der Mehrheit folgt ein neues Paar. Der Host kann die Antwortzeit unter **Chaos** verkürzen und für Abgewählte sechs Sekunden **Letzte Worte** per Text oder freigegebenem Mikrofon einschalten. **Highlights & Tafel** im Ergebnis zeigt die Abstimmungen. **Revanche** startet mit den verbundenen Spielern.

## Requisiten und Trainingsbereich

Im **Spind** eine **Requisite** und unter **Abgang** einen Effekt auswählen. **Ausrüsten & speichern** sichert die Kombination. Die Inspektion läuft während der Anprobe automatisch. Mausrad oder zwei Finger ändern den Zoom.

In der Villa zieht Q die Requisite oder steckt sie weg. I startet die Inspektion. F benutzt sie. Die Schaltflächen am rechten Rand funktionieren auch per Touch. An der linken Wand befindet sich Darts, rechts der Basketballkorb und neben dem Atelier eine Zielscheibe. Geh mit ausgerüsteter Requisite in Reichweite, richte die Figur durch Laufen aus und drücke F. Der Server vergibt je nach Richtung bis zu zehn Trainingspunkte. Diese Punkte gelten für die Lobby.

Bei aktivierter Finalszene wählt der Server unter den verbliebenen verbundenen Spielern mit ausgerüsteter Requisite eine Person aus. Die Szene beginnt nach der Auszählung und den optionalen letzten Worten.

## In der Mansion

Mit WASD oder den Pfeiltasten relativ zur Kamera laufen. Shift beschleunigt, kurzes Antippen der Leertaste ergibt einen kleinen Sprung, Gedrückthalten einen hohen. Wer kurz vor dem Aufsetzen erneut drückt, springt direkt weiter. Ein Klick in die freie Spielfläche aktiviert die Maussteuerung. Mit der Maus horizontal und vertikal umsehen, mit dem Mausrad zoomen. Esc gibt den Mauszeiger frei. Bei fehlender Browserunterstützung die Kamera durch Ziehen drehen. Unter Kamera lassen sich Empfindlichkeit, Sichtfeld und die Lautstärken für Musik, Effekte und Sprachchat einstellen. „Ruhige Kamera“ schaltet die Sichtfelderweiterung beim Rennen aus und vermeidet Kameraschwenks zwischen Hinweisgebern. Auf großen Desktop-Fenstern öffnet Enter den Lobbychat. Escape beendet die Texteingabe oder schließt einen Dialog.

In der Nähe von Sofa, Atelier, Grammophon, Schatztruhe oder Pokalen **E** drücken oder den eingeblendeten Knopf antippen. Auf dem Sofa erneut E zum Aufstehen drücken. Auf kleinen Bildschirmen das Menü einklappen, damit der Joystick und die Aktionstasten sichtbar sind. Zum Rennen den Stick weit auslenken. Die Kamera lässt sich mit einer Wischbewegung drehen und mit zwei Fingern zoomen.

Sobald der Host startet, öffnet sich die Tür zum Salon automatisch. Nach der Abstimmung folgt bei knappen Ergebnissen ein Kamerawechsel zwischen den Hauptverdächtigen. **Stimmen ansehen** zeigt im Ergebnis die letzte Wahl. Die Revanche beginnt am Tisch. **Zur Lobby** bringt alle wieder in die Mansion.

In der Lobby öffnet G oder die Emotes-Taste das Rad. In der Diskussion kannst du alle vier Sekunden kurz auf die Beiträge reagieren. Nach einem Verbindungsabbruch bleibt dein Platz 45 Sekunden reserviert. Öffne das Spiel mit demselben Browserprofil. Die Spieluhr läuft weiter. Bei zwei verpassten Zügen greift weiterhin die Inaktivitätsregel. Nach ausdrücklichem Verlassen, einem Serverneustart oder Wechsel zu einem anderen Gastprofil ist keine Rückkehr in die laufende Partie möglich.

## Spind und Belohnungen

Unter **Sets & Spielername** benennst du bis zu fünf Kombinationen. Ein Klick auf den Namen rüstet das Set aus. Über Ändern übernimmst du es in die Vorschau, über Ausrüsten & speichern bestätigst du die Bearbeitung. Weitere Vorlagen aus älteren Profilen bleiben im Archiv verfügbar.

Jede abgeschlossene Partie bringt eine Kiste. Ein korrekter Tipp als Zivilist bringt zusätzlich eine Standardkiste, jeder Levelaufstieg eine Tierkiste. Volle Kistenpools geben Gold. Gold wird gesammelt und angezeigt. Es gibt keinen Shop. Bei der ersten Anmeldung im Update erhält jedes Profil einmalig eine Tierkiste.

## Vorhandene Spielstände

Vor dem Update den alten Server beenden und den gesamten Ordner `data` sichern. Beim lokalen Umzug den gesicherten Ordner neben die neue server.js kopieren, ohne bestehende Daten zu überschreiben. Alternativ `DATA_DIR` auf das vorhandene Verzeichnis setzen. Für einen bisherigen Gast dieselbe Browseradresse und dasselbe Browserprofil verwenden. Die Registrierung übernimmt diesen Gast. Ein Wechsel zu Supabase übernimmt eine vorhandene SQLite-Datei nicht automatisch.

## Veröffentlichung über GitHub und Render

Für das Update müssen auch **previews.json**, **wild.css** und **wild-tests.js** im Projekt liegen. previews.json enthält die Modellbilder, die der Server einzeln bereitstellt. Die neuen Profildaten sind Teil des bisherigen JSON-Felds. Die alten Kistentypen behalten ihre Indizes und werden als Standard, Atelier und Royal geführt.

Für eine bestehende 3.x-Installation bleiben die Tabelle `public.party_profiles`, die bisherigen Zugangsdaten und die Profilstruktur erhalten. Bei funktionierender Supabase-Anbindung ist kein SQL-Update nötig. Vor dem Wechsel eine Sicherung anlegen. Laufende Räume enden beim Neustart.

1. Im bestehenden GitHub-Checkout einen Branch anlegen, etwa mit `git switch -c update/double-trouble-60`. Die neuen Quellen in das bisherige Dienstverzeichnis kopieren. Die alte .git-Struktur und lokale Profildaten behalten.
2. Die Spielquellen einschließlich JSON-Dateien aktualisieren. Keine lokale Datenbank und keine Geheimnisse ins Repository legen.
3. Im Projektordner `npm install` und `npm test` ausführen. Mit `git status --short` und `git diff` die Änderungen kontrollieren, die gewünschten Dateien mit `git add` vormerken und die Auswahl mit `git diff --cached --stat` prüfen.
4. Mit `git commit -m "Suspect Party 6.0 – The Double Trouble Update"` und `git push -u origin update/double-trouble-60` veröffentlichen. Auf GitHub den Pull Request in den mit Render verbundenen Branch übernehmen.
5. In Render den bisherigen Dienst, das Stammverzeichnis, die Datenbankvariablen und den verbundenen Branch prüfen. Je nach Einstellung startet der [Deploy](https://render.com/docs/deploys) automatisch oder über **Manual Deploy → Deploy latest commit**. Den folgenden Abschnitt zur Speicherung vor dem ersten Deploy beachten.
6. Im Browser die öffentliche HTTPS-Adresse öffnen und ein bekanntes Testprofil samt Inventar prüfen. Einen Raum per Link und Code mit zwei weiteren Profilen betreten und bis zur Revanche durchspielen. Bei Problemen den vorherigen Commit erneut ausliefern und vor einem Datenimport die Ursache untersuchen.

Das entpackte Projekt mit package.json im Stammverzeichnis des Dienstes verwenden. Bei einem bestehenden Repository die Quelldateien aktualisieren und die vorhandene Git-Historie behalten. Weder data noch .env, Zugangsschlüssel, ZIP oder node_modules einchecken. Vor dem Veröffentlichen `git status` prüfen. Im frischen Checkout zuerst `npm install` ausführen.

Für einen Node-Webdienst **eine Instanz** verwenden. Build-Befehl `npm install --omit=dev`, Startbefehl `npm start`, Node-Version ab 22.13. Render stellt PORT bereit. Bei Bedarf HOST auf `0.0.0.0` setzen. HTTPS und WebSocket-Upgrades mit unverändertem Hostnamen weiterleiten. Nur eine der folgenden Speicherarten verwenden.

### Render Free mit externer Datenbank

Der [lokale Speicher eines kostenlosen Render-Webdienstes](https://render.com/docs/free) ist flüchtig. Für dauerhafte Konten zuerst den externen Speicher einrichten.

1. Nur für eine neue Installation in Supabase ein Projekt erstellen. Im SQL Editor den Inhalt von [supabase.sql](supabase.sql) ausführen. Die Tabelle party_profiles muss über die Data API verfügbar sein. Der Zugriff für anonyme Nutzer und Browserkonten bleibt gesperrt.
2. Unter den Projekteinstellungen die Projekt-URL und einen [serverseitigen Secret Key](https://supabase.com/docs/guides/getting-started/api-keys) entnehmen. Auch ein bestehender service_role-Schlüssel wird unterstützt.
3. Im Render-Webdienst unter Environment **PARTY_SUPABASE_URL** auf die HTTPS-Projekt-URL und **PARTY_SUPABASE_SECRET** auf den geheimen Schlüssel setzen. Nur im Serverdienst hinterlegen. Niemals im Browsercode oder Repository speichern.
4. Deployen und Logs prüfen. Ein Testkonto anlegen, Kiste öffnen, im Supabase Table Editor nur das Vorhandensein der Zeile kontrollieren. Danach den Dienst neu starten, erneut anmelden und Inventar vergleichen. Fehlermeldungen wie „Remote save pending“ vor einer Produktivfreigabe beheben.

Beim Start lädt der Server die Profile. Änderungen werden im Hintergrund geschrieben. Noch nicht bestätigte Änderungen können bei einem harten Abbruch verloren gehen. Aktive Räume und Meldungen werden im Cloud-Modus nicht dauerhaft gespeichert. Die Einrichtung ist auf kleine private Spielgruppen ausgelegt.

### SQLite mit dauerhaftem Datenträger

Beide PARTY_SUPABASE-Variablen weglassen. Einen [persistenten Datenträger](https://render.com/docs/disks) unter /data einhängen und DATA_DIR auf /data setzen. Lokal lautet der Standardpfad data/party.db. Backups der Datenbank schützen, sie enthält Sitzungsdaten und Passworthashes.

Alternativ mit Docker im Projektverzeichnis ausführen.

```sh
docker build -t suspect-party .
docker run -d --name suspect-party --restart unless-stopped -p 127.0.0.1:3210:3210 -v suspect-data:/data suspect-party
```

## Daten und Lizenzen

Die deutschen Begriffe liegen in words.json. Der Spielserver liefert diese Datei nicht als Webressource aus. Die Schriften Lilita One und Nunito sowie die Bibliotheken Three.js und ws enthalten ihre jeweiligen Lizenzen. Raum, Figuren und Kleidung werden im Code modelliert. Musik und Effekte entstehen mit Web Audio.

## Wechsel von 5.0

Alle Programmdateien einschließlich atelier.js, questions.json, previews.json und paw.wav gemeinsam aktualisieren. Den bisherigen Datenordner und die Umgebungsvariablen behalten. Vor dem Neustart laufende Partien beenden, da Räume im Arbeitsspeicher liegen. Anschließend die Seite in allen Browsern neu laden. Keine SQL-Migration erforderlich.
