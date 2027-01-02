# What moves with what

Find what you are changing, and do what stands beside it. Then run the tests named there, and all of [the tests](testing.md) before a release.

## The game

| If you change | Then also | Test |
| --- | --- | --- |
| Any file in `js` or `css` | `node tools/version.js`, once for each release | `node test/version.js` |
| A new file in `js` | A script tag in `index.html`, after the files it uses. A line in [the list of files](developing.md#the-files) | `node test/version.js`, `node test/docs.js` |
| A text the player sees | Its Swedish in `js/sv.js`, and remove Swedish that is no longer used | `node test/swedish.js` |
| Clubs, flight, bounce or roll: `js/physics.js`, `js/course.js` | The table of [how a ball rolls](developing.md#how-a-ball-flies-and-rolls), and the lessons in `js/teach.js` if they count on it | `node test/sim.js 3 1`, `node test/green.js` |
| What `js/physics.js`, `js/course.js`, `js/site.js` or `js/rivals.js` needs from other files | The list of files for the computer's players in `js/field.js`. They play in a web worker, without the page | `node test/browser.js` |
| The hole and the flagstick: `over`, `caught` and `stick` in `js/physics.js` | How often putts drop on each level. `EDGE` is a little wider than the hole looks to keep that as it was. `G.fall` is only for the eye | `node test/green.js`, and a round with putts on Novice and Pro |
| How a shot is packed: `js/replay.js` | Shots saved from old games must still play, and an older game must understand new ones. The server saves them without looking inside, but limits their size | `node test/shot.js`, `node test/log.js` |
| What is saved about a round: `js/book.js` | How rounds are sent to linked devices, `js/link.js`. Old rounds must still open, also on a device with an older game | `node test/link.js` |
| Something fetched from another address, or a script inside the page | The browser rules in `tools/files.js` | `node test/browser.js` |
| Replays, the camera, the swing or the sounds: `js/replay.js`, `js/view.js`, `js/golfer.js`, `js/audio.js`, and replays in `js/game.js` | `film/render/screen.js` uses them to make [films of real rounds](../film/README.md) | `node test/film.js`, and a film with `--small` |
| How the 3D scene is drawn, its materials or shaders: `js/scene.js`, `js/golfer.js`, `js/crowd.js` | `film/render/look.js` builds on them to draw [films](../film/README.md) in a better way | A film with `--small`. It stops with an error if a shader no longer fits |
| What a shared round holds, or how it is sent: `film/share.js`, `server/devices.js`. Also the clubs and plans in `plan/twin.js` | The page on GitHub Pages is new at once, but the server and other people's film programs may be older. Raise `S.V` in `film/share.js` if an older one would not understand | `node test/online.js`, `node test/link.js` |
| The sums of [the plan](../plan/README.md), `plan/twin.js`, or the flight in `js/physics.js` that it uses | Plans that are saved already stay as they were. Look at holes that you know, as luck moves an average by up to a tenth of a stroke | `node test/twin.js`, `node test/browser.js pictures plan` |
| Keys, touches or a page in the menu | [How to play](playing.md) | `node test/browser.js` |

## Courses

| If you change | Then also | Test |
| --- | --- | --- |
| The files a course is built from, in `tools` | Build the course again, see [building a course](../tools/README.md), and then as for the file of the course | `node test/sim.js 1 1`, where the last number is the course |
| The file of a course in `js` | `node tools/courses.js`, then `node tools/version.js` | `node test/courses.js` |
| A new course | Everything in [research a new course](new-course.md), which lists the places that name it | `node test/courses.js`, `node test/sim.js 1 10` |

## The server

| If you change | Then also | Test |
| --- | --- | --- |
| Anything in `server` or `helm/golf`, or the `Dockerfile` | `node tools/version.js server`. Merging it to `main` then releases a new server | `node test/version.js` |
| A new file in `server` | The `COPY` line in the `Dockerfile`, or the server won't start in its container. A line in [the list of files](developing.md#the-files) | `sh test/image.sh golf`, after `docker build -t golf .` |
| What the game and the server say to each other | Both sides. Raise `PROTO` in both `js/net.js` and `server/server.js` if an older game or server would no longer understand | `node test/net.js`, `node test/servers.js` |
| A setting | The top of `server/server.js`, `helm/golf/values.yaml`, `helm/golf/templates/golf.yaml` and [hosting](hosting.md) | `helm lint --strict helm/golf` |
| An address the server calls | The rules for outgoing traffic in `helm/golf/templates/golf.yaml` | |

## The tests and the guides

| If you change | Then also | Test |
| --- | --- | --- |
| A new test | The list in `.github/workflows/ci.yml`, and [the tests](testing.md) | `node test/docs.js` |
| A new part of `test/browser.js` | The list of parts in `.github/workflows/ci.yml` | |
| The name or place of a file | The guides that name it | `node test/docs.js` |

## From outside the repository

These count on things staying where they are, and nothing here shows it when they break:

- Players' browsers, which have saved rounds and an older version of the game.
- Links to the game with an invitation in them, and the addresses of servers.
- Servers that others run, which install the image or the chart, and may be older than the game.
