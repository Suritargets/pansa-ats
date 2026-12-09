#!/usr/bin/env bash
# Rendert video.html frame voor frame (deterministisch via ?t=) en maakt er met ffmpeg een mp4 van.
# Gebruik: ./render.sh [uitvoer.mp4]   — vereist chromium en ffmpeg. 15 fps, 32 s, 1280x720.
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-pansa-ats-rondleiding.mp4}"
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
python3 - "$W" <<'PY'
import base64,sys
s=open('video.html').read()
for n in ['teko','montserrat-italic','montserrat']:
    s=s.replace(f'url(fonts/{n}.woff2)','url(data:font/woff2;base64,'+base64.b64encode(open(f'fonts/{n}.woff2','rb').read()).decode()+')')
open(sys.argv[1]+'/v.html','w').write(s)
PY
cp hero.jpg logo.png "$W"/
FPS=15; N=$((32*FPS))
seq 0 $((N-1)) | xargs -P 6 -I{} sh -c 't=$(python3 -c "print(round({}/'$FPS',4))"); chromium --headless --no-sandbox --disable-gpu --hide-scrollbars --window-size=1280,720 --virtual-time-budget=2500 --screenshot='"$W"'/f$(printf %04d {}).png "file://'"$W"'/v.html?t=$t" >/dev/null 2>&1'
ffmpeg -y -loglevel error -framerate $FPS -i "$W"/f%04d.png -c:v libx264 -pix_fmt yuv420p -crf 20 "$OUT"
echo "klaar: $OUT"
