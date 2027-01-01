# How it is built

## Run it

There is no build step. Serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. You need a browser with WebGL.

To play over the internet, or to try multiplayer in two browser windows, start the game together with a server (Node 22 or newer; the Pi runs 26). One of the windows has to be private, as a browser can only be one player in each game:

```bash
npm install --prefix server && node tools/play.js
```

The settings of the server are at the top of `server/server.js`. The server itself, `npm start` in `server`, does not hand out the game, only a page that leads to it.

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
- `js/solvesborg.js`, `js/ronneby.js`, `js/karlshamngamla.js`, `js/karlshamnnya.js`, `js/olofstrom.js`, `js/more.js`, `js/araslovnorra.js` and `js/araslovsodra.js`: the data for the other courses, built the same way
- `js/rivals.js`: the computer's six players and what they are good at
- `js/physics.js`: clubs, ball flight, bounce, roll, and the computer player
- `js/crowd.js`: the gallery at a tournament: where people stand, and what they do
- `js/field.js`: the computer's players in a tournament, played beside the game in a web worker
- `js/book.js`: saved rounds and statistics
- `js/pace.js`: how sharp the picture can be on this machine
- `js/net.js`: the connection to the multiplayer server
- `js/link.js`: linked devices: what to send, and what to take from the others
- `js/friends.js`: the player on this server, friends and invitations: what the player does, and what the server says
- `js/push.js`: notifications on this device: turns them on and off in the browser, and tells the server where to send them. `sw.js` shows them
- `js/club.js`: the clubhouse: compares everyone's scores with par, and tells the server your name if you want it shown
- `js/qr.js`: draws the QR code for linking a device
- `js/league.js`: monthly tours: what to send, what the server said last, and who leads
- `server/server.js`: the multiplayer server. It creates and joins games, passes scores on, but never tells a player how others did on a hole that the player hasn't finished (`seen` and `state`), and saves the games, each in a file, for 14 days after they close
- `server/tours.js`: the monthly tours on the server, each in a file
- `server/club.js`: the numbers for the clubhouse, in one file
- `server/sw.js`: removes the copy of the game that browsers saved when it was played from the server
- `server/visits.js`: counts visits, and `server/visits.html` shows them to the owner
- `server/devices.js`: the rounds of linked devices, in one file for each player, and the codes that link them. Rounds for [Film your round](../film/README.md) are kept the same way, in a folder of their own
- `server/friends.js`: the players on this server: who they are, who is friends with whom, invitations to online games, and who has the game open, in one file
- `server/push.js`: seals, signs and sends notifications, only to the push services it knows
- `server/shots.js`: every shot in the online games, one file for each game
- `server/archive.js`: games that are over, and who may watch them
- `server/records.js`: what goes into a player's results when an online game or a month is over
- `js/replay.js`: which cameras a replay uses, and where they stand
- `js/scene.js`: land, grass, sea, sky, light and mist, trees, birds, flag and divots
- `js/golfer.js`: the golfer and the swing
- The pages and the round, loaded in this order:
  - `js/words.js`: how distances and scores are written, the levels and kinds of game, and what the player has chosen. Also `G.play`, with everything that changes during a game and that more than one of these files uses
  - `js/view.js`: the camera, the map, the panels round the edge and the shape of a shot
  - `js/tour.js`: tournaments, the Blekinge Tour, the away match and monthly tours
  - `js/cards.js`: the scorecard
  - `js/game.js`: turns, the swing, the replay, keys and touches
  - `js/explore.js`: flying over a course before it is played
  - `js/online.js`: the page of an online game, and friends' shots and scores
  - `js/menu.js`: the menu pages, the first page and the course behind them
  - `js/stats.js`: your rounds, the clubhouse, and installing the game
  - `js/devices.js`: the page for linked devices
  - `js/old.js`: the games on the results page, and the film of how they were played
  - `js/lobby.js`: the players who are here and the open games, on the page with players
  - `js/players.js`: the page with a player's results
  - `js/pals.js`: the page for friends, and invitations wherever they show
  - `js/servers.js`: the page with servers: which one is in use, and how to add one. The list itself is in `js/net.js`
  - `js/teach.js`: the lessons, three for each level, and the page where they are chosen. A lesson is a row in `NOVICE`, `AMATEUR` or `PRO`: where the ball lies, the wind, what to say, and what counts as done
  - `js/start.js`: starts the game, finds new versions, and draws every picture
- `js/sound.js`: makes the sounds of voices, ball and ground, in code. Open `test/sounds.html` to hear every sound
- `js/clips.js`: recordings of strokes, applause and the ball in the cup, loaded when the first round begins
- `js/audio.js`: plays them, and makes the wind, sea and birds
- `js/util.js`: shared maths
- `js/lang.js`: the game in English or Swedish
- `js/sv.js`: the Swedish texts
- `js/ja.js`: the Japanese texts, with the same keys as `js/sv.js`
- `js/three.js`: three.js 0.149.0, unchanged
- `sw.js`: saves the game on the device and starts it without a connection

What else has to change when you change something is in [what moves with what](changing.md).

Saved rounds know their course by its place in `G.COURSES`, so add new courses at the end of the list in `tools/courses.js`, and run it. Add the name in `server/visits.html` too, and run `node tools/version.js server`. Do that also when a course file has changed. Eighteen Islands, the first course, is no longer played, but its name and pars stay in the list so that old rounds still show.

**Languages.** English stands in the code and in `index.html`, and is the key to the Swedish in `js/sv.js`. Write a text as `tr('Next')` or ``tr`Hole ${n} at ${name}` ``, and add `"Hole {} at {}": "Hål {} på {}"`. `node test/swedish.js` lists texts without Swedish, and Swedish that is no longer used. The Japanese in `js/ja.js` has the same keys, and `node test/japanese.js` checks it the same way. The language is read when the page loads, so changing it reloads the page. The server answers in English, and the page translates.

**Saved files.** `sw.js` saves each version whole, by its number, and takes the list of files from `index.html` and the style sheets. Each file there has a mark of what is in it, as in `game.js?v=3f9a12c4`, so a new version fetches only the files that have changed and copies the rest from the version before. A file that is fetched later, such as a course, is named with `<link rel="later">`, and `G.file` gives its address. The start page is always asked for first. On localhost all files are, so you see your changes at once.

**Browser rules.** The page tells browsers to run and fetch only the game's own files (`rules` in `tools/files.js`, which `tools/pages.js` writes into the page). So a script, picture or address from another site doesn't work until it is added there, and neither do `onclick="..."` in HTML, `eval` and `blob:` addresses. The script inside `index.html` is allowed by its hash, which is worked out by itself. The server has stricter rules for its few pages. On its public address browsers are also told to use only https for 30 days, which counts for everything on the same host name.

**New versions.** An open game looks in `index.html` where it came from now and then, and after a lost connection, for the version. If there is a new one, the page reloads by itself on the first page of the menu, or on the way to the next hole, where the round goes on. It never happens in the middle of a hole. For a while, players with the old and the new version can be in the same online game, so what they send each other and the saved rounds must work with the version before.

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

## Test

See [the tests](testing.md).

## Hosting

See [hosting](hosting.md), also for how to release a new version, and for backup.
