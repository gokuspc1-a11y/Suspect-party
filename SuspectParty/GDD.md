# Suspect Party 2.0 · Spielregeln

Die Katzen treffen sich zuerst in einer frei begehbaren Lobby. Der Raumcode steht im Seitenpanel. Terminal, Spiegel, Tanzfläche, Sofa, Parkour und zwei Automaten sind über E erreichbar. Am ersten Automaten zehn Sekunden lang Sterne antippen, am zweiten auf Grün reagieren. Die Minispiele vergüten keine Kisten.

## Was wird gespielt?

| Modus | Aufgabe und Wertung |
| --- | --- |
| Das geheime Wort | Ein kurzes Indiz geben. Wer kein Wort erhält, blufft. Die ertappte Person kann sich durch Erraten des Wortes retten. |
| Die falsche Frage | Eine Minderheit erhält eine andere Frage. Nach dem Aufdecken der Hauptfrage verdächtige Antworten erkennen. |
| Zahlenchaos | Von 0 bis 10 antworten. Die geheime Seite kennt nur die Skala. |
| Undercover | Zwei Begriffe aus einer Kategorie. Eine Person aus der kleineren Gruppe entlarven. |
| Wer lügt? | Den eigenen Fakt umschreiben. Die geheime Seite hat eine falsche Aussage. |
| Chaos Arena | Dem Rotor ausweichen und Mitspieler von der schrumpfenden Plattform schieben. Wer am Ende noch steht, gewinnt. |
| Versteckspiel | Der Jäger wartet acht Sekunden. Büsche verdecken Gäste bis auf kurze Distanz. Gefangene scheiden aus. |
| Verräter | Die Crew aktiviert vier Stationen oder entlarvt die Gegenseite. Die Verräter können sabotieren und angreifen. Bei Zeitablauf gewinnt die geheime Seite. |
| Party Roulette | Zufallsfolge aus aktiven Einzelmodi. Voreingestellt sind drei Runden. |
| Anime-Quiz | Drei gestaffelte Hinweise, je nach Zeitpunkt der richtigen Antwort 3, 2 oder 1 Punkte. Jede Person kann bis zum ersten Treffer weiterraten. |
| Turnier | 1–100 Runden, einzeln oder in zwei zufällig ausgeglichenen Teams. Modusfolge antippen, offene Plätze werden ausgelost. |

In den fünf Gesprächsmodi genügt die eindeutige relative Mehrheit der abgegebenen Stimmen für einen Verdächtigen. Bei Gleichstand gewinnt die geheime Seite. Unter **Regeln → Imposter → Geheim** lost der Server für die fünf Gesprächsmodi und Verräter zu Beginn jeder Runde erneut aus. Die Obergrenze ist die kleinere Zahl aus fünf und der größtmöglichen Minderheit. Bei drei oder vier Personen gibt es immer eine geheime Rolle. Feste Werte werden auf die Obergrenze begrenzt. Arena und Quiz kommen ohne geheime Rollen aus, das Versteckspiel hat genau einen Jäger.

Im Turnier zählt jeder reguläre Sieg einen Punkt, beim Quiz zählen die erreichten Sterne. Das Podium zeigt Punkte und Rundensiege. Im Teamspiel werden die Punkte pro Team addiert. Bei Gleichstand teilen sich die Führenden den Sieg. Vor der Folgerunde werden getrennte Verbindungen entfernt. Sind weniger als drei Personen oder nur noch Angehörige eines Teams verbunden, endet die Serie mit der bisherigen Wertung.

## Karten

Hotel Disco, Korallenbucht und Mondlabor bleiben erhalten. Neu sind Neo Tokyo mit seitlichem Schub, Geistervilla mit zwei verborgenen Kammern, Aquapark mit Rutschenmotiv und beweglichen Plattformen, Chaosschule mit Sprungfeldern, Midnight Mall mit Förderimpuls und Ninjadorf mit Sprungfeldern. Für die Räume der Villa auf ein Spezialfeld treten und zum Verlassen zur inneren Wand laufen. Die Spezialfelder sind in den Laufmodi bei aktivierten Fähigkeiten nutzbar. Die Arena hat eigene Plattformregeln. In den Gesprächsmodi liegt der Fokus auf der Figur und den Antworten.

## Terminal

- **Regeln** steuert 3–12 Plätze, Tempo von 50 bis 175 Prozent, 15–300 Sekunden Rundendauer, 10–180 Sekunden Abstimmung, Spezialfähigkeiten, geheime Rollen und den Moduspool.
- **Vorlagen** enthält Classic, Hardcore, Chaos, Speed Party, Mystery und Custom. Zum Bearbeiten eine gespeicherte Vorlage laden, ändern und unter gleichem Namen speichern. Bis zu 20 eigene Vorlagen sind möglich. Anschließend auf Übernehmen klicken.
- **Themen** trennt die gemeinsame Kartensprache von der lokalen Menüsprache. Die Themenauswahl ist optional und lässt mehrere Gruppen zu. Sie gilt für Wörter, Undercover, Fragen und Zahlen. Fakten nutzen die Welt-Datenbank. Bei leerem Kartensatz die Filter lockern.
- **Eigene Inhalte** nimmt Wörter, Wortpaare für Undercover, Fragepaare und Skalenfragen auf. Danach unter Themen die Quelle Eigene oder Gemischt setzen. Die Texte bleiben in der eingegebenen Sprache.
- **Anime-Quiz** hat eine separate Auswahl für Titel, Figuren oder Gemischt. 50 Serien haben drei Hinweise in jeder Sprache und Namensvarianten. Figuren stammen aus dem eigenen freigegebenen Kartensatz des Hosts. Für die Figurenoption zuerst Karten hinzufügen.

### Figuren importieren

Im Terminal **Eigene Inhalte → Figur** auswählen. Eigenes Material einzeln oder als UTF-8-JSON mit höchstens 1.000 Einträgen pro Profil und unter 950 kB je Datei laden. Die erste Angabe in names ist die Lösung, weitere durch Komma getrennte Angaben sind Alternativen. level ist 1, 2 oder 3. Pro Eintrag genau drei unterschiedliche Hinweise mit je höchstens 90 Zeichen angeben. Bereits vorhandene Namen und Aliasse werden beim Import übersprungen.

```json
[
  {
    "names": "Mochi, Mochi Cat",
    "level": 1,
    "hints": [
      "Ich lege am Wochenende im Hotel Disco auf.",
      "Meine Kopfhörer haben Platz für zwei spitze Ohren.",
      "Mein Name ist auch der Name eines japanischen Reiskuchens."
    ]
  }
]
```

## Belohnungen

Eine abgeschlossene Runde bringt 15 XP bei Niederlage oder 35 XP bei Sieg. Alle 100 XP steigt das Level. Niederlagen bringen Basic, gewöhnliche Siege Deluxe, Siege in geheimer Rolle und Quiztreffer beim ersten Hinweis Royal. Die Kistenansicht zeigt die Chancen je Seltenheit. Bereits erhaltene Stücke fallen aus dem Pool. Bei ausgeschöpfter Stufe verteilt sich deren Gewicht proportional auf die übrigen. Ein vollständiges Inventar verbraucht keine weitere Kiste.

240 Einträge in 24 Kategorien umfassen Modelle, Farbvarianten, Effekte, Profilgestaltung und Animationen. Gesperrte Teile mit ◇ können anprobiert werden. Bis zu zwölf Outfits lassen sich unter einem Namen speichern. Frisur und Haarfarbe sind getrennt. Der Anime-Filter enthält eigenständige Designs. Im Emote-Rad erst einen Platz, dann eine freigeschaltete Bewegung wählen. Titel werden unter anderem für Modussiege, zehn Tänze und zehn gesammelte Teile freigeschaltet. Es gibt keine Kaufoptionen oder spielerischen Vorteile durch Ausrüstung.
