# How it is built

## Run it

There is no build step. Serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. You need a browser with WebGL.

To play over the internet, or to try multiplayer in two browser windows, use the server instead (Node 22 or newer; the Pi runs 26). One of the windows has to be private, as a browser can only be one player in each game:

```bash
cd server && npm install && npm start
```

Its settings are at the top of `server/server.js`.

## How the code fits together

There is no build step and no framework. `index.html` loads every file in order, and each file adds its part to one shared object, `G`. A file may use what the files before it have added as soon as it loads. What comes later it can only use once the game is running.

1. **The world**: `course`, `site` and `courses` make a hole that can be asked what lies at a spot and how high it is. `physics` flies a ball over it. These need no browser, so the tests and the computer's players run them on their own.
2. **The picture**: `scene`, `golfer` and `crowd` draw the hole with three.js.
3. **The round**: `words` to `start` are the game itself. What changes while you play, and more than one of them uses, is in `G.play`. `game.js` moves a shot from one phase to the next: aim, back, down, flight, rest.
4. **What is saved and shared**: `book` keeps the rounds in the browser. `net`, `league`, `link` and `club` talk to the server, which has one file for each kind of thing.

Each browser works out its own shots and sends the finished ones, so nothing is worked out twice.

### The files

- `js/course.js`: what every hole shares: surfaces, the grid of heights and where the flag goes
- `js/site.js`: how a hole is cut from a real site, the list of courses, and `G.need`, which fetches a course when it is needed
- `js/courses.js`: every course in short (name, pars, index and lengths), for the menus and the scorecard. Built by `node tools/courses.js`
- `js/nicklastorp.js`: the Nicklastorp data, built by the scripts in `tools`
- `js/trummenas.js`: the Trummenäs data, built the same way
- `js/carlskrona.js`: the Carlskrona data, built the same way
- `js/solvesborg.js`, `js/ronneby.js`, `js/karlshamngamla.js`, `js/karlshamnnya.js`, `js/olofstrom.js` and `js/more.js`: the data for the other courses, built the same way
- `js/rivals.js`: the computer's six players and what they are good at
- `js/physics.js`: clubs, ball flight, bounce, roll, and the computer player
- `js/crowd.js`: the gallery at a tournament: where people stand, and what they do
- `js/field.js`: the computer's players in a tournament, played beside the game in a web worker
- `js/book.js`: saved rounds and statistics
- `js/pace.js`: how sharp the picture can be on this machine
- `js/net.js`: the connection to the multiplayer server
- `js/link.js`: linked devices: what to send, and what to take from the others
- `js/club.js`: the clubhouse: compares everyone's scores with par, and tells the server your name if you want it shown
- `js/qr.js`: draws the QR code for linking a device
- `js/league.js`: monthly tours: what to send, what the server said last, and who leads
- `server/server.js`: the multiplayer server. It serves the game, creates and joins games, passes scores on and saves the games, each in a file, for 14 days after the last stroke
- `server/tours.js`: the monthly tours on the server, each in a file
- `server/club.js`: the numbers for the clubhouse, in one file
- `server/visits.js`: counts visits, and `server/visits.html` shows them to the owner
- `server/devices.js`: the rounds of linked devices, in one file for each player, and the codes that link them
- `js/replay.js`: which cameras a replay uses, and where they stand
- `js/scene.js`: land, grass, sea, sky, light and mist, trees, birds, flag and divots
- `js/golfer.js`: the golfer and the swing
- The pages and the round, loaded in this order:
  - `js/words.js`: how distances and scores are written, the levels and kinds of game, and what the player has chosen. Also `G.play`, with everything that changes during a game and that more than one of these files uses
  - `js/view.js`: the camera, the map, the panels round the edge and the shape of a shot
  - `js/tour.js`: tournaments, the Blekinge Tour, the away match and monthly tours
  - `js/cards.js`: the scorecard
  - `js/game.js`: turns, the swing, the replay, keys and touches
  - `js/online.js`: the waiting room, and friends' shots and scores
  - `js/menu.js`: the menu pages, the first page and the course behind them
  - `js/stats.js`: your rounds, the clubhouse, and installing the game
  - `js/devices.js`: the page for linked devices
  - `js/teach.js`: the three lessons for someone new
  - `js/start.js`: starts the game, finds new versions, and draws every picture
- `js/sound.js`: makes the sounds of voices, ball and ground, in code. Open `test/sounds.html` to hear every sound
- `js/clips.js`: recordings of strokes, applause and the ball in the cup, loaded when the first round begins
- `js/audio.js`: plays them, and makes the wind, sea and birds
- `js/util.js`: shared maths
- `js/lang.js`: the game in English or Swedish
- `js/sv.js`: the Swedish texts
- `js/three.js`: three.js 0.149.0, unchanged
- `sw.js`: saves the game on the device and starts it without a connection

Saved rounds know their course by its place in `G.COURSES`, so add new courses at the end of the list in `tools/courses.js`, and run it. Do that also when a course file has changed. Eighteen Islands, the first course, is no longer played, but its name and pars stay in the list so that old rounds still show.

**Visits.** `server/visits.js` counts who is playing right now, only in memory, and visitors, rounds begun and finished, the sites people came from, and how often a limit stopped someone. It also counts different players in a week and a month: the browser keeps the day of its last visit in `golf-seen` and says only whether it is new this week, this month or ever. The list of today's players is only in memory. It saves one line of totals a day for a year, and nothing that tells who it was. The owner sees them on a page with a secret link. This writes the link, on the Pi:

```bash
sudo kubectl -n production exec deploy/golf -- node server/visits.js
```

Anyone with the link can see the page. For a new link, remove `visits-key.txt` in the server's data folder and restart the server.

**Grafana.** With `METRICS=9100` the server also answers on that port, at `/metrics`, with numbers that Prometheus or VictoriaMetrics can collect. The Helm chart turns it on. It has no lock, so it is not in the ingress.

**Load.** `node tools/load.js 200` lets 200 players play online against a server on your own computer, and shows how quick it is. The server takes 300 connected players at most, see `LIMIT` in `server/server.js`.

**Languages.** English stands in the code and in `index.html`, and is the key to the Swedish in `js/sv.js`. Write a text as `tr('Next')` or ``tr`Hole ${n} at ${name}` ``, and add `"Hole {} at {}": "Hål {} på {}"`. `node test/swedish.js` lists texts without Swedish, and Swedish that is no longer used. The language is read when the page loads, so changing it reloads the page. The server answers in English, and the page translates.

**Saved files.** `sw.js` saves each version whole, by its number, and takes the list of files from `index.html` and the style sheets. Each file there has a mark of what is in it, as in `game.js?v=3f9a12c4`, so a new version fetches only the files that have changed and copies the rest from the version before. A file that is fetched later, such as a course, is named with `<link rel="later">`, and `G.file` gives its address. The server lets browsers keep a file for ever only when the mark is right. The start page is always asked for from the server first. On localhost all files are, so you see your changes at once.

**Browser rules.** The server tells browsers to run and fetch only the game's own files (`rules` in `server/server.js`). So a script, picture or address from another site doesn't work until it is added there, and neither do `onclick="..."` in HTML, `eval` and `blob:` addresses. The script inside `index.html` is allowed by its hash, which the server works out by itself. On the public address browsers are also told to use only https for 30 days, which counts for everything on the same host name.

**New versions.** An open game asks the server now and then, and after a lost connection, which version it has. If there is a new one, the page reloads by itself on the first page of the menu, or on the way to the next hole, where the round goes on. It never happens in the middle of a hole. For a while, players with the old and the new version can be in the same online game, so what they send each other and the saved rounds must work with the version before.

## How a ball flies and rolls

The ball flies under gravity, drag, spin and wind. Bounce, roll and lost distance depend on the surface: tee, fairway, green, fringe, first cut, rough, heavy rough, woods, path or bunker. Roughly how far a ball that is hit pure runs after landing on flat ground:

| Surface | Driver | 7 iron |
| --- | --- | --- |
| Path | 44 m | 12 m |
| Green | 21 m | 3 m |
| Fairway | 20 m | 5 m |
| First cut | 10 m | 2 m |
| Rough | 5 m | 2 m |
| Heavy rough | 2 m | 1 m |
| Bunker | 0 m | 0 m |

A pure strike with an iron or a wedge off the tee, the fairway or the fringe puts more spin on the ball. On the green a full wedge then hops forward and spins back, about two metres, and more on a green that slopes towards you. Off the snap line, or out of the rough, it doesn't.

The values are in `G.SURF` in `js/course.js`, with path and woods in `js/site.js`.

A ball in the water costs one stroke and is dropped where it last crossed land.

## Release a new version

Everything that is pushed to `main` goes live by itself, once the tests have passed on GitHub. So work on a branch, and:

1. When a file in `js` or `css` has changed, raise the version. This also gives each file its new mark, and `node test/version.js` fails if you forget:

   ```bash
   node tools/version.js
   ```

2. Run the tests below.
3. Merge to `main` and push. A few minutes later `api/hello` on the server shows the new number, and open games change to it by themselves.

## Test

```bash
npm ci --prefix server && npm ci --prefix test && node test/browser.js
```

This plays the real game in the installed Google Chrome, in a minute or two: from the menu to the tee, a swing, a reload in the middle of a hole, a putt that drops, the next hole, a phone, a start without a connection, an online game between two browsers, every page of the menu, the lessons, and the game in Swedish. Add a comma-separated list of parts to run only those. Any error in the page fails it. Give it a folder to get pictures. GitHub runs all the tests here on every push, and also starts the finished container (`test/image.sh`).

```bash
node test/sim.js 3 1
```

This prints the club distances and plays every hole three times with the computer player. The last number is the course, from 1 (Nicklastorp) to 9 (Möre). "bad 0" on the last line means that every tee and bunker is where it should be.

```bash
node test/pace.js
```

This tries the control of the picture's sharpness on make-believe computers, fast, slow and uneven.

```bash
node test/sound.js
```

This makes every sound and checks that it is clean. How they sound is for your ears: open `test/sounds.html`.

```bash
node test/shot.js
```

This packs shots the way they are sent to friends, and checks that they arrive intact.

```bash
node test/green.js
```

This checks that putts go as far as the meter says, and that long shots don't run away on the greens.

```bash
node test/tour.js
```

This checks the points and the order of a Blekinge Tour.

```bash
node test/net.js
```

This plays a short game against the multiplayer server, and checks its limits.

```bash
node test/month.js
```

This plays a monthly tour against the server, over a change of month and with a lost connection.

```bash
node test/visits.js
```

This checks that visits are counted without anything that tells who it was, and that only the owner's link shows them.

```bash
node test/link.js
```

This links pretend devices through a real server, moves rounds between them, and tries wrong codes and bad data.

```bash
node test/club.js
```

This checks what the clubhouse counts, and that names only show when they should.

```bash
node test/version.js && node test/courses.js
```

These check that every file has the right mark, and that the short list of courses is up to date.

## Hosting

Every push to `main` is tested and released by GitHub: an image, `ghcr.io/osbe/golf`, and a Helm chart, `oci://ghcr.io/osbe/charts/golf`, for ordinary computers and the Raspberry Pi. The version is 1, the number from `index.html` and the number of the build, such as 1.51.7. Flux can follow the chart and install new versions by itself. Games in progress are saved, and the players connect again after a few seconds.

The chart in `helm/golf` runs the server without admin rights, with files it can only read except for the saved games, and without access to the rest of the network. It expects Traefik, and a certificate in the secret named in `values.yaml`. The limits per address only work if Traefik passes on the visitor's real address.

## Backup

Every night at 03:20 the Pi copies everything the server has saved, online games, monthly tours, linked devices and the Clubhouse, to one file on the network disk (`server/backup.sh`, set up in `helm/golf`). The latest 30 are kept. To see how it went, or to make a copy right away:

```bash
kubectl -n production get cronjob,job
kubectl -n production create job --from=cronjob/golf-backup golf-backup-now && kubectl -n production logs -f job/golf-backup-now
```

`api/health` on the server says how many hours old the latest good copy is, so that a check from outside can warn when the backup, or the whole server, has stopped.

To restore, stop the server (`kubectl -n production scale deploy/golf --replicas=0`), empty the folder of the volume `golf-games` on the Pi, unpack the copy there with `tar -xzf`, and start it again with `--replicas=1`. The files must belong to user 1000.
