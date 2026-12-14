#!/bin/sh
set -eu
cd "$(dirname "$0")"
: "${FFMPEG:=ffmpeg}"
export FFMPEG
seconds="${SECONDS_TO_RENDER:-50}"
python3 mix_audio.py
W="${W:-1080}" H="${H:-1920}" node render.mjs video coffee-silent 30 0 "$seconds"
"$FFMPEG" -nostdin -v error -y -i renders/coffee-silent.mp4 -i mix.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -t "$seconds" \
  -bsf:v h264_metadata=video_full_range_flag=0:colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
  -movflags +faststart renders/coffee.mp4
