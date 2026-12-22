# Suspect Party 2.0 · Prüfbericht

Lokale Prüfung unter Windows mit Node.js 22.24.0, WebSocket-Clients und automatisiertem Chrome. Die drei enthaltenen Serverprüfungen einzeln aus dem entpackten Projektordner oder mit npm test starten. Ports 34375 und die in test.js und party-tests.js konfigurierten Testports müssen frei sein. Die Tests starten separate lokale Server mit Testdaten. Die von Node 22 ausgegebene Warnung zum experimentellen SQLite-Modul ließ die Tests weiterlaufen.

## Wiederholbare Serverprüfungen

| Prüfung | Beobachtung |
| --- | --- |
| node test.js | Einzelrunden und Party Roulette mit Wechsel der Spiele abgeschlossen. Rollenprüfungen, Host-Wechsel und Wiederverbindung bestanden. Zwölf Verbindungen erhielten rund 15 Positionsupdates pro Sekunde. |
| node round-tests.js | Für alle fünf Gesprächsmodi wurden Entlarvung und Gleichstand geprüft. Zuschauer konnten keine gültigen Antworten abgeben. Arena mit Schubsen, Abklingzeit und Ausscheiden, Versteckspiel mit Fangen, verdeckten Koordinaten und Tunnel sowie Verräter mit Kamera, Sabotage, Reparatur und vier Stationen bestanden. |
| Spezialfelder in round-tests.js | In neun separaten Räumen wurden die jeweiligen Felder betreten und die Auswirkungen auf Höhe oder Position geprüft. In der Geistervilla wurden Eintritt und Rückkehr kontrolliert. |
| node party-tests.js | Registrierung, falsches Passwort, Serverneustart und Login über eine neue Verbindung bestanden. Gespeicherte Ausrüstung, Outfit, Vorlage und eigene Inhalte blieben erhalten. Ein fremdes Teil wurde beim Ausrüsten verworfen. |
| Sammlung und Inhalte | 240 unterschiedliche Inventar-IDs vor Erschöpfung des Pools. Alle Vorlagen ergaben gültige Modusfolgen. 5.501 unterschiedliche primäre Kartentexte je Sprache beim Durchlaufen der vier Stapel. 50 Serien mit Aliasen und jeweils drei Hinweisen in drei Sprachen. |
| Import und Turnier | 500 künstliche Testeinträge und ein Duplikat über die Schnittstelle importiert. 500 neue Einträge nach Neustart vorhanden. Sechs Clients, zwei Dreierteams, zwei feste Runden, eigene Figur und eigenes Wort. Gestaffelte Punkte, alternative Schreibweise, geheime Minderheit, Kisten, Statistik und Podium bestanden. |

Beim parallelen Start zusätzlicher Kartenräume lief ein Arena-Test einmal in eine Zeitüberschreitung. Der Test legt nun die Beitrittsreihenfolge fest, stoppt die Figuren vor dem Schubsen und startet die Kartenprüfungen in einer zweiten Gruppe. Der anschließende Durchlauf hat den Schubser und das Ausscheiden bestätigt.

## Weitere lokale Prüfungen während der Entwicklung

- Drei isolierte Browserclients spielten die neun bisherigen Modi über die Oberfläche. Die Kartenauswahl wechselte über alle neun Karten. Die 3D-Laufmodi wurden exemplarisch auf einzelnen Karten gespielt. Kein vollständiger Durchlauf aller Kombinationen von Modus, Karte und Regelwert.
- Im weiteren Browserlauf wurden Registrierung, Kiste mit Überspringen, Anprobe mehrerer Teile, Emote-Belegung, eigene Vorlage, Raumcode, Beitritt, Sprung, Bereitschaft und das Anime-Quiz mit früher richtiger Antwort getestet. Die Ergebnisansicht meldete Royal. Im Touch-Browser mit 390 × 844 Pixeln wurden das Seitenpanel und die Bewegungstaste bedient. Namensschilder wurden in Aufnahmen von Lobby und Arena geprüft.
- Zwei simulierte Mikrofone mit Browserfreigabe. Ein eingehender WebRTC-Audiotrack wurde erkannt. Keine echten Mikrofone und keine Qualitätsmessung des Tons.
- Supabase-Anbindung mit lokal nachgebildeter REST-Schnittstelle geprüft. Aufeinanderfolgende Änderungen, Wiederherstellung und Zugangsdaten funktionierten im Test. Es wurde kein externes Projekt beschrieben.
- Entpacktes Paket, Chrome im Headless-Modus, 1.280 × 800 Pixel, ein sichtbarer Spielclient und elf WebSocket-Clients in Chaos Arena. Über vier Sekunden rund 60 Browser-Bildcallbacks pro Sekunde, 95. Perzentil des Bildabstands 18,1 ms und 15 Positionsupdates pro Sekunde. Die Messung erfasst requestAnimationFrame und keine garantierte GPU-Leistung.

## Offene Punkte und Grenzen

1. **Figuren und Tänze.** Der Lieferumfang enthält 50 Anime-Titel. Die 500 synthetischen Testdatensätze sind keine spielbare Anime-Figurenbibliothek. Die Figurenoption braucht freigegebenes Material des Hosts. Für den genannten lizenzierten Tanz lag keine Animationsdatei vor. Kein Fortnite-Import oder Retargeting enthalten.
2. **Umfang der Inhalte.** Pro Sprache gibt es 1.578 Begriffe, 1.578 Fragepaare, 1.578 Skalenfragen und 767 geografische Aussagen mit Gegenvarianten. Fragepaare und Skalen verwenden wiederkehrende Satzmuster mit verschiedenen Begriffen. Die Zählung belegt unterschiedliche Texte, keine vollständige redaktionelle Einzelprüfung. Die Wortpaare für Undercover stammen aus derselben Kategorie und können unterschiedlich nah verwandt sein. Der Wiederholungsschutz gilt pro Raum und Modus bis zur Erschöpfung des gewählten Stapels.
3. **Lokalisierung und Optik.** Die eingebauten Kartentexte sind dreisprachig. Teile der Oberfläche, Statusmeldungen, Spielhinweise und Gegenstandsnamen sind weiterhin deutsch. 240 Sammelobjekte umfassen auch Farben und Varianten gemeinsamer Modelle und Bewegungen. Einzelne Kombinationen können sich optisch überschneiden. Getestet wurden Stichproben der Ausrüstung. Die Karten verwenden gemeinsame Grundgeometrie und teils wiederkehrende Mechaniken.
4. **Betrieb.** Kein Live-Deployment auf GitHub, Render oder Supabase. Keine Messung auf einer RX 550, auf einem echten Mobilgerät oder unter realer Internetlast. Die Sprachverbindung nutzt kein Relay. Moderationsmeldungen haben keine eigene Verwaltungsansicht. Eine anhaltende Trennung beim Rundenwechsel kann die Serie vorzeitig beenden. Weitere Grenzen und Hinweise zu Backups stehen in README.md und ARCHITEKTUR.md.
