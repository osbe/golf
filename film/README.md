# Film your round

Turns a round of golf that you have played into a film. You show on a map where each ball lay, and get a video of a golfer who plays your shots on a 3D model of the course, filmed from towers and from behind as on television.

It is a program that you run on your own computer. There is no service to sign up for, and your rounds stay on your computer, unless you save them on a server yourself. It builds on [the golf game](../README.md) in the same repository, with its [courses](../docs/courses.md) in and around Blekinge, but you need not play that.

## What you need

- Node 22 or newer, Google Chrome, and [ffmpeg](https://ffmpeg.org).
- A computer with a graphics card. It works without one, but very slowly.

## Start it

The program is one file. Download [golf-film.mjs](https://osbe.github.io/golf/film/golf-film.mjs), or fetch it with a command, put it anywhere and start it:

```bash
curl -fO https://osbe.github.io/golf/film/golf-film.mjs
node golf-film.mjs
```

A page opens in your browser with your rounds. Everything you do is saved at once, so you can stop and go on another day. Films are made one after the other by the program and not by the page, so you can close the page and even ask for several films at a time. If you stop the program or turn the computer off, it goes on with the films when it is started again, and the holes that were ready are kept. The page has the same address each time.

If the program is running already, the same command only opens the page.

### Where things are

| | Linux | Mac | Windows |
| --- | --- | --- | --- |
| Finished films | `~/Videos/Golf` | `~/Movies/Golf` | `Videos\Golf` |
| Rounds, the link to your phone and the holes that are filmed | `~/.local/share/golf-film` | `~/Library/Application Support/golf-film` | `%LOCALAPPDATA%\golf-film\rounds` |
| The program, unpacked | `~/.cache/golf-film` | `~/Library/Caches/golf-film` | `%LOCALAPPDATA%\golf-film\program` |

The program says where when it starts. The last folder can be deleted, and is made again. The one with the rounds can't: without it the computer has to be linked again. It also grows large, as every filmed hole is kept until the film of its round is made anew.

You can choose other folders with `--films` and `--rounds`. With `--rounds` the films lie beside the rounds unless you say something else, and it has to be there each time you start the program or link the computer.

### Newer versions

When the program starts, it asks the page on GitHub if there is a newer version, and says so. It never updates by itself. To update, write:

```bash
node golf-film.mjs update
```

Then stop the program and start it again. Rounds, films and the link are kept. If the new version draws the films in another way, it says so, and holes are then filmed again the next time their film is made.

## Make a film

1. **New round.** Choose the course, tee, player, date and weather, and go to the first hole.
2. **Holes.** Each hole opens with a suggestion for par: the flag, the balls and the clubs. Set your **Score** and **Putts** from your own card, and the suggestion follows. Then drag the flag to where it was, as the putts follow it, and the balls that lay somewhere else, beginning with the first. Pale balls are suggestions. They are worked out again when you move one before them, but a ball that you have placed never moves. When all is well, choose **Looks right**. Only then is the hole in the film, and a hole that you only look at does not count as played. **Undo** takes back one change at a time.

   Click on a shot in the list, or on its ball, to open it. The map moves in on it, and you can choose the club and how the ball flew. **Draw**, **Fade**, **Low** and **High** are meant, and **Hook**, **Slice** and **Topped** are missed. The ball still ends where you put it, so a hook starts to the right of there and curls back. The map shows the way it takes. **Usual flight** is as straight as the trees allow. Putts and chips have no shape. While a shot is open, a click on the map moves its ball there. Use the mouse wheel to come closer.

   A ball that you place in water or out of bounds gets its penalty by itself. For any other penalty, open the shot and tick **It cost a penalty**. Then click where you dropped, or choose **I hit again from the same place**. The yellow dot is the drop, and can be dragged. A penalty is one of the strokes in your score, so the score stays the same and there is one ball less to place.
3. **Film.** The page begins with which round it is and how far each hole is: filmed, being filmed, waiting, ready or not finished. Press a hole to go there. Below are the films:
   - **Being made** has the films of all your rounds, in the order they are made. Each says which round it is, whether it is the whole film, one hole or a preview, and about how long is left. Here you can also stop or remove them. A round is filmed as it is when its turn comes.
   - **Finished films** are those of this round. Watch them here. If a large one doesn't run smoothly, open its file in a video player. **Where films are saved** lets you choose another folder, see below.
   - **Make a new film** has the size, the pictures a second, the detail and whether a line follows the ball on tee shots. The page says which holes are filmed already and how long the rest takes, going by your earlier films, and remembers what you chose. **Quick preview** makes a small film with little detail, of all the holes or only one, to see that all is well first. While a film of the round is being made, this part is folded away. Its choices are for the next film.

   On the other pages a yellow line says what is being filmed. Press it to go to that film.

Two rounds on the same course and day by the same player are told apart by when they were begun, or by a number.

The **Scorecard** fills itself in as you go, to compare with your own. You can also write all your scores there first. Enter goes to the next hole. The course, tee, player, date and weather can be changed there too.

The program names the file of a round itself after the date, the course and the player, such as `2026-07-04-ronneby-anna.json`. If you change one of them, the file gets a new name and its films follow, but not while the round is being filmed or waits for it. You can also name a file yourself, with `node golf-film.mjs my-round.json`. Such a name is never changed.

### Save the films in another folder

To have the films somewhere else than among your videos, such as on a larger disk, open **Film**, then **Where films are saved**, and write the whole path. Or say it when you start the program:

```bash
node golf-film.mjs --films /media/disk/golf
```

It is remembered, and holds for all rounds, also those that are fetched from your phone. Films that are ready stay where they are, and the page still shows them. The rounds and the holes that are filmed ahead stay where they are too. It can only be chosen on the computer that makes the films.

## Mark the balls while you play

The page is also at https://osbe.github.io/golf/film/, so you can use it on a phone without installing anything. If the rounds are saved on a server, the computer at home fetches them and films each hole while you play the next ones. The film can be ready when you get home.

1. You need [a server](../README.md#run-a-server-for-your-friends) of the same kind as for playing the game online, from version 1.121. Whoever runs it can read your rounds: the name, the scores and where the balls lay.
2. Open the page on the phone, press **Devices**, write the address of the server and press **Save my rounds there**.
3. Press **Show a code**. The page then shows a command with a code in it. Write it on the computer that makes the films, in the folder where you saved the program:

   ```bash
   node golf-film.mjs link https://golf.example.org DABC-DEFGH
   ```

   If the server has a password, the command asks for it. With `--name` you can call the computer something else than Generator.
4. Start the program there with `node golf-film.mjs`, and leave it running. The link is remembered, so the next time you only do this step.

### On the course

On a phone each hole is marked shot by shot. The map fills the screen, and the row of buttons below it is about one thing at a time:

1. Hit, and press **Shot 1**, the button with a plus. The first one is always from the tee you chose.
2. From the second shot on it asks where you hit from: **From here** takes it from the GPS, or tap on the map. This is also where the last shot ended, so that one is then done too.
3. Choose the club, and how the ball flew if it was not the usual way. The likely club is chosen already. Swipe for the others.
4. Tap on the map where the ball ended. Or press **Mark later** and put the phone away. When you are at the ball, press **At the ball**, or just hit and add the next shot.

A ball in water or out of bounds gets its penalty by itself, and the page asks where you dropped. For another penalty, press **Shots**, then the shot, and tick **It cost a penalty**. When the ball lies on the green, only say how many putts you needed. Where they lay is then worked out, but you can also mark each one. Drag the flag to where it stood first. If a shot goes straight in, press **Went in**.

Did you count wrong? A hole that is ready can still be changed. **Putt** adds a putt. Drag its ball to where it lay. **Not in yet** opens the hole again from the last shot. For any other shot, press **Shots** and then the shot, and choose **Shot before this** if you forgot one before it, or **Remove**.

The blue dot is where the phone is, with a ring as large as the GPS is unsure. That is a few metres at best, so drag a ball that came out wrong. The page only asks the phone for its place while such a hole is on the screen, and no other places than those of the balls and the flag are saved or sent.

**Fill in the rest afterwards**, under **Shots**, goes back to the suggested balls, for a hole you did not have time to mark. A computer shows them from the start, and there the button is called **Mark shot by shot as I play**.

Put the page on the home screen, from the menu of the browser, and it opens as an app. On an iPhone, do that before you link the phone under Devices, as the app there does not share its rounds with the browser.

### When the films are made

How the film is made is chosen when the round is new, as the first hole may be filmed before you play the second: the size, the pictures a second and the detail. The page remembers what you chose the last time, and says how long it takes. It can be changed under **Film** during the round, but then the holes that are ready are filmed again. Untick **Film each hole as soon as it is ready** if you only want a film when you ask for it.

If you press **Stop** while a hole is filmed, the page asks what you mean. **Stop hole 5** leaves that hole until the whole film is made, and goes on with the others. **Stop all holes** films no more of the round by itself, until you tick the box again or press **Make the film**.

A hole is filmed when all of its balls are placed and nothing has been changed on it for about a minute. Holes are filmed in order from the first one you played, as each shows the score so far. If you begin on the 10th and then play the 1st, the last nine are therefore filmed again. When all holes are ready the film is made by itself. If you play fewer holes, press **Make the film** when you are done.

- **Without a connection** the page keeps what you do in the browser, and sends it later. It also opens without one, if it has been open for a moment with a connection before. That saves all the courses.
- **The films** stay on the computer that made them. They are never sent to the server.
- **The rounds** are also saved in the folder `rounds` on that computer, and can be changed on the page there. The latest change counts.
- **The computer only calls out.** Nothing on it has to be opened to the internet, and only devices that you have linked can ask it for films.
- **More than one** computer can make films. Then you choose for each round which one does it.

To stop, run `node golf-film.mjs unlink`, or remove the computer under Devices.

## A plan for a course

Going to play a course that is in the game? Press **Plan**, and your twin plays it thousands of times with your clubs, your distances and your misses. You get a safe and, where there is a choice, a bold way to the green on every hole, with clubs and metres.

1. **Your clubs.** Write how far each one carries. If you know them, for example from a launch monitor, also write your usual miss and your spread. Otherwise those of a middling golfer are used.
2. **Make a plan.** Choose the course, the tee and the wind. Keep the page open while it works. It takes about a minute on a fast computer, and longer on a phone.
3. **Read it.** **All** shows the whole round on one page, which can also be printed. Press a hole for its map. The ovals hold two balls of three.

The plan is saved, so make it at home and open the page on the phone before you go. Linked devices have the same clubs and plans. Then it works without a connection too.

Every shot is meant for the fairway of the hole, or for the green. It says how many of your balls end there. **Safe** has few strokes, and doubles, penalties and balls beside the fairway count extra. **Bold** is the best of the longer clubs from the tee, and it says if the risk is worth it. Clubs that are closer than a tenth of a stroke are as good, so take the one you trust.

What it does not know: the fine slopes of the greens, how you chip and putt, where the flag is today and how cold it is. So trust the order of the clubs more than the number of strokes. Start with a course you know well, and see if it plays it as you do.

## Without the page

```bash
node golf-film.mjs make
```

This films the round you changed last. To film another one, write its file before `make`. If the program is running already, the film is put in its list.

| Option | |
| --- | --- |
| `--size 3840x2160` | The size of the picture |
| `--fps 60` | Pictures a second: 24, 25, 30, 50 or 60 |
| `--fine 2` | How finely each picture is drawn, 1 to 4. 2 makes it from at least 4 samples, 3 from 9 and 4 from 16. Higher gives smoother edges and shadows, and takes longer. If the browser gives up, take a smaller `--size` |
| `--tracer none` | `tee` draws a thin line after the ball on tee shots, as on television. It is gone when the camera changes |
| `--crf 14` | How little the video is packed: 0 is without any loss, and higher is smaller |
| `--holes 1,4-6` | Only these holes |
| `--out film.mp4` | The name of the film. Without it, the film gets the name of the round and lies in the folder for films. The name says the size, the pictures a second, the detail and the line if they are not the usual ones, such as `-1920x1080-30.mp4` or `-3840x2160-60-detail-3-line.mp4` |
| `--films folder` | Where finished films are saved from now on. Without it, where you said the last time, and at first in [the usual folder](#where-things-are) |
| `--small` | A quick one in 1280 x 720 |
| `--rounds folder` | Where the rounds are, instead of [the usual folder](#where-things-are). Or set `FILM_ROUNDS` |

What stands in the table is what you get without options. Size, pictures a second, detail (`--fine`) and the line after the ball (`--tracer`) can also be chosen on the page. Set `CHROME` or `FFMPEG` if those programs are somewhere unusual, and `SOFT=1` to draw without the graphics card.

Each hole is filmed to a file of its own in a folder beside the round, whose name ends in `.parts`. If you stop the program, or change one hole, only what is missing is filmed the next time. If you change a score, the holes after it are filmed again too, as the picture shows how you stand. When a film of the whole round is ready, older versions of its holes in the same size and quality are deleted. You can delete the folder when you need no more films of the round.

If you run the program from the repository, a folder `rounds` there is left out of git, as the repository is public and a round has your name in it.

## Let it start with the computer

On Linux with systemd, save this as `~/.config/systemd/user/film.service`, with your own path to the program, and run `systemctl --user enable --now film`:

```ini
[Unit]
Description=Film your round

[Service]
Environment=NOOPEN=1
ExecStart=/usr/bin/env node %h/golf-film.mjs
Restart=on-failure

[Install]
WantedBy=default.target
```

Then open the page with `node golf-film.mjs`, or save its address as a bookmark. The address has a key in it, so keep it to yourself. Only programs on the same computer can reach the page.

## What you see

Each hole begins with all of it from high above the player, and its number, par, index and length in the middle of the picture. Then the camera comes down behind the player, a little to the right, and the tee shot is filmed from there until the ball comes down. The camera is wide for the swing and then zooms in after the ball, but stays wide if you have chosen a line after it. So are the other shots, but putts are seen from the front. A longer shot is caught by a camera in a tower, which is zoomed in on the ball in the air and opens up as it comes down, as on television. There is one tower by the green, and one on each side of the fairway where long shots come down. They stand in the same places for all of the hole, and the one that sees the ball best is used. If none of them does, a camera on the ground takes over. A chip or a pitch close to the green is filmed from the tower from beginning to end, if the player can be seen from there.

A shot that cost a penalty ends with a sign that says why. Nothing is in slow motion.

For each shot the tool tries many places for the camera, and takes the one that sees the most of the ball with the fewest trees in the way.

## How it looks

A game has to draw 60 pictures a second. A film doesn't, so it draws the same courses and players in a slower and better way:

- **Shadows** come from every tree on the hole and get softer the farther they fall.
- **Light** shines through leaves and grass, shows in the air between the trees, and glows around what is very bright.
- **Materials** are rough or smooth as in real life. Clubs, balls and windows mirror the sky, and ponds mirror all that is around them.
- **Grass** is real blades wherever the camera sees the ground, from the green to the woods. They are fine and close together near the camera, and wider and fewer farther off. Each has the colour of the ground where it stands, and bends in the wind.
- **Clouds and leaves** are finer, and conifers have real branches. Sand, water, turf and leaves fly in thousands of grains.
- **Motion blur** is as in a camera whose shutter is open for half of the time. Each picture is the mean of 4 samples or more, and up to 24 when a club or the camera moves fast.
- **Colours** are set at the end, as for a real film. The greens are calmer than in the game.
- **The ball** shines a little when it is high up, so that it can be followed against the clouds. It is as large as it really is, also far away, and the cameras zoom in to show it.

The game itself looks as before.

## Which graphics card is used

The page shows it under the progress of the film, and warns you if it is none.

- **Linux with a card from Nvidia:** that card, if its drivers are installed.
- **Linux with two cards, none of them from Nvidia:** the one that Linux picks, which may be the slower one. Setting `DRI_PRIME=1` when you start the program usually gives the other one.
- **Windows and Mac:** the program asks for the fastest one, but the system decides.

## What is real and what is not

- Every ball starts and ends where you put it. How it got there is worked out: the tool looks for a swing with your club that ends in the right place, with the flight, bounce and roll of the game, and stays out of the trees if it can.
- When no swing ends exactly there, the end of the flight is moved the last bit. That is mostly a few centimetres.
- A shot that went much too short for its club becomes a topped one, low along the ground, unless you have chosen another shape for it.
- If the ball can't get there with the shape you chose, it flies as usual, and the page says so. The player is right-handed, so a draw and a hook bend to the left.
- There is no wind in the shots, and the tees are where the game has them.
- Hybrids, a 7 wood and a 2 iron are hit with the game's closest club, but have their own name in the film.

## How it works

The page and what makes the films are two programs, which only have the folder of the rounds in common. The page writes there what is to be filmed, and the generator writes how it goes. So one can be changed, stopped or started without the other.

| File | |
| --- | --- |
| `film/film.js` | The command. Starts the page and the generator |
| `film/single.mjs`, `tools/pack.js` | The program as one file. `pack.js` packs everything behind `single.mjs`, which unpacks it, starts `film/film.js` and updates itself |
| `film/site.js` | What the page can ask for |
| `film/generator.js` | Makes the films in the queue, one after the other, with a hidden browser and ffmpeg. It can also be started alone |
| `film/queue.js` | The queue between them, as small files in the folder `.queue` beside the rounds |
| `film/rounds.js` | The files of the rounds and their films, and `.twin` with the clubs and the plans |
| `film/share.js` | Keeps rounds the same on the phone, the server and the generator. Used by the page and by the generator |
| `film/online.js` | Fetches rounds from the server, and decides what can be filmed already. Also the commands `link` and `unlink` |
| `film/options.js` | The options in the table above |
| `film/web.js` | A small web server for this computer only |
| `film/engine.js` | Loads what the film shares with the game, from the folder `js` |
| `film/round.js` | What is in the file of a round, and the balls and clubs that are suggested |
| `film/shots.js` | Finds the shots |
| `film/twin.js` | The sums behind the plan for a course. Runs in the page, and in workers beside it |
| `film/page/plan.js` | The page with the plan and the player's clubs |
| `film/page/ground.js` | Draws the ground of a hole, for both maps |
| `film/page/page.html`, `film/page/page.js`, `film/page/page.css` | The page with the holes, the scorecard and the films |
| `film/page/online.js` | The page on GitHub Pages: saves in the browser and on the server, and shows the devices. `tools/pages.js` puts it there |
| `film/page/live.js` | A hole that is marked while it is played, and the GPS |
| `film/page/sw.js`, `film/page/app.webmanifest` | Let the page on GitHub Pages open without a connection, and as an app |
| `film/page/card.js` | How the score, the penalties and the balls follow each other on the page, and how long a film may take |
| `film/render/screen.js` | Runs inside the game in a hidden browser, on a clock of its own. It draws one picture at a time and sends it, unpacked, to ffmpeg, so the film runs evenly however slow the computer is. Afterwards it makes the sound |
| `film/render/cameras.js` | Finds places for the cameras, where the ball can be seen and trees are not in the way |
| `film/render/look.js` | How the film is drawn, on top of the game's own `js/scene.js`. It changes some of the shaders there, and stops with an error if they no longer fit |

A hole is filmed again when something that decides how it looks has changed: `film/round.js`, `film/shots.js`, the folder `film/render`, or the folder `js` of the game. The other files can be changed without that. `node test/film.js`, `node test/balls.js`, `node test/queue.js`, `node test/online.js` and `node test/twin.js` test the film, see [the tests](../docs/testing.md).

To run it from the repository instead, such as when you change it:

```bash
git clone https://github.com/osbe/golf.git
cd golf
npm ci --prefix film
node film/film.js
```

It has the same options and uses the same folders. But if there is a folder `rounds` in the repository, as before, it uses that one. `node tools/pack.js golf-film.mjs` makes the single file. `node test/pack.js` tests it. A push to `main` puts it beside [the page](https://osbe.github.io/golf/film/).

Places are saved in the course's own metres, so a round still fits if the map of the course gets better.
