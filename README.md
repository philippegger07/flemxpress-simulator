# FlemXpress Simulator

Betriebssimulation der Ropetaxi-Seilbahn FlemXpress in Flims (Graubünden): fünf Sektionen, sechs Stationen, 40 Stützen und 108 Kabinen auf echtem Gelände, in 3D im Browser.

Privates Projekt ohne Verbindung zum Betreiber oder zum Hersteller. Gästezahlen und Steuerung sind Annahmen. Die Ergebnisse sagen etwas über das Modell, nicht direkt über die echte Anlage.

## Starten

```
npm start
```

Dann http://localhost:8000 öffnen. Es braucht nur Python 3 für den kleinen Webserver, nichts muss gebaut werden.

Trackpad: zwei Finger wischen bewegt, spreizen zoomt, klicken und ziehen dreht. Ein Klick auf eine Kabine fährt mit.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `web/` | Die Seite. `engine.js` ist das Betriebsmodell und läuft auch in Node, `szene.js` die 3D-Ansicht, `index.html` die Oberfläche. |
| `daten/` | Technische Werte, Stützen und Stationen, Strecke, Längsprofil, Ergebnisse der Rechenläufe |
| `werkzeuge/` | Prüfungen und Variantenrechnungen in Node |
| `gelaende/` | Python-Skripte, die Gelände, Bilder und Wald erzeugen |

## Betriebslogik

- Stationen: Flims, 1 Foppa, 2 Startgels, 3 Segnes, 4 Nagens Sura, 5 Ils Cugns.
- Flims hat fünf Einstiegsplätze. Die ersten zwei führen zu 1 und 2, die anderen drei zu 3, 4 und 5. Das ist vor Ort beobachtet, eine schriftliche Quelle fehlt. Im Modell liegen alle fünf hintereinander am gleichen Gleis.
- Jede Gondel fährt direkt an ein einziges Ziel.
- Kabinen halten Abstand, warten an Weichen und stauen sich zurück. Ist kein Platz mehr in der Station, bleibt das Seil stehen.

## Störfälle

`sim.fall('weiche')` löst einen von 17 Störfällen aus (Liste `FAELLE` in `engine.js`). Mit `alltag: 1` treten sie zufällig auf. Häufigkeit und Dauer sind geschätzt. Mit `hilfe: true` löst das Personal Verklemmungen nach 20 Minuten von Hand.

## Ergebnis des Langzeitlaufs

7800 Betriebstage, davon 4800 (40 Winter) mit zufälligen Störfällen. Mittlere Wartezeit am Spitzentag 17.6 statt 5.9 Minuten, an Spitzentagen ohne schweren Fall 13.1, am normalen Wintertag 6.3 statt 2.2. Die Zahlen hängen von den geschätzten Häufigkeiten ab.

## Prüfungen und Rechenläufe

```
npm test                                # Abstände, Fahrzeiten, Kapazität
npm run fuzz                            # 44 zufällige Einstellungen, meldet lange Stillstände
npm run varianten                       # Varianten im Vergleich
node werkzeuge/fin.js spitze            # 10 Tage je Fall (auch winter, sommer)
node werkzeuge/saison.js 40 100 lauf.jsonl   # Langzeitlauf, etwa 2 Stunden, fortsetzbar
node werkzeuge/auswerten.js lauf.jsonl      # Langzeitlauf auswerten
node werkzeuge/stoerfaelle.js 100         # Varianten an Spitzentagen mit Störfällen, 12 Minuten
node werkzeuge/ergebnis-bauen.js        # Ergebnisse in die Seite übernehmen
node werkzeuge/screenshots.js           # braucht Playwright
```

| Grösse | Bekannt | Modell |
| --- | --- | --- |
| Flims bis Ils Cugns | 24 min | 23.4 min |
| Flims bis Foppa | 6.1 min | 5.8 min |
| Segnes bis Nagens Sura | 2.9 min | 3.8 min |
| Personen pro Stunde, Sektion 1 | 1500 | rund 1400, mit getrennten Einstiegsplätzen rund 1020 |

Bekannte Grenze: Bei 130 Prozent Andrang und 45 s Türzeit kann das Modell auch mit Rückstauschutz lange stehen bleiben. Nur mit `hilfe: true` löst das Personal Verklemmungen.

## Gelände neu erzeugen

Nur nötig, wenn sich Kartenausschnitt oder Bilder ändern. Braucht `numpy pillow rasterio pyproj`.

```
cd gelaende
python3 terr.py
python3 tex2.py winter=2025/3/S2C_32TNS_20250306_0_L2A sommer=2026/7/S2B_32TNS_20260724_0_L2A
python3 st.py
python3 prep.py
```

## Quellen

- Stützen und Stationen: Luftfahrthindernisse des BAZL über geo.admin.ch
- Höhenprofil: swisstopo
- Gelände: Terrain Tiles auf AWS (Mapzen)
- Bilder: enthält veränderte Copernicus-Sentinel-Daten, 6. März 2025 und 24. Juli 2026
- Technische Werte: Seilbahndatenbank, Bartholet, Betreiber. Einzelheiten in `daten/flemxpress_parameter.json`
- Gleise der Stationen: nach dem Schema in der Ropetaxi-Broschüre von Bartholet nachgezeichnet. Die Broschüre selbst liegt nicht bei.
- three.js r160, MIT-Lizenz
