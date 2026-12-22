# Rebuild the Nicklastorp data

These scripts download the open data and write `js/nicklastorp.js`. Run them in an empty work folder, with `tools` being the path to this folder.

```bash
pip install numpy pillow rasterio shapely requests pyarrow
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

`overture.py` names one Overture release at the top. Old releases are removed after a while, so change it to a current one if the download fails.

The scorecard, and the points read from the club's course guide, are written into `build.py`. The guide's pictures are not included.
