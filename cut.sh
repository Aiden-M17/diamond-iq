#!/usr/bin/env bash
# Trims openly licensed film listed in cuts.tsv. Each source is fetched once, one at a time, and a request to wait is honored.
set -uo pipefail
mkdir -p film posters
UA="DiamondIQ-film-trim/1.0"; TMP="${RUNNER_TEMP:-/tmp}"; : > report.txt
say() { echo "$*" | tee -a report.txt; }
good() { [[ -s "film/$1.mp4" && $(stat -c %s "film/$1.mp4") -gt 5000 ]]; }
save() { git add film posters report.txt; git diff --cached --quiet || { git commit -qm "Add trimmed clips"; git push -q; }; }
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
  while IFS=$'\t' read -r id u first count fps filter crf; do
    [[ $u == "$url" ]] || continue; good "$id" && continue
    start=$(awk -v k="$first" -v f="$fps" 'BEGIN{split(f,a,"/"); if(a[2])f=a[1]/a[2]; t=(k-0.5)/f; printf "%.4f", t<0?0:t}')
    vf="setpts=N/($fps)/TB"; [[ $filter != "-" ]] && vf="$filter,$vf"
    ffmpeg -nostdin -hide_banner -loglevel error -y -ss "$start" -i "$TMP/source" -an -sn -dn -map_metadata -1 \
      -filter_complex "[0:v:0]$vf,scale='min(1280,iw)':-2,format=yuv420p[v]" -map "[v]" -frames:v "$count" -r "$fps" \
      -c:v libx264 -preset slow -crf "${crf:-23}" -g 6 -bf 0 -movflags +faststart "film/$id.mp4"
    if good "$id"; then
      ffmpeg -nostdin -loglevel error -y -i "film/$id.mp4" -frames:v 1 -vf "scale='min(960,iw)':-2" -c:v libwebp -quality 70 "posters/$id.webp"
      say "$id ok start=$start $(ffprobe -v error -select_streams v -count_frames -show_entries stream=width,height,avg_frame_rate,nb_read_frames -of csv=p=0 "film/$id.mp4") $(stat -c %s "film/$id.mp4")"
    else say "$id failed"; fi
  done < cuts.tsv
  save; sleep 10
done < <(cut -f2 cuts.tsv | awk '!s[$0]++')
save
