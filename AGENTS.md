# Blekinge Golf: where to start

A 3D golf game for the browser, with real courses in and around Blekinge. It is played at https://osbe.github.io/golf/. A small server, which anyone can run, is needed only to play online.

## Where things are

| Folder | What is in it |
| --- | --- |
| `index.html`, `js`, `css` | The game. Plain JavaScript and three.js, no build step |
| `server` | The server for online play |
| `test` | The tests, also in a real browser |
| `tools` | Building courses from map data, and raising versions |
| `film` | Film your round: a program of its own, which makes films of real rounds. It shares `js` with the game |
| `plan` | Plan your round: a page of its own, which says what clubs to hit on a real course. It shares `js` with the game, and the link between devices with `film` |
| `helm` | The chart that runs the server in Kubernetes |
| `docs` | The guides |

## Where to go

| To | Read |
| --- | --- |
| Find the file that does something | [How it is built](docs/developing.md) |
| Change anything | [What moves with what](docs/changing.md) |
| Test | [The tests](docs/testing.md) |
| Release, or work on the server's surroundings | [Hosting](docs/hosting.md) |
| Know what the game does for the player | [How to play](docs/playing.md) |
| Make a film of a real round, or change how that is done | [A film of a real round](film/README.md) |
| Plan a real round, or change how that is done | [Plan your round](plan/README.md) |
| Add or correct a course | [Research a new course](docs/new-course.md), then [building a course](tools/README.md) |

## Working rules

- One branch for each topic. No pull requests.
- Everything on `main` goes live by itself, also the server. So merge only when GitHub's tests of the branch have passed.
- Suggest before you build when it is a bigger question of design. Build small, clear requests at once.
- Ask the owner before you change anything on a running server.
- Each browser works out its own shots and sends the finished ones. Don't work out a shot again somewhere else: shots use chance, so it would come out differently.
- What browsers send each other, and saved rounds, must work with the version before.
- The repository is public. No addresses of private machines, passwords or names of players.
- Write code like the code around it: dense lines, short comments in plain English. A `//` comment stands last on its line, never in the middle.
- Every text the player sees is in English in the code and has its Swedish in `js/sv.js`, in the words Swedish golfers use.
