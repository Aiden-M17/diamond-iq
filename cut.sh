#!/usr/bin/env bash
# Trims openly licensed film listed in cuts.tsv. One request at a time. Stops if the source asks us to slow down.
set -uo pipefail
mkdir -p film posters
UA="DiamondIQ-film-trim/1.0"
while IFS=$'\t' read -r id url first count fps filter; do
  [[ -z "$id" || "$id" == \#* || -s "film/$id.mp4" ]] && continue
  start=$(awk -v k="$first" -v f="$fps" 'BEGIN{t=(k-0.5)/f; printf "%.4f", t<0?0:t}')
  vf="setpts=N/($fps)/TB"; [[ "$filter" != "-" ]] && vf="$filter,$vf"
  log=$(ffmpeg -nostdin -hide_banner -loglevel error -y -user_agent "$UA" -ss "$start" -i "$url" -an -sn -dn -map_metadata -1 \
    -filter_complex "[0:v:0]$vf,scale='min(1280,iw)':-2,format=yuv420p[v]" -map "[v]" -frames:v "$count" -fps_mode passthrough \
    -c:v libx264 -preset slow -crf 23 -g 6 -bf 0 -movflags +faststart "film/$id.tmp.mp4" 2>&1 | tail -c 600)
  if [[ -s "film/$id.tmp.mp4" ]] && ffprobe -v error "film/$id.tmp.mp4"; then
    mv "film/$id.tmp.mp4" "film/$id.mp4"
    ffmpeg -nostdin -loglevel error -y -i "film/$id.mp4" -frames:v 1 -vf "scale='min(960,iw)':-2" -c:v libwebp -quality 70 "posters/$id.webp"
    echo "$id ok $(ffprobe -v error -select_streams v -count_frames -show_entries stream=width,height,avg_frame_rate,nb_read_frames -of csv=p=0 "film/$id.mp4") $(stat -c %s "film/$id.mp4")" | tee -a report.txt
  else
    rm -f "film/$id.tmp.mp4"
    echo "$id failed: ${log//$'\n'/ }" | tee -a report.txt
    if grep -q 429 <<<"$log"; then echo "Source asked us to slow down. Stopping." | tee -a report.txt; break; fi
  fi
  sleep 3
done < cuts.tsv
