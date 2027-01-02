# Blekinge Golf

A 3D golf game for the browser, on models of real courses in the south of Sweden. It is inspired by Leader Board on the Commodore 64.

**[Play it now](https://osbe.github.io/golf/)**, on a computer or a phone. There is nothing to install and no account to make.

Have you played one of the courses for real? Then you can also [make a film of your round](#film-your-own-round).

![The tee of the 16th at Carlskrona, with the sea along the right side](docs/carlskrona-16.jpg)

## What is in it

- **Eleven courses** built from open map data. Eight are in Blekinge: Nicklastorp, Trummenäs, Carlskrona, Sölvesborg, Ronneby, both courses at Karlshamn, and Olofström. The neighbours are Möre in Småland and the two courses at Araslöv in Skåne.
- **A swing in one or two presses.** Hold for power and let go. On Amateur and Professional, press again to hit the ball straight. You can also draw, fade, and hit it high or low.
- **Three levels**, with short lessons for each. They show what is new on the level, and tell you what went wrong and by how many metres.
- **Six computer players**, each with their own strengths and their own swing.
- **Many ways to play**: stroke play, match play, skins, tournaments with a gallery, a tour over all eight Blekinge courses, and an away match against Småland.
- **Online with friends**, up to 30 in a game. Everyone plays when it suits them, and you see how the others did on a hole when you have finished it yourself. Then you can watch their shots. There is also a new tour every month.
- **Your rounds**, with scorecards, statistics and replays. Begin a round on the computer and finish it on the phone.
- **Works without a connection** after the first start, and can be installed as an app. In English and Swedish.

<p>
  <img src="docs/phone-menu.jpg" width="32%" alt="The first page on a phone: single player, multiplayer and Learn to play">
  <img src="docs/phone-courses.jpg" width="32%" alt="The list of courses">
  <img src="docs/phone-lesson.jpg" width="32%" alt="A lesson about wind from the side">
</p>

[How to play](docs/playing.md) has the controls and all the rules.

## Playing online

Playing alone, against the computer or on one device needs no server. Online games, friends, monthly tours and linked devices do, and anyone can run one. The game has no server of its own: open an invitation from a friend, or add the address of a server under Multiplayer.

Each browser works out its own shots and tells its own scores, so play with people you trust. Whoever runs a server can see your name and your IP address.

## Film your own round

![A picture from a film: the golfer on the tee of the 4th at Ronneby](docs/film.jpg)

Film your round is a program of its own in this repository. You show on a map where each ball lay when you played one of the courses, and it makes a film of your round, up to 4K, with cameras as on television. You need not play the game to use it.

It runs on your own computer, and your round stays there. It needs Node 22 or newer, Google Chrome, [ffmpeg](https://ffmpeg.org) and a graphics card. The program is one file, which you can put anywhere:

```bash
curl -fO https://osbe.github.io/golf/film/golf-film.mjs
node golf-film.mjs
```

A page opens where you place the balls and ask for the film. A whole round in the best quality takes hours, so make a quick preview first. You can close the page while the film is made.

The page is also at **https://osbe.github.io/golf/film/**. There you can mark each shot on your phone while you play, with the GPS if you like, and the computer at home films each hole as it is ready. [The guide](film/README.md) has the rest.

## Plan your own round

**https://osbe.github.io/golf/plan/** tells you which clubs to hit on each hole of one of the courses, before you play it for real. You write how far you hit your clubs, and a twin of you plays the course thousands of times and finds a safe and a bold way to the green. [The guide](plan/README.md) says how it works.

## Run the game yourself

There is no build step. Serve the folder, and open http://localhost:8000 in a browser with WebGL:

```bash
python3 -m http.server 8000
```

To try online play as well, start the game together with a server. This needs Node 22 or newer:

```bash
npm install --prefix server && node tools/play.js
```

## Run a server for your friends

The server is small, and runs on a Raspberry Pi. It keeps the games and passes on the shots, while the game itself still comes from GitHub Pages. `DATA` is the folder where everything is saved:

```bash
npm ci --omit=dev --prefix server
NAME="Our server" PASSWORD="a long password" DATA="$HOME/golf-data" node server/server.js
```

It listens on port 8000. Put it behind a web server with https and set `PROXY=1`, as the game can't reach a server without https. Then give your friends the address and the password. The address opens the game, which offers to connect.

There is also an image, `ghcr.io/osbe/golf`, and a Helm chart, `oci://ghcr.io/osbe/charts/golf`. [Hosting](docs/hosting.md) tells more, and all the settings are at the top of `server/server.js`.

## How it is built

Plain JavaScript and [three.js](https://threejs.org), without a framework. The server is Node with one package, `ws`.

| Folder | What is in it |
| --- | --- |
| `js`, `css`, `index.html` | The game |
| `server` | The server for online play |
| `film` | Film your round, which shares the folder `js` with the game |
| `test` | The tests, also in a real browser. GitHub runs them on every push |
| `tools` | Building courses from map data, and making a release |
| `helm` | The chart for running the server in Kubernetes |
| `docs` | The guides below |

- [How to play](docs/playing.md): controls, levels, games and tours
- [The courses](docs/courses.md): what they are built from, and how real they are
- [How it is built](docs/developing.md): how the code fits together, and what each file does
- [What moves with what](docs/changing.md): what else to change when you change something
- [The tests](docs/testing.md): what each one checks
- [Hosting](docs/hosting.md): releases, servers and backup
- [Research a new course](docs/new-course.md): from the name of a club to a course that can be played
- [Building a course](tools/README.md) from open data
- [Film your round](film/README.md): how to make a film of a round you have played, and how the program works

The courses are unofficial models, not made by or with the clubs.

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
