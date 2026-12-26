#!/bin/sh
# Copies everything the server has saved into one file for today, and keeps the latest ones. Runs every night on the Pi, see helm/golf.
# DATA: the server's folder. BACKUP: where the copies go. KEEP: how many of them.
# To restore: stop the server, empty its folder, and unpack a copy there with tar -xzf.
set -eu
data=${DATA:-/data} to=${BACKUP:-/backup} keep=${KEEP:-30}
umask 077
[ -n "$(ls "$data")" ] || { echo "nothing in $data, so nothing is copied and no old copy is removed"; exit 1; }
file=$to/golf-$(date +%F).tar.gz
tar -czf "$file.part" -C "$data" --exclude '*.tmp' --exclude lost+found --exclude ./.backup .   # the server writes to .tmp and then renames, so every other file is whole
tar -tzf "$file.part" > /dev/null
mv "$file.part" "$file"
ls "$to" | grep -E '^golf-[0-9]{4}-[0-9]{2}-[0-9]{2}\.tar\.gz$' | sort -r | tail -n +$((keep + 1)) | while read -r old; do rm "$to/$old"; done
: > "$data/.backup"   # its time says when the latest good copy was made, see api/health in server.js
echo "$file, $(wc -c < "$file") bytes, $(ls "$to" | grep -c '^golf-.*gz$') copies"
