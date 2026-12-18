#!/usr/bin/env bash
# Social video for one How It Works page: thumbnail (first 0.4 s) + 6 filmed demos + end card + music made for it.
# Usage: scripts/social/make-video.sh <slug>   (needs docs/social/<slug>.json, a built dist/ and ffmpeg; see docs/SOCIAL-VIDEO-GUIDE.md)
set -euo pipefail
SLUG="$1"; ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$ROOT"
PLAN="docs/social/$SLUG.json"; WORK="/tmp/social-$SLUG"; OUTDIR="${OUTDIR:-/mnt/user-data/outputs}"
mkdir -p "$WORK" "$OUTDIR"
npx astro preview --port 4340 > "$WORK/preview.log" 2>&1 & PV=$!
trap 'kill $PV 2>/dev/null || true' EXIT
for i in $(seq 1 60); do curl -sf -o /dev/null "http://localhost:4340/how-it-works/$SLUG/" && break; sleep 0.5; done
node scripts/social/thumb-hiw.mjs "$PLAN" "$WORK/thumbnail.png"
node scripts/social/film-hiw.mjs "$PLAN" "$WORK/frames"
SECS=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$WORK/frames/meta.json')).seconds.toFixed(2))")
python3 scripts/social/music.py "$SECS" "$WORK/music.wav"
ffmpeg -v error -y -loop 1 -framerate 30 -t 0.4 -i "$WORK/thumbnail.png" -framerate 30 -i "$WORK/frames/%05d.jpg" -i "$WORK/music.wav" \
  -filter_complex "[0:v]scale=1080:1350,format=yuv420p,setsar=1[a];[1:v]scale=1080:1350,format=yuv420p,setsar=1[b];[a][b]concat=n=2:v=1:a=0[v]" \
  -map "[v]" -map 2:a -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -shortest -movflags +faststart \
  "$OUTDIR/$SLUG-how-it-works.mp4"
cp "$WORK/thumbnail.png" "$OUTDIR/$SLUG-how-it-works-thumbnail.png"
echo "video: $OUTDIR/$SLUG-how-it-works.mp4 ($SECS s)"; echo "thumbnail: $OUTDIR/$SLUG-how-it-works-thumbnail.png"; echo "frames: $WORK/frames"
