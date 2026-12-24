#!/bin/bash
# Fetch tools and source material into $REEL_WORK (default /opt/w). About 2.5 GB on disk. Linux x64.
set -euo pipefail
export REEL_WORK=${REEL_WORK:-/opt/w}; HERE=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$REEL_WORK"/{dl,tex,vo,logs,mhsys,public/fonts}; cd "$REEL_WORK"
get(){ [ -s "$2" ] || curl -fL --retry 3 -o "$2" "$1"; }
get https://download.blender.org/release/Blender4.5/blender-4.5.18-linux-x64.tar.xz dl/blender.tar.xz &
get https://extensions.blender.org/download/sha256:c075b3e9b94b8e5556a5f03f4653602d02ea306de08126e8f55ed6dee28a2dad/add-on-mpfb-v2.0.18.zip dl/mpfb.zip &
get http://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip dl/mhsys.zip &
get https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin dl/voices.bin &
get https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx dl/kokoro.onnx &
wait
cp -n "$HERE"/../assets/textures/*.jpg tex/; cp -n "$HERE"/../assets/fonts/*.woff2 public/fonts/
[ -d blender ] || { tar xf dl/blender.tar.xz; mv blender-4.5.18-linux-x64 blender; }
blender/blender -b --command extension install-file -r user_default -e dl/mpfb.zip
[ -d mhsys/skins ] || (cd mhsys && python3 -m zipfile -e ../dl/mhsys.zip .)
pip install numpy scipy soundfile pyloudnorm kokoro-onnx faster-whisper
(cd "$HERE/remotion" && npm install)
