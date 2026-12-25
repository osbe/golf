# The courses

- **Nicklastorp**: a model of the real course of Nicklastorp Golfklubb in Karlskrona, Sweden. Par 71, with white, yellow, blue, red and orange tees.
- **Trummenäs**: a model of the real course of Trummenäs Golfklubb by the sea east of Karlskrona. Par 72, with the same five tees.
- **Carlskrona**: a model of the real course of Carlskrona Golfklubb on the island of Almö, west of Karlskrona. Par 70, with the same five tees. Holes 15 and 16 are played along the sea.
- **Sölvesborg**: a model of the real course of Sölvesborgs Golfklubb, flat, between pines and the sea. Its 14th is the hole by the sea from 2022, traced from the aerial photo, as OpenStreetMap still has the old one, now the club's bonus hole. Par 72.
- **Ronneby**: a model of the real course of Ronneby Golfklubb, by the river. Par 70.
- **Karlshamn, Gamla** and **Karlshamn, Nya**: models of the two real courses of Karlshamns Golfklubb. Both par 72.
- **Olofström**: a model of the real course of Boa Golfklubb. Par 71.
- **Möre**: a neighbour in Småland, just north-east of Blekinge: a model of the real course of Möre Golfklubb, along the river Bruatorpsån. Par 72. It is not part of the tours.

![The tee of the 4th at Nicklastorp, with the lake on the left](nicklastorp-4.jpg)

## How real are they?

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

To rebuild a course file from the sources, see [tools/README.md](../tools/README.md).
