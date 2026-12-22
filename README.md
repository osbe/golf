# Eighteen Islands golf

A 3D golf game for the browser, inspired by Leader Board on the Commodore 64: one to four players, 18 holes on islands in the sea, and a swing made of backswing, power and snap.

## Play

The game has no build step. Serve the folder and open it:

    python3 -m http.server 8000

Then go to http://localhost:8000. It loads three.js from a CDN, so it needs a connection.

| Key | Action |
| --- | --- |
| Space (hold, let go, tap) | Backswing, power, snap |
| Left / Right | Aim |
| Up / Down | Change club |
| G, V, C, R, M | Slope, map, card, 1986 view, sound |

Early snap hooks, late snap slices. Novice has no snap or wind, Amateur adds snap, Professional adds wind.

## Files

- `js/course.js`: the 18 holes as data, and how land, greens and bunkers are shaped. Add or change holes here.
- `js/physics.js`: clubs, ball flight, bounce, roll, and the computer player
- `js/scene.js`: land, sea, sky, trees, flag
- `js/golfer.js`: the golfer and the swing
- `js/game.js`: turns, controls, cameras, scorecard
- `js/audio.js`: sounds

## Test

    node test/sim.js

Prints club distances and plays every hole with the computer player.
