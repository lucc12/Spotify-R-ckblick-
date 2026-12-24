# Metallify

*engrave ur Tracks*

Dein Wochen- und Monatsrückblick für Spotify als Sammelkarten aus Metall.

## So funktioniert es

- **App** (`app/`): läuft über GitHub Pages, ohne eigenen Server.
- **Tracker** (`tracker/`): eine GitHub Action holt mehrmals pro Stunde die letzten 50 Songs.
- **Daten**: liegen verschlüsselt im Zweig `daten`. Ohne den Schlüssel auf deinem Gerät kann sie niemand lesen. Sichtbar ist nur, wie viele Personen verbunden sind und wann sich etwas ändert.
- **Bilder auf den Karten**: Cover aus dem Cover Art Archive, sonst freie Fotos von Wikimedia Commons mit Nachweis. Spotify verbietet das Bearbeiten seiner Bilder, deshalb steht das Künstlerfoto von dort unverändert neben der Karte. Eigene Fotos bleiben auf dem Gerät.

## Einrichten

1. Unter *Settings → Pages* als Quelle **GitHub Actions** wählen.
2. Unter *Actions → App veröffentlichen* auf **Run workflow** tippen.
3. Die App öffnen und auf **Mit Spotify verbinden** tippen. Sie führt durch den Rest.

Jede weitere Person muss im Spotify-Entwicklerbereich unter *User Management* eingetragen sein. Mehr als fünf erlaubt Spotify nicht.

## Alles von früher

Spotify gibt über die Schnittstelle nur die letzten 50 Songs heraus, dazu Ranglisten der letzten zwölf Monate ohne Play-Zahlen. Den kompletten Verlauf gibt es als Datenexport. Die App liest ihn ein und packt ihn verschlüsselt in eine Datei `alt.bin`, die im Zweig `daten` für alle Geräte liegt.

## Gut zu wissen

- Spotify beendet jede Anmeldung nach sechs Monaten. Die App erinnert rechtzeitig daran.
- Wer mehr als 50 Songs hört, während der Tracker ausfällt, verliert die ältesten davon.
- Das Secret `TRESOR` nie ändern, sonst müssen sich alle neu verbinden.
- Person entfernen: *Actions → Person verbinden*, dort den Namen eintragen.

Tests laufen mit `node --test`. Enthält three.js (MIT), [Mediabunny](https://github.com/Vanilagy/mediabunny) für die Story-Videos (MPL 2.0, samt AAC-Kodierer, Lizenzen in `app/lib`) sowie die Schriften Barlow Condensed und Hanken Grotesk (SIL OFL).
