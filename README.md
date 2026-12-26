# Blekinge Golf

A 3D golf game for the browser, inspired by Leader Board on the Commodore 64. Play it at https://osbe.duckdns.org/golf/.

![The tee of the 16th at Carlskrona, with the sea along the right side](docs/carlskrona-16.jpg)

- **Nine real courses**, built from open map data: Nicklastorp, Trummenäs, Carlskrona, Sölvesborg, Ronneby, both courses at Karlshamn, and Olofström in Blekinge, with Möre as a neighbour in Småland.
- **A swing** made of backswing, power and snap.
- **Alone or together**: against six computer players, on one screen, or online with friends.
- **Tournaments**, a tour over all the courses, and a new tour with friends every month.
- **Works anywhere**: on a computer or a phone, installed as an app, and without a connection.

## Run it yourself

There is no build step. Serve the folder, and open http://localhost:8000:

```bash
python3 -m http.server 8000
```

Online play needs the game's own server, see [How it is built](docs/developing.md#run-it).

## Read more

- [How to play](docs/playing.md): controls, levels, games and tours
- [The courses](docs/courses.md): what they are built from, and how real they are
- [How it is built](docs/developing.md): how the code fits together, tests, releases, hosting and backup
- [Building a course](tools/README.md) from open data

## Licence

The code is under the [MIT licence](LICENSE). The map data in the course files, three.js, the fonts and the recordings keep their own licences, listed below.

## Data credits

- Map shapes © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [ODbL](https://opendatacommons.org/licenses/odbl/). The shapes in the course files, such as `js/nicklastorp.js`, are derived from it and stay under the ODbL.
- [Overture Maps Foundation](https://overturemaps.org)
- Height contours: Topografisk webbkarta © Lantmäteriet, CC BY 4.0, changed into a smooth surface
- Copernicus DEM GLO-30: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved
- Mapzen Terrain Tiles, hosted on AWS
- [three.js](https://threejs.org), MIT licence, and the fonts Barlow and Barlow Condensed, SIL Open Font License in `fonts/OFL.txt`
- Strokes, applause and the ball in the cup: recordings by Scottrex05, zolopher, yukon456, MioMeg, inbeeld, fluctuating_frequency, mattheos, MaoDin204, craigsmith and kywr on [Freesound](https://freesound.org), and by Sandermotions and Thore on [Wikimedia Commons](https://commons.wikimedia.org). All are CC0 or public domain. `js/clips.js` has a link to each
- High Resolution Canopy Height Maps by Meta and World Resources Institute, CC BY 4.0
