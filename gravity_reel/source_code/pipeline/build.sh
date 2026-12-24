#!/bin/bash
# Full build: narration -> captions -> score/mix -> human passes -> shader plates -> Remotion edit -> master encode.
set -euo pipefail
export REEL_WORK=${REEL_WORK:-/opt/w}; HERE=$(cd "$(dirname "$0")/.." && pwd); W=$REEL_WORK
export NODE_PATH="$HERE/remotion/node_modules:${NODE_PATH:-}"
python3 "$HERE/audio/narration.py"; python3 "$HERE/audio/subtitles.py"; python3 "$HERE/audio/sound.py"
"$W/blender/blender" -b -P "$HERE/blender/s3_jump.py"; "$W/blender/blender" -b -P "$HERE/blender/s8_evolve.py"
for s in s1 s2 s3 s4a s4b s5 s6 s7 s8a s8b; do node "$HERE/pipeline/render.js" $s; done
"$HERE/pipeline/master.sh"
