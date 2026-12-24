#!/bin/bash
# Remotion render (visually lossless intermediate) -> H.264 High / AAC stereo master for Instagram.
set -euo pipefail
W=${REEL_WORK:-/opt/w}; HERE=$(cd "$(dirname "$0")/.." && pwd); CHROME=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p "$W/public"; ln -sfn "$W/plates" "$W/public/plates"; cp "$W/vo/mix.wav" "$W/public/mix.wav"; cd "$HERE/remotion"
npx remotion render src/index.ts GravityReel "$W/edit.mp4" --public-dir="$W/public" --browser-executable="$CHROME" --codec=h264 --crf=12 --x264-preset=veryfast --image-format=jpeg --jpeg-quality=96 --color-space=bt709 --concurrency=${CONC:-4} --log=error --muted
ffmpeg -y -loglevel error -i "$W/edit.mp4" -i "$W/vo/mix.wav" -map 0:v -map 1:a -c:v libx264 -preset medium -profile:v high -level 4.2 -crf 19 -maxrate 16M -bufsize 24M -g 60 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -r 30 -c:a aac -b:a 256k -ar 48000 -ac 2 -t 60 -movflags +faststart "$HERE/../final_reel.mp4"
