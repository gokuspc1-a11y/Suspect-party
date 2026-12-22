# Architektur

Ein Node-Prozess liefert die statischen Dateien und verwaltet die Räume über WebSockets. Die Verbindung authentifiziert sich mit einem zufälligen, dauerhaft im Browser hinterlegten Schlüssel. Der Server trennt die öffentliche Spieler-ID vom Zugangsschlüssel. Profile, Freundschaften und Fortschritt liegen in SQLite. Aktive Räume leben im Arbeitsspeicher. Ein Server-Neustart beendet Partien.

Der Server bestimmt Rollen, Zeitfenster, Kollisionen, Reichweiten, Stimmen und Punkte. Jeder Empfänger erhält eine eigene Ansicht. Private Texte verlassen den Server nur für den jeweiligen Spieler. Antworten erscheinen nach Ende der Eingabe. Eingaben bestehen aus Aktionen und Bewegungsrichtungen. Der Client interpoliert die autoritativen Positionen. Gemeinsame Geometrieparameter verbinden Physik und Darstellung.

Three.js erzeugt die Figuren aus wiederverwendbaren Meshes. Eine feste Simulationsrate entkoppelt das Spiel von der Bildrate. Ein reduzierter Grafikmodus begrenzt die Auflösung und schaltet Schattenkarten ab. Web Audio erzeugt die Tonfolgen lokal.

Für den Betrieb ist eine einzelne Instanz mit persistentem Datenträger und WebSocket-fähigem HTTPS-Proxy vorgesehen. Horizontale Skalierung würde Raumzuordnung und einen gemeinsamen Profildienst erfordern.
