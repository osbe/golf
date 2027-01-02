# Plan your round

Going to play one of the courses in the game for real? Here your twin plays it first, thousands of times, with your clubs, your distances and your misses. You get a safe and, where there is a choice, a bold way to the green on every hole, with clubs and metres.

It is a page of its own, at **https://osbe.github.io/golf/plan/**. Nothing has to be installed or started. On a phone you can add it to the home screen.

## Before you play

1. **Your clubs.** Write how far each one carries, or [open a file](#your-distances-from-a-file). If you know them, also write your usual miss and your spread. Otherwise those of a middling golfer are used.
2. **Plan, and then Make a plan.** Choose the course, the tee and the wind. Keep the page open while it works: a ball rolls towards a flag, as far as the holes that are ready. It takes about a minute on a fast computer, and longer on a phone.
3. **Read it.** **All** shows the whole round on one page, which can also be printed. Press a hole for its map. The wind is in the corner, and the arrow points the way it blows over the hole. The ovals hold two balls of three.

Make the plan at home, and open the page on the phone before you go. Then it works on the course without a connection too.

## What it says

Every shot is meant for the fairway of the hole, or for the green. It says how many of your balls end there. **Safe** has few strokes, and doubles, penalties and balls beside the fairway count extra. **Bold** is the best of the longer clubs from the tee, and it says if the risk is worth it. Clubs that are closer than a tenth of a stroke are as good, so take the one you trust.

What it does not know: the fine slopes of the greens, how you chip and putt, where the flag is today and how cold it is. So trust the order of the clubs more than the number of strokes. Start with a course you know well, and see if it plays it as you do.

## Your distances from a file

Under **Your clubs** you can open a CSV file, or paste rows from a spreadsheet. What was found is shown first, and nothing changes until you press **Use these distances**. Clubs that are not in the file stay as they are.

**From Trackman.** Trackman Performance Studio, the program on the computer beside the radar, can save shots as a CSV file: open Shot History, choose the shots, show them as a table and export them. At a range or a club you may have to ask the one who runs it. The app on the phone has no such file as far as we know, so then write the numbers by hand.

| What is read | Columns it looks for |
| --- | --- |
| Club | `Club`, `Club Type` or `Club Name`, such as Dr, 3W, 7i, 7 Iron, PW or 52 |
| Carry | `Carry Flat - Length`, or `Carry`, `Carry Distance` and the like |
| Side, if there is one | `Carry Flat - Side`, or `Side`, `Carry Side`, `Offline` and the like. Left is a minus or an L |

Other columns don't matter. Metres or yards are read from the file. If it doesn't say, you choose. With a row for each shot the middle one counts, so a few bad shots do no harm. The usual miss needs 5 shots with a club, and the spread needs 8. A list with one row for each club works too.

The columns are known from descriptions of Trackman's file, and it has not been tried with a real one yet. **Save my clubs as a file** makes a file that can be opened here again.

## Phone and computer together

Under **Devices** you can save the clubs and plans on a server, and link your devices. It is the same link as in [Film your round](../film/README.md), so a browser that is linked there is linked here. Without it everything stays in the browser.

## How it is built

| File | What it does |
| --- | --- |
| `plan/index.html`, `plan/page.css`, `plan/app.webmanifest` | The page |
| `plan/page.js` | The plan, the map, the clubs, and what is saved |
| `plan/twin.js` | The sums. Runs in the page, and in workers beside it |
| `plan/clubs.js` | Reads distances from a file, and writes them |

It shares the courses and the flight of the ball with the game, in `js`. From `film` it has the names of the clubs in `film/round.js`, the drawing of the ground in `film/ground.js`, and the link between devices in `film/share.js` and `film/links.js`.

To try it while you change it, serve the repository with `python3 -m http.server 8000` and open http://localhost:8000/plan/. Test it with `node test/twin.js` and `node test/browser.js pictures plan`.
