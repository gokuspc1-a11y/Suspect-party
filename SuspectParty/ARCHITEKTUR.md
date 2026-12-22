# Suspect Party 2.0 · Architektur und Änderungen seit 0.2

## Spiellaufzeit

- **server.js** bedient eine feste Liste öffentlicher Dateien und WebSockets am selben Port. Räume, Zeit, Zufall, Teamverteilung, Punkte, Kollisionen, Bewegung, Interaktionsreichweiten, Inventar und Rollen liegen auf dem Server. Die Simulation läuft mit 30 Schritten pro Sekunde, Positionsnachrichten in Lobby und Laufmodi mit 15 Hz. Der Browser schickt Absichten. Antworten werden zur Abstimmung sichtbar, Rollen zur Auswertung. Im Versteckspiel filtert der Server für den Jäger verdeckte Positionen.
- **shared.js** enthält Modus- und Kartenmetadaten, Hindernisse, Plattformpositionen und Arenaformeln. **world.js** erzeugt Katzen, Rig, Accessoires, Schauplätze und Animationen mit Three.js. Das Namensschild nutzt die animierte Kopfposition, Kameraprojektion und CSS-Abmessungen des Canvas. Renderauflösung und Schatten sind separat wählbar. Die Kartenbilder map0.jpg bis map8.jpg sind gerenderte Übersichten.
- **ui.js**, **expansion.js**, **index.html**, **style.css** und **update.css** steuern die Menüs, Terminal, HUD, Touch-Steuerung und Tastatur. **locale.js** übersetzt Menüpunkte auf dem Client. Die Inhaltsauswahl erfolgt unabhängig davon auf dem Server. **voice.js** verbindet teilnehmende Browser über WebRTC, der Spielserver vermittelt Signale. Direkte Verbindungen können Netzwerkinformationen zwischen Teilnehmern offenlegen. Kein externer STUN- oder TURN-Dienst.
- **party.js** beschreibt Vorlagen, Kategorien, Belohnungen und Freischaltungen. Die numerischen IDs verweisen auf Kategorie und Variante. Für Erweiterungen vorhandene IDs und Modusnummern beibehalten, damit ältere Profile kompatibel bleiben. **rules.js** begrenzt Eingaben, kontrolliert Besitz, zieht Kisteninhalte und plant Runden.
- **deck.js** lädt terms.json und geo.json und erzeugt die spielbaren Karten in drei Sprachen. **anime.js** enthält die 50 Titel mit Aliasen und Hinweisen. content.js ist der frühere Katalog aus 0.2 und wird für die neue Auswahl nicht benötigt.

## Runden und Verbindungen

Von der Lobby geht es je nach Modus in die Eingabe, das Quiz oder die 3D-Runde. Auf die Eingabe folgen Abstimmung und eventuell ein letzter Rateversuch. Der Verrätermodus kann nach einer Abstimmung fortgesetzt werden. Das Ergebnis vergibt einmalig XP und eine Kiste. Serien gehen dann zur nächsten Runde oder zum Podium. Abgeschlossene Einzelrunden bleiben in den Profilstatistiken erhalten.

Das Verbindungsprofil wird über ein zufälliges Sitzungstoken im Browser wiedererkannt. Der Client versucht bei einer Unterbrechung einen Wiederbeitritt. Ein getrennter Lobbyplatz bleibt bis zu 45 Sekunden reserviert. Der Host wechselt zur nächsten verbundenen Person. Räume sind flüchtig. Bei einem Serverneustart müssen die Spieler eine neue Lobby bilden.

## Speicherung und Betrieb

Node.js 22.13+ mit integriertem SQLite. Standardmäßig liegt party.db im Verzeichnis DATA_DIR oder data. profiles speichert Spielstände einschließlich Inventar und Sitzungstoken. accounts verknüpft Benutzernamen mit Spieler-IDs und individuellen Salzen sowie scrypt-Ableitungen (N = 131072, r = 8, p = 1). reports erfasst Absender, Ziel, Text und Zeitpunkt. Der Server prüft Herkunft von Browser-Verbindungen, Nachrichtenrate, Größen, Eingaben, Rollen und Berechtigungen. Das ersetzt keine unabhängige Sicherheitsprüfung.

Bei konfiguriertem Supabase-Zugang initialisiert **cloud.js** einen SQLite-Arbeitsspeicher aus party_profiles. Geschrieben wird über die REST-Schnittstelle mit serverseitigen Zugangsdaten. Die Warteschlange fasst Änderungen je Profil zusammen und versucht fehlgeschlagene Schreibvorgänge erneut. SIGTERM löst das Leeren der Warteschlange aus. Es gibt keine automatische Migration, keine Mehrinstanz-Synchronisierung und keine dauerhafte Cloud-Speicherung der Meldungen. Bei Erreichbarkeitsproblemen beim Start wird der Dienst nicht mit leeren Ersatzprofilen gestartet.

Vor einem breiten öffentlichen Betrieb bleiben Lasttests über das Internet, Prüfung der Zugriffsregeln, Backup und Wiederherstellung, Moderationsablauf, Löschkonzept und Kontowiederherstellung offen. Datenbanken, Tokens und Secret Keys vertraulich behandeln. Einrichtung und Tests stehen in [README.md](README.md) und [TESTS.md](TESTS.md).
