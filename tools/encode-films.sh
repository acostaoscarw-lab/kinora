#!/bin/bash
# Segunda versión: más liviana para caber en 256 MB (2 calidades, audio por calidad).
set -e
OUT=${OUT:-media}
enc() { id=$1; in=$2; w1=$3; b1=$4; w2=$5; b2=$6
  d=$OUT/$id; rm -rf $d; mkdir -p $d/hi $d/lo
  ffmpeg -v error -y -i "$in" -filter_complex "[0:v]split=2[a][b];[a]scale=$w1:-2[v1];[b]scale=$w2:-2[v2]" \
    -map "[v1]" -map 0:a:0 -map "[v2]" -map 0:a:0 \
    -c:v libx264 -preset slow -profile:v main -pix_fmt yuv420p -g 48 -keyint_min 48 -sc_threshold 0 \
    -b:v:0 ${b1}k -maxrate:v:0 $((b1*14/10))k -bufsize:v:0 $((b1*2))k \
    -b:v:1 ${b2}k -maxrate:v:1 $((b2*14/10))k -bufsize:v:1 $((b2*2))k \
    -c:a aac -ac 2 -b:a:0 56k -b:a:1 40k \
    -f hls -hls_time 10 -hls_playlist_type vod -hls_segment_filename "$d/%v/s%03d.ts" \
    -master_pl_name master.m3u8 -var_stream_map "v:0,a:0,name:hi v:1,a:1,name:lo" "$d/%v/index.m3u8"
  echo "encoded $id"
}
enc bbb big_buck_bunny_720p_h264.mov 960 430 480 110 &
enc ed elephantsdream-720-h264-st-aac.mov 720 400 400 110 &
wait
enc tos tears_of_steel_720p.mov 960 430 480 110 &
enc sintel Sintel.2010.720p.mkv 960 430 480 110 &
wait
echo ALLDONE
