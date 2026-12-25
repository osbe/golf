# Rebuild the course data

## Every course except Nicklastorp

`course.py` builds a course from a folder with two files: `config.py` (where it is, the scorecard, and points read by eye from the course guide) and `contours.csv` (points on the height contours). Run it in an empty work folder, with `tools` being the path to this folder.

```bash
pip install numpy scipy pillow rasterio shapely requests pyarrow
```

```bash
python tools/course.py trummenas fetch
```

```bash
python tools/course.py trummenas build
node tools/courses.js
```

A course by the sea can also have `sea.json`: the shore as shapes, which makes the sea a water hazard. Carlskrona has one. With `RIVER` set to a height, it is a river instead, as at Ronneby.

`config.py` can also have:

| Name | What it does |
| --- | --- |
| `DRAWN`, `DITCHES`, `LINES` | shapes, ditches and lines of play traced by eye, in metres from the origin |
| `DROP` | OpenStreetMap shapes to leave out |
| `RING`, `OOBHOLES`, `EDGE` | the out of bounds line, the holes that use it, and other lines for some holes |
| `OOBGAP` | leaves out the boundary where it is this close to the line of play |
| `RAISE` | builds up every green by this much, in metres |
| `FLOOR` | the lowest height of the ground, for flat land with no contours |

`fetch` can take the names of the parts to download, such as `fetch houses`.

`contours.csv` and `sea.json` were read once off Lantmäteriet's public map. The guide's pictures are not included.

## Nicklastorp

These scripts download the open data and write `js/nicklastorp.js`. Run them in an empty work folder, with `tools` being the path to this folder.

```bash
pip install numpy scipy pillow rasterio shapely requests pyarrow
```

```bash
curl -o osm.xml "https://www.openstreetmap.org/api/0.6/map?bbox=15.534,56.2185,15.5585,56.2305"
```

```bash
python tools/overture.py theme=base/type=land_use/ 15.45,56.12,15.75,56.26 lu.json
```

```bash
python tools/overture.py theme=buildings/type=building/ 15.534,56.2185,15.5585,56.2305 o_bld.json
```

```bash
python tools/rasters.py
```

```bash
python tools/terrain.py
```

```bash
python tools/build.py
```

`contours.csv` holds points on the 5 m height contours of Lantmäteriet's public map, read off the map once. `ground.py` lays the ground through them.

`overture.py` names one Overture release at the top. Old releases are removed after a while, so change it to a current one if the download fails.

The scorecard, and the points read from the club's course guide, are written into `build.py`. The guide's pictures are not included.
