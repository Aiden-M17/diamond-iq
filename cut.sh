#!/usr/bin/env bash
# Trims openly licensed film listed in cuts.tsv. Each source is fetched once, one at a time, and a request to wait is honored.
set -uo pipefail
mkdir -p film posters
UA="DiamondIQ-film-trim/1.0"; TMP="${RUNNER_TEMP:-/tmp}"; : > report.txt
say() { echo "$*" | tee -a report.txt; }
# The key for a softened clip also covers the way it is softened (SOFT), so a better method makes new cuts.
SOFT=ball-1
row() { { grep -P "^$1\t" cuts.tsv; [[ $(grep -P "^$1\t" cuts.tsv | cut -f8) == auto:* ]] && echo $SOFT; } | sha256sum | cut -c1-16; }
# A clip is current when its key file matches its row in cuts.tsv, so changing a row makes a new cut.
good() { [[ -s "film/$1.mp4" && $(stat -c %s "film/$1.mp4") -gt 5000 && $(cat "keys/$1" 2>/dev/null) == "$(row "$1")" ]]; }
save() { mkdir -p keys reports; cp report.txt "reports/${SHARD:-0}.txt"; git add film posters keys reports; git diff --cached --quiet || { git commit -qm "Add trimmed clips"; for n in 1 2 3 4 5; do git pull -q --rebase --autostash && git push -q && return 0; sleep 5; done; echo 'could not push'; LOST=1; }; }
fetch() {
  local url=$1 out=$2 code wait try
  for try in 1 2 3 4 5 6; do
    code=$(curl -sS -A "$UA" -D "$TMP/head" -o "$out" -w '%{http_code}' "$url") && [[ $code == 200 ]] && return 0
    wait=$(awk 'tolower($1)=="retry-after:"{print $2+0}' "$TMP/head" | tail -1); say "waiting: $code retry-after ${wait:-none}"
    [[ $code == 429 || $code == 503 ]] || return 1
    sleep $(( ${wait:-600} + 15 ))
  done
  return 1
}
while read -r url; do
  need=0; while IFS=$'\t' read -r id u _; do [[ $u == "$url" ]] && ! good "$id" && need=1; done < cuts.tsv
  [[ $need == 1 ]] || continue
  if ! fetch "$url" "$TMP/source"; then say "could not fetch $url"; save; continue; fi
  while IFS=$'\t' read -r id u first count fps filter crf soft; do
    [[ $u == "$url" ]] || continue; good "$id" && continue
    [[ $fps == src ]] && fps=$(ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate -of csv=p=0 "$TMP/source" | tr -d ',' | head -1)
    [[ $first == @* ]] && first=$(awk -v t="${first#@}" -v f="$fps" 'BEGIN{split(f,a,"/"); if(a[2])f=a[1]/a[2]; printf "%d", t*f+0.5}')
    [[ $count == *s ]] && count=$(awk -v t="${count%s}" -v f="$fps" 'BEGIN{split(f,a,"/"); if(a[2])f=a[1]/a[2]; printf "%d", t*f+0.5}')
    start=$(awk -v k="$first" -v f="$fps" 'BEGIN{split(f,a,"/"); if(a[2])f=a[1]/a[2]; t=(k-0.5)/f; printf "%.4f", t<0?0:t}')
    vf="setpts=N/($fps)/TB"; [[ $filter != "-" ]] && vf="$filter,$vf"
    to="film/$id.mp4"; q=${crf:-23}; [[ ${soft:--} != "-" ]] && { to="$TMP/raw.mp4"; q=12; }
    ffmpeg -nostdin -hide_banner -loglevel error -y -ss "$start" -i "$TMP/source" -an -sn -dn -map_metadata -1 \
      -filter_complex "[0:v:0]$vf,scale='min(1280,iw)':-2,format=yuv420p[v]" -map "[v]" -frames:v "$count" -r "$fps" \
      -c:v libx264 -preset slow -crf "$q" -g 6 -bf 0 -movflags +faststart "$to"
    [[ ${soft:--} != "-" ]] && { mkdir -p logs; IFS=' ' python3 soften.py "$TMP/raw.mp4" "film/$id.mp4" "$fps" "${crf:-23}" $soft || { say "$id could not be softened"; continue; }; }
    mkdir -p keys; row "$id" > "keys/$id"
    if good "$id"; then
      ffmpeg -nostdin -loglevel error -y -i "film/$id.mp4" -frames:v 1 -vf "scale='min(960,iw)':-2" -c:v libwebp -quality 70 "posters/$id.webp"
      say "$id ok start=$start $(ffprobe -v error -select_streams v -count_frames -show_entries stream=width,height,avg_frame_rate,nb_read_frames -of csv=p=0 "film/$id.mp4") $(stat -c %s "film/$id.mp4")"
    else say "$id failed"; fi
  done < cuts.tsv
  save; sleep 10
done < <(cut -f2 cuts.tsv | awk '!s[$0]++' | awk -v n="${SHARDS:-1}" -v i="${SHARD:-0}" 'NR%n==i')
save
exit ${LOST:-0}
