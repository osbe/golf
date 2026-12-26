#!/bin/sh
# sh test/image.sh <image>: starts the container the way it runs on the Pi and asks it for the game.
set -eu
id=$(docker run -d --read-only --tmpfs /data:uid=1000,gid=1000 --tmpfs /backup:uid=1000,gid=1000 --cap-drop ALL -e BASE=/golf -e METRICS=9100 -p 127.0.0.1::8000 "$1")
trap 'docker logs "$id"; docker rm -f "$id" > /dev/null' EXIT
at=http://$(docker port "$id" 8000/tcp)
for _ in $(seq 30); do curl -fsS "$at/healthz" 2> /dev/null && break; sleep 1; done
want=$(grep -oPm1 'name="version" content="\K[0-9]+' index.html)
curl -fsS "$at/golf/api/hello" | grep -F "\"v\":$want}"
# every file the page and the server need is in the image
for f in $(grep -oP '(src|href)="\K[^"#:]+(?=")' index.html); do curl -fsS -o /dev/null "$at/golf/$f" || { echo "missing: $f"; exit 1; }; done
curl -fsS "$at/golf/visits" | grep -q '<title>Visits'
docker exec "$id" wget -qO- http://127.0.0.1:9100/metrics | grep -q '^golf_players_online 0'
docker exec "$id" node server/visits.js | grep -q '/golf/visits#'
docker exec "$id" sh -c 'echo {} > /data/X.json && sh server/backup.sh && sh server/backup.sh'   # with the small shell and tar that the image has
curl -fsS "$at/golf/api/health" | grep -F '"backup":0'
echo 'image ok'
