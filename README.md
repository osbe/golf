# Eighteen Islands golf

A 3D golf game for the browser, inspired by Leader Board on the Commodore 64. One to four players, 18 holes on islands in the sea, and a swing made of backswing, power and snap.

![The tee at Gull Rock, a par 3 across the water](docs/gull-rock.jpg)

## Run it

There is no build step. Serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. three.js and the fonts load from the web, so you need a connection and a browser with WebGL.

## Play

1. **Aim** with the left and right arrows, or drag the view. You can also enlarge the map and tap a spot.
2. **Pick a club** with the up and down arrows. The distance shown is the carry from your lie.
3. **Hold** Space or the Swing button for the backswing, and **let go** at the power you want.
4. **Tap** again as the marker crosses the yellow line. Early hooks, late slices. Putts and Novice shots have no snap.

You can also tap three times instead of holding: start, power, snap.

| Key | Action |
| --- | --- |
| G | Show the slope of the green |
| V | Enlarge the map |
| C | Scorecard |
| R | 1986 view |
| M | Sound |

| Level | Snap | Wind |
| --- | --- | --- |
| Novice | No | No |
| Amateur | Yes | No |
| Professional | Yes, tighter | Yes |

Any player can be a person or the computer. Play 18 holes, either nine, or a single hole. The round is saved in your browser, and you can resume it from the menu.

The 1986 button redraws the game in the C64's sixteen colours:

![The same hole in the 1986 view](docs/1986-view.jpg)

## How it works

The ball flies under gravity, drag, spin and wind. Bounce, roll and lost distance depend on the surface: tee, fairway, green, fringe, first cut, rough, heavy rough, bunker or shore. A ball in the water costs one stroke and is dropped where it last crossed land.

- `js/course.js`: the 18 holes as data, and how land, greens and bunkers are shaped
- `js/physics.js`: clubs, ball flight, bounce, roll, and the computer player
- `js/scene.js`: land, sea, sky, trees and flag
- `js/golfer.js`: the golfer and the swing
- `js/game.js`: turns, controls, cameras and scorecard
- `js/audio.js`: sounds, generated in code
- `js/util.js`: shared maths

To change the course, edit `G.HOLES` at the top of `js/course.js`. The comment there explains each field.

## Test

```bash
node test/sim.js
```

This prints the club distances and plays every hole three times with the computer player. "bad 0" on the last line means that every tee and bunker is where it should be.
