# Suspect Party 2.0

Gemeinsam spielen mit 3 bis 12 Personen. Diese Version erweitert das bestehende Spiel um einen begehbaren Warteraum, sechs zusätzliche Karten, Quiz, Turniere, Konten und ein kostenloses Sammelsystem. Details stehen in [GDD.md](GDD.md), [ARCHITEKTUR.md](ARCHITEKTUR.md) und [TESTS.md](TESTS.md).

## In fünf Schritten zur ersten Runde

1. ZIP vollständig entpacken. Unter Windows **Spielen.cmd** öffnen und das Fenster offen lassen. Voraussetzung sind Node.js ab 22.13 und ein aktueller Browser mit WebGL 2. Die ZIP enthält die Laufzeitbibliotheken. Alternativ im Spielordner `node server.js` ausführen und [lokal spielen](http://127.0.0.1:3210/).
2. Optional unter **Konto** das aktuelle Gastprofil registrieren. Der Name darf 3–20 Zeichen aus A–Z, a–z, 0–9 und _ enthalten. Das Passwort braucht 10–128 Zeichen. Ein Login wechselt zum bestehenden Konto. Vor einem Gerätewechsel die bisherige Sitzung beenden. Beide Geräte müssen denselben Server verwenden. Es gibt keine Passwortwiederherstellung.
3. **Lobby erstellen** und öffentlich oder privat wählen. **Link kopieren** oder den Raumcode teilen. Eine Adresse mit 127.0.0.1 funktioniert nur auf demselben Computer. Lokal kannst du den Link in zwei weiteren Tabs öffnen und dort jeweils **Als Gast spielen** wählen. Keine Bots. Für geheime Rollen eignen sich getrennte Geräte.
4. Über **Terminal** Karten, Modi, Regeln, Themen und Turnierplan wählen und **Übernehmen** drücken. Für einen schnellen Einstieg **Vorlagen → Classic** wählen. Eine Änderung setzt die Bereitschaft zurück. Mitspieler können für eine Kombination aus Karte und Modus stimmen.
5. Mindestens drei Teilnehmer einschließlich des mitspielenden Hosts klicken **Bereit**. Der Host startet. Spätere Gäste schauen bis zur nächsten Lobby zu. Zuschauer zählen zum Platzlimit. Nach Abschluss gibt es XP und eine kostenlose Kiste pro regulär beendeter Runde.

## Steuerung

| Taste | Aktion |
| --- | --- |
| WASD oder Pfeile | Laufen |
| Leertaste / T / G | Springen, tanzen oder Emote-Rad öffnen |
| E | In der Lobby nahegelegene Station benutzen. Im Spiel schubsen, fangen, Säule aktivieren oder reparieren |
| R | Tunnel im Versteckspiel oder Verrätermodus verwenden |
| C / M | Im Verrätermodus Kamera wechseln oder in der roten Mitte eine Abstimmung starten |
| Q / F | Als Verräter sabotieren oder Ziel in Reichweite ausschalten |
| Enter / Esc | Chat öffnen oder Eingabe verlassen |

Die Umkleidefigur lässt sich durch Ziehen drehen. Auf Mobilgeräten gibt es Touch-Steuerung und eine einklappbare Lobbyansicht. Bei langsamer Grafik zunächst **Niedrig** wählen, Schatten ausschalten und Renderauflösung reduzieren. Bei fehlendem WebGL 2 Grafikbeschleunigung und Treiber prüfen. Bei Verbindungsfehlern Serverfenster, Adresse und WebSocket-Weiterleitung kontrollieren.

Freunde über ihre Spieler-ID hinzufügen und nach Annahme der Anfrage in die Lobby einladen. Sprachchat startet erst durch Aktivierung und Mikrofonfreigabe. Lokal oder per HTTPS verwenden. Der direkte WebRTC-Verbindungsaufbau kann zwischen unterschiedlichen Netzwerken scheitern. Ein Relay ist nicht eingerichtet. Der Server speichert keinen Ton.

## Vorhandene Spielstände

Vor dem Update den alten Server beenden und den gesamten Ordner `data` sichern. Beim lokalen Umzug den gesicherten Ordner neben die neue server.js kopieren, ohne bestehende Daten zu überschreiben. Alternativ `DATA_DIR` auf das vorhandene Verzeichnis setzen. Für einen bisherigen Gast dieselbe Browseradresse und dasselbe Browserprofil verwenden. Die Registrierung übernimmt diesen Gast. Ein Wechsel zu Supabase übernimmt eine vorhandene SQLite-Datei nicht automatisch.

## GitHub und Render

Das entpackte Projekt mit package.json im Stammverzeichnis des Dienstes verwenden. Bei einem bestehenden Repository die Quelldateien aktualisieren und die vorhandene Git-Historie behalten. Weder data noch .env, Zugangsschlüssel, ZIP oder node_modules einchecken. Vor dem Veröffentlichen `git status` prüfen. Im frischen Checkout zuerst `npm install` ausführen.

Für einen Node-Webdienst **eine Instanz** verwenden. Build-Befehl `npm install --omit=dev`, Startbefehl `npm start`, Node-Version ab 22.13. Render stellt PORT bereit. Bei Bedarf HOST auf `0.0.0.0` setzen. HTTPS und WebSocket-Upgrades mit unverändertem Hostnamen weiterleiten. Nur eine der folgenden Speicherarten verwenden.

### Render Free mit externer Datenbank

Der [lokale Speicher eines kostenlosen Render-Webdienstes](https://render.com/docs/free) ist flüchtig. Für dauerhafte Konten zuerst den externen Speicher einrichten.

1. In Supabase ein Projekt erstellen. Im SQL Editor den Inhalt von [supabase.sql](supabase.sql) ausführen. Die Tabelle party_profiles muss über die Data API verfügbar sein. Der Zugriff für anonyme Nutzer und Browserkonten bleibt gesperrt.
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

- Begriffe basieren teilweise auf [Emojibase von Miles Johnson](https://github.com/milesj/emojibase), Paket emojibase-data 18.0.0, und Unicode CLDR. Siehe emojibase-data-LICENSE.txt und Unicode-LICENSE.txt.
- Länderangaben stammen aus [Countries von mledoze](https://github.com/mledoze/countries), Paket world-countries 5.1.0. Die abgeleiteten Datenbanken terms.json und geo.json sind in bearbeitbarer Form unter der [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) enthalten. Siehe world-countries-LICENSE.txt. Die Daten sind ein statischer Stand.
- Schriften Lilita One und Nunito sowie die Laufzeitbibliotheken Three.js und ws enthalten ihre jeweiligen Lizenzen. Die Spielmodelle und Karten entstehen im Code. Das Quiz benutzt Text, keine Serienbilder oder Ausschnitte.
