# Blekinge Golf

A 3D golf game for the browser, inspired by Leader Board on the Commodore 64. One to four players, eight real 18-hole courses in Blekinge and one next door in Småland, and a swing made of backswing, power and snap.

- **Nicklastorp**: a model of the real course of Nicklastorp Golfklubb in Karlskrona, Sweden. Par 71, with white, yellow, blue, red and orange tees.
- **Trummenäs**: a model of the real course of Trummenäs Golfklubb by the sea east of Karlskrona. Par 72, with the same five tees.
- **Carlskrona**: a model of the real course of Carlskrona Golfklubb on the island of Almö, west of Karlskrona. Par 70, with the same five tees. Holes 15 and 16 are played along the sea.
- **Sölvesborg**: a model of the real course of Sölvesborgs Golfklubb, flat, between pines and the sea. Its 14th is the hole by the sea from 2022, traced from the aerial photo, as OpenStreetMap still has the old one, now the club's bonus hole. Par 72.
- **Ronneby**: a model of the real course of Ronneby Golfklubb, by the river. Par 70.
- **Karlshamn, Gamla** and **Karlshamn, Nya**: models of the two real courses of Karlshamns Golfklubb. Both par 72.
- **Olofström**: a model of the real course of Boa Golfklubb. Par 71.
- **Möre**: a neighbour in Småland, just north-east of Blekinge: a model of the real course of Möre Golfklubb, along the river Bruatorpsån. Par 72. It is not part of the tours.

![The tee of the 16th at Carlskrona, with the sea along the right side](docs/carlskrona-16.jpg)

![The tee of the 4th at Nicklastorp, with the lake on the left](docs/nicklastorp-4.jpg)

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

## Play

1. **Aim** with the left and right arrows, or drag the view. An arrow on the grass shows the direction, but not where the ball will land.
2. **Pick a club** with the up and down arrows. The distance shown is the carry from your lie.
3. **Hold** Space or the Swing button for the backswing, and **let go** at the power you want.
4. **Tap** again as the marker crosses the yellow line. The closer to the line, the straighter the ball: early hooks, late slices. Putts and Novice shots have no snap.

How far you swing sets the tempo. A short backswing comes down slowly, so the snap is easy. Swing past full, into the red, for up to 10% more length: the club comes down fast, the snap is hard to time, and a miss bends more. Novice has no red area, as there is no snap to risk.

What a miss costs also depends on the shot. The same small miss bends more with a driver or from heavy rough than with a wedge from the fairway. After a miss, the meter colours the gap between the line and your tap, from yellow for a small miss to red for a big one, and says early or late. Only good strokes get a message on the screen.

**Shape the shot** with the Shape button, or A and D for a draw (bends left) or a fade (bends right), and W and S for a higher or lower ball. A bent shot starts beside your line and comes back to it, so aim where you want it to land: a driver swings about 8 metres wide on the way. Low shots fly under branches and wind and roll more, high shots stop faster. All of them are harder to time. Every shot starts out straight, and chips, splashes and putts can't be shaped.

**Distances.** Enlarge the map and tap any spot on it to see how far it is from your ball.

The pins move every round, anywhere a real greenkeeper would cut them: at least four paces from the edge of the green, five from sand, and on fairly level ground.

On par 4s and 5s, the carry of your tee shot shows for a moment where the ball lands.

**Around the green**, the game hands you a chip when there is a smooth way in: a low shot with a slow swing that lands early and rolls out. There are three, for short, medium and long, so you can use most of the meter. Over sand, water or long grass you get a wedge instead, and you can always change club.

**From a greenside bunker**, you get a splash: a big, slow swing that throws the ball out high and soft on the sand. It also comes in three lengths, with a sand-coloured meter. The snap decides how clean you hit it instead of which way it bends: too early is heavy and falls short, too late is thin and flies low and long.

You can also tap three times instead of holding: start, power, snap.

**On a phone** the view stays clear: the map and the rest (slope, card, menu) sit behind two buttons at the top right, the aim arrows come out when you drag to aim, the full meter shows for half a second before the club moves, and the panels step aside while you swing and while the ball is in the air. Hold a finger on the picture to speed up the flight.

| Key | Action |
| --- | --- |
| A, D | Draw, fade |
| W, S | Higher, lower |
| G | Show the slope of the green |
| V | Enlarge the map |
| C | Scorecard |
| M | Sound |

| Level | Snap | Wind |
| --- | --- | --- |
| Novice | No | No |
| Amateur | Yes | No |
| Professional | Yes, tighter | Yes |

Any player can be a person or one of the computer's six players. Play 18 holes, either nine, or a single hole.

**Start menu.** Choose Single player or Multiplayer at the top, who plays, the course, and then the level, length, tees and light of the round. Each choice is remembered, and Back, or the browser's own Back button, takes you one page back. Under Continue are at most three ways to go on: an unfinished round, a tour or an away match, and Play again, which starts a new round with the same choices as the last one. Only the button at the end of each row does something. Settings, such as yards or metres and sound, has its own page.

**Games.** Strokes counts every shot. In **match play**, for two, each hole is won, lost or halved, and the match ends when the lead is larger than the holes left, for example 3 & 2. In **skins**, for two to four, you take a hole's skin by winning it outright, and a tied hole carries its skin over to the next. In both, a player who can no longer win or halve a hole picks up. Unfinished holes don't count in the statistics, but your matches and skins do.

**Tournament.** One to four people against all six computer players, over one, two or four rounds of 18 holes. They play the same holes as you, with the same pins, wind and rules, while you play yours, so you never wait for their shots. The leaderboard follows along, and the Card button shows all of it. A tie for first goes to a sudden-death playoff on the 18th. You can stop at any time and resume later.

**Blekinge Tour.** A four-round tournament on each of the eight courses, from Sölvesborg in the west to Trummenäs in the east: 32 rounds in all, for one to four people and the six computer players. Each tournament gives points: 100, 70, 50, 40, 32, 26, 20, 15, 10 and 5 for the first ten places, and tied places share theirs. The most points after the last course wins, and level on points the lowest total does. Between the tournaments the start menu shows what is next and how you stand. One tour can go on at a time, with the same players, level and tees all the way. If you end it early, its finished tournaments stay in your statistics.

**Away match.** Blekinge against Småland, one round of 18 holes at Möre. You, Alva and Milo play for Blekinge, against Bruno, Iris and Otto. Everyone plays their own ball, the best score on each side counts on every hole, and the lower one wins it. The match ends when the lead is larger than the holes left, and it can be halved. When a Blekinge Tour is finished, an invitation is on the start menu, for everyone who played the tour: the computer players fill Blekinge's side up to three, and four people meet four. It changes nothing in the tour, but the result is shown with it. You can also start one at any time under Single player.

A gallery follows the tournament from behind ropes by the tee, along the fairway and round the green, and it grows towards the last hole. They clap for good shots, cheer when a birdie drops and groan when a short putt stays out. If your ball ends up among them, they step aside.

![The gallery opens a lane for a shot to the green](docs/gallery.jpg)

**Multiplayer.** Up to seven people can play over the internet. Under Multiplayer, one player picks New online game, course and length, and gets a code and a link for the others, and presses Start when everyone is in the waiting room. Everyone plays the same holes at the same time, with the same pins and wind, and waits for the others at the card after each hole. The fewest strokes win, and computer players can take the empty places. While you wait, press Watch on the card: you see the shots your friends have hit on the hole, and then the rest as they come. Match play, skins and playoffs are not played online, so a tie for first is shared.

**Monthly tour.** For friends who play at different times. Under Multiplayer, one person picks New monthly tour, the level, the tees and one or four rounds on each course, and shares the code or the link. Up to 30 people can be in it, and join at any time. Everyone plays the eight courses alone, in any order, with the same pins, wind and computer players, and only the results are shared, after every hole. Each course gives points, as in the Blekinge Tour, to everyone who has finished it, so they can change when more people do. The most points when the month ends wins. A new tour begins by itself at midnight on the 1st, Swedish time, and the earlier months stay in a list.

The first try at a round counts: it can be stopped and resumed, but not played again. It can also be played without a connection, once the tour has been opened that month, and the result is sent later. Results from the month before are taken for three days. The server hears of every stroke as the ball is hit, so deleting the round changes nothing: it goes on from the same stroke, or with the same shot. But each browser tells its own scores, and the server can't check that they are true, so play with people you trust. There are no accounts: your place in the tour belongs to the browser you joined from, and to the devices you link to it. A tour nobody opens for 100 days is deleted.

**Your devices.** Begin a round on the computer and go on with it on the phone, or the other way round. Under Settings, choose Link your devices and then Link a device: it shows a QR code, and a short code to write by hand, that works once and for ten minutes. After that your rounds, statistics, Blekinge Tours and choices are the same on all of them, up to ten. Stop after any shot, open the game on the other device and press Resume round. The device you play on takes over, and the other one goes back to the first page. Without a connection you play on as usual, and if a round was played on two devices in the meantime, the copy that has come furthest counts. Your places in online games and monthly tours follow you too, and are found under Multiplayer. A shot counts from the moment the ball is hit, also if you go on with another device. If two devices had joined the same game or tour before they were linked, each keeps its own place there.

There are no accounts. The server keeps the rounds, the names in them and a name for each device, such as iPhone, and only linked devices can get them. The clubhouse counts them, without your name unless you choose to show it. A recovery code links a new device if you lose the others. If you remove or unlink a device, the recovery code and any code on the screen stop working too, in case that device knew them. You can also delete everything from the server. The devices keep their own copies of the rounds. A device that is removed can no longer play in your online games and monthly tours, as the keys to your places are changed. What nobody has used for a year is deleted, or after two weeks if only one device was ever linked, and after one week if the server is full.

**Clubhouse.** A page in the menu with numbers from everyone who plays on the same server: rounds each week, birdies and holes in one, the record, the average and the hardest holes on each course, and the latest results. It counts finished online games, monthly tours, and rounds from linked devices. Rounds on a device that is not linked never reach the server. Every 18 holes count as a round. A hole's average shows when it has been played five times, and a record takes all 18 holes. The numbers stay when old games are deleted. If you delete a round, or everything from the server, those rounds no longer count. Deleting everything also takes your name away from the clubhouse.

Anyone with the address can see the page, so everyone is "A player" there until they choose Show my name. The name then shows with their records and their results in online games and tours. Choose Hidden to take it away again. Friends who play on the same screen are never named. Each browser tells its own scores, so a record can be made up. To remove one, find its id in `api/club` and write it on a line of its own in `club-off.txt` in the data folder. It is gone within a minute.

If you lose the connection in an online game, keep playing: your scores are sent when it is back. A shot counts from the moment the ball is hit, so closing the page doesn't take it back. Close the page, and you can go back in from the list under Multiplayer. The others don't wait for a player who is away, and can play on after 45 seconds without one who is slow. Online games only show when the game comes from the multiplayer server, so not in the Claude artifact. There, Multiplayer goes straight to playing on one device.

**Computer players.** They choose their own shots, make their own mistakes, and are about equally good over a round. The level you pick decides how steady they all are.

- Alva Lind: an all-rounder
- Bruno Storm: very long, very wild, and likes to hit it high
- Vera Frost: short and straight, nervous with the putter
- Milo Sand: magic around the green
- Iris Holm: holes the long putts
- Otto Vinge: bends almost every shot and aims at every pin

**The golfer** never swings quite the same way twice, and each computer player has a style of their own: Bruno turns far and wide, Vera swings short and holds the finish. A pure shot is held and admired, a bad slice or hook throws them off balance, and a good putt gets a fist pump.

**Scorecard.** Scores are marked as golfers do on paper: a circle for a birdie, two for an eagle, a filled one for a hole in one or an albatross, a square for a bogey and two for a double bogey or worse. The card also has the length from your tee and the stroke index of each hole.

**Replay.** The Replay button, or P, shows the last shot again: the swing from the side, the ball flying off, and where it came down. Great shots, such as one holed from off the green or stopped by the flag, are replayed by themselves. Tap to skip. You can turn these off under Settings.

**Statistics** in the menu keeps every round. Unfinished rounds stay there until you resume or delete them, right down to the shot you were on, so you can have several going. When you play alone, against the field or online, a shot counts from the moment the ball is hit: if the page closes while it is in the air, the same shot goes on when you resume. Finished ones have their scorecard, and add to your best scores, average, fairways hit, greens in regulation, putts, longest drive, and the count of birdies, pars and so on. Choose the player, course and level to look at. Players are told apart by name, and the computer's rounds don't count. A fairway counts when your first shot on a par 4 or 5 ends on the fairway or green, and a green in regulation when you are on it with two strokes left for par.

Rounds are saved in your browser. When the game runs as a Claude artifact, they are also saved privately to your account there, so they follow you to your other devices.

**As an app.** On a phone or computer you can install the game and open it from its own icon, without the browser around it. In Chrome and Edge, press Install as an app under Settings. On an iPhone, press Share in Safari and then Add to Home Screen. There the app keeps its own rounds, apart from those in Safari, and invitation links open in Safari, so type the code instead. 

**Without a connection.** After the first start the game is saved on the device, and Settings says so. Then it also starts without a connection, for everything but online games. This needs HTTPS, or localhost.

**Light** in the menu sets the time and weather. Auto follows the round, from morning sun on the 1st to evening sun on the 18th. Or pick Mist, Clear, Evening or Grey for the whole round. The light changes the look and the sounds, not how the ball flies.

![Evening on the 8th at Trummenäs](docs/evening.jpg)

## How real are the courses?

These are unofficial models, not made by or with the clubs. The table is for Nicklastorp.

| Part | Source |
| --- | --- |
| Par, stroke index, length from each tee | The club's scorecard |
| Fairways, greens, tees, bunkers, ponds, lake, paths, houses | OpenStreetMap, partly through Overture Maps |
| Hills | 5 m height contours from Lantmäteriet's public map, with small detail from Copernicus DEM (30 m) in open terrain |
| About 27,000 trees, each with its place and height | Meta and WRI canopy height map (1 m) |
| Ditches, stones on the 8th, out of bounds, some tees and small ponds | Read by eye from the club's course guide, so a few metres off |

Estimated, because no open data exists: the exact slopes of the greens, bunker depth, which trees are beech or spruce, and bumps smaller than about 30 m. Local rules are simplified: ditches and ponds all cost one stroke, and out of bounds is one stroke and replay.

Trummenäs uses the same sources, with these differences: about 9,000 trees, and out of bounds follows the club's boundary in OpenStreetMap. The scorecard was read from golfisverige.com and matches Caddee's. The stone walls, some ditches and the shorter out of bounds lines were read by eye from Caddee's hole drawings, so they are a few metres off. The ground also follows the shoreline and ten heights printed in those drawings, to within 0.7 m.

Carlskrona also uses the same sources, with about 21,000 trees. It is the regular 18-hole course: in December 2026 Golf i Sverige listed a temporary 16-hole layout instead. The scorecard was read from Caddee, and so were the stone walls and most ditches, by eye. Where a tee is not on the map at the card's length, the game places it there on the line of play. No printed heights were found, so the ground follows only the 5 m contours and the shore, to about 0.3 m at the contours, and the slopes between them and on the greens are estimates. The shore was read from Lantmäteriet's map, and the sea is a water hazard.

Sölvesborg, Ronneby, the two at Karlshamn and Olofström use the same sources again, with about 12,000, 30,000, 15,000, 15,000 and 5,000 trees. The lengths, pars and stroke indexes come from the clubs' scorecards and course guides, and the lines of play were matched to the guides. Where OpenStreetMap has nothing or is out of date, the shapes were traced by eye from Lantmäteriet's aerial photo, so they are a few metres off. For Olofström that is every green, fairway, bunker and pond. Tees that are not on the map are placed at the card's length on the line of play. As at Carlskrona, the slopes between the contours and on the greens are estimates. Also:

- Möre uses the same sources, with about 10,000 trees. Its card, lines of play and out of bounds come from the club's course guide of 2025, as OpenStreetMap still has an older order of the holes. Bunkers that are grass in the aerial photo are left out. The river's height is set by eye, and the greens are raised a metre, since the guide calls them large and built up. There are four tees, so the orange are the same as the red.
- Ronneby's card has no lengths from the orange tees, so they are the same as the red.
- Karlshamn, Nya has the hole order of 2026. The club changes it for 2027.
- Out of bounds is the club's boundary, or the paved roads where the club's rules say so, on the holes where the guide shows it.

To rebuild a course file from the sources, see [tools/README.md](tools/README.md).

## How it works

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
- `js/clips.js`: recordings of strokes and applause, loaded when the first round begins
- `js/audio.js`: plays them, and makes the wind, sea and birds
- `js/util.js`: shared maths
- `js/three.js`: three.js 0.149.0, unchanged
- `sw.js`: saves the game on the device and starts it without a connection

`index.html` loads these files with a version number, such as `js/game.js?v=80`. Raise it everywhere in `index.html` when you change any of them, so that no browser mixes old and new files:

```bash
sed -i 's/?v=80/?v=81/' index.html
```

Saved rounds know their course by its place in `G.COURSES`, so add new courses at the end of the list in `tools/courses.js`, and run it. Do that also when a course file has changed. Eighteen Islands, the first course, is no longer played, but its name and pars stay in the list so that old rounds still show.

**Saved files.** `sw.js` saves each version whole, by its number, and takes the list of files from `index.html` and the style sheets. The start page is always asked for from the server first. On localhost all files are, so you see your changes at once.

**New versions.** An open game asks the server now and then, and after a lost connection, which version it has. If there is a new one, the page reloads by itself on the first page of the menu, or on the way to the next hole, where the round goes on. It never happens in the middle of a hole. For a while, players with the old and the new version can be in the same online game, so what they send each other and the saved rounds must work with the version before.

## Backup

Every night at 03:20 the Pi copies everything the server has saved, online games, monthly tours, linked devices and the Clubhouse, to one file on the network disk (`server/backup.sh`, set up in `helm/golf`). The latest 30 are kept. To see how it went, or to make a copy right away:

```bash
kubectl -n production get cronjob,job
kubectl -n production create job --from=cronjob/golf-backup golf-backup-now && kubectl -n production logs -f job/golf-backup-now
```

To restore, stop the server (`kubectl -n production scale deploy/golf --replicas=0`), empty the folder of the volume `golf-games` on the Pi, unpack the copy there with `tar -xzf`, and start it again with `--replicas=1`. The files must belong to user 1000.

## Test

```bash
npm ci --prefix server && npm ci --prefix test && node test/browser.js
```

This plays the real game in the installed Google Chrome, in under a minute: from the menu to the tee, a swing, a reload in the middle of a hole, a putt that drops, the next hole, a phone, and a start without a connection. Any error in the page fails it. Give it a folder to get pictures. GitHub runs all the tests here on every push, and also starts the finished container (`test/image.sh`).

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
node test/link.js
```

This links pretend devices through a real server, moves rounds between them, and tries wrong codes and bad data.

```bash
node test/club.js
```

This checks what the clubhouse counts, and that names only show when they should.

## Hosting

Every push to `main` is tested and released by GitHub: an image, `ghcr.io/osbe/golf`, and a Helm chart, `oci://ghcr.io/osbe/charts/golf`, for ordinary computers and the Raspberry Pi. The version is 1, the number from `index.html` and the number of the build, such as 1.51.7. Flux can follow the chart and install new versions by itself. Games in progress are saved, and the players connect again after a few seconds.

The chart in `helm/golf` runs the server without admin rights, with files it can only read except for the saved games, and without access to the rest of the network. It expects Traefik, and a certificate in the secret named in `values.yaml`. The limits per address only work if Traefik passes on the visitor's real address.

## Data credits

- Map shapes © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [ODbL](https://opendatacommons.org/licenses/odbl/). The shapes in `js/nicklastorp.js` are derived from it and stay under the ODbL.
- [Overture Maps Foundation](https://overturemaps.org)
- Height contours: Topografisk webbkarta © Lantmäteriet, CC BY 4.0, changed into a smooth surface
- Copernicus DEM GLO-30: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved
- Mapzen Terrain Tiles, hosted on AWS
- [three.js](https://threejs.org), MIT licence, and the fonts Barlow and Barlow Condensed, SIL Open Font License in `fonts/OFL.txt`
- Strokes and applause: recordings by Scottrex05, yukon456, fluctuating_frequency, 170129, mattheos, MaoDin204, craigsmith and kywr on [Freesound](https://freesound.org), and by Sandermotions and Thore on [Wikimedia Commons](https://commons.wikimedia.org). All are CC0 or public domain. `js/clips.js` has a link to each
- High Resolution Canopy Height Maps by Meta and World Resources Institute, CC BY 4.0
