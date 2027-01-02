# The tests

GitHub runs all of these on every push. The list is in `.github/workflows/ci.yml`. A test passes when its last line ends with "bad 0" or "ok".

## In a real browser

```bash
npm ci --prefix server && npm ci --prefix test && node test/browser.js
```

This plays the real game in the installed Google Chrome, in a minute or two: from the menu to the tee, a swing, a reload in the middle of a hole, a putt that drops, the next hole, a phone, a start without a connection, an online game between two browsers, every page of the menu, the lessons, and the game in Swedish. Add a comma-separated list of parts to run only those. Any error in the page fails it. Give it a folder to get pictures. GitHub runs all the tests here on every push, and also starts the finished container (`test/image.sh`).

## One part at a time

These need `npm ci --prefix server` first, but no browser.

```bash
node test/sim.js 3 1
```

This prints the club distances and plays every hole three times with the computer player. The last number is the course, from 1 (Nicklastorp) to 11 (Araslöv, Södra). "bad 0" on the last line means that every tee and bunker is where it should be.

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

This packs shots the way they are sent to friends, checks that they are small and arrive intact, and that damaged ones are turned away. What the bytes mean is described in `js/replay.js`.

```bash
node test/log.js
```

This checks the shots that the server saves: that they come back as they were, also after a power cut, that they don't take more room than they may, and who can see an old game.

```bash
node test/green.js
```

This checks that putts go as far as the meter says, and that long shots don't run away on the greens.

```bash
node test/film.js
```

This puts balls on a few holes of every course, as in [a film of a real round](../film/README.md), and checks that the shots go from each to the next and that the last one drops. It does not make a film, as that needs ffmpeg and takes long.

```bash
node test/balls.js
```

This checks the balls that the film's page suggests, on every hole of every course. `node test/balls.js 1` and `node test/balls.js 2` take half of the holes each, so they can run side by side.

```bash
node test/queue.js
```

This checks the queue of the films: their order, that one that fails or is stopped does not hold up the next, and that they go on after a restart. Then it starts the film program without ffmpeg and talks to it as its page does. No film is made.

```bash
node test/online.js
```

This plays a whole round on a phone, with a real server and a computer that fetches it and pretends to film. It checks that each hole is filmed once and at the right time, that a change films it again, and that nothing is lost when the server is away. It also checks that a hole that is still being played is never filmed, and that the GPS has the right middle for each course.

```bash
node test/twin.js
```

This checks the sums of [Plan your round](../plan/README.md): that distances are read from a file as they should be, that clubs and plans are saved and sent whole, that the wind blows the right way, and that the advice makes sense on two holes that are well known.

```bash
node test/pack.js
```

This packs the film program as one file and starts it in an empty folder, as somebody who has just downloaded it. It checks where things are saved, that it repairs itself, and that it only updates when it is asked to. It needs `npm ci --prefix film` first.

```bash
node test/tour.js
```

This checks the points and the order of a Blekinge Tour.

```bash
node test/net.js
```

This plays short games against the multiplayer server, checks its limits, and that no score is told too early.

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
node test/friends.js
```

This checks how two become friends, who may invite whom, what each one sees, and that linked devices share one list.

```bash
node test/push.js
```

This checks that notifications are sealed as the standard says, reach the right browsers once, and go to nothing but known push services. A pretend service takes them, so nothing is sent.

```bash
node test/players.js
```

This checks what counts in a player's results and when, and who may see them.

```bash
node test/here.js
```

This checks who is in the list of who is here and for whom, open games, invitations from players who aren't friends, and blocking.

```bash
node test/servers.js
```

This tries a server with a password, the game opened from other addresses, and the player's own list of servers.

```bash
node test/club.js
```

This checks what the clubhouse counts, and that names only show when they should.

```bash
node test/version.js && node test/courses.js
```

These check that every file has the right mark, that the server has a new version if it has changed, and that the short list of courses is up to date.

```bash
node test/swedish.js
```

This lists texts without Swedish, and Swedish that is no longer used.

```bash
node test/backup.js
```

This tries the nightly backup, `server/backup.sh`.

```bash
node test/docs.js
```

This checks that every link and file named in the guides is there, and that the guides name every file of the game, the server and the tests.
