#!/usr/bin/env bash
# Copies the SuraObd2 web app into desktop/app/ (what Electron loads) and the
# icon into desktop/build/. Run from the desktop/ folder: npm run copy:app
set -e
cd "$(dirname "$0")/.."

SRC=".."   # the obd-scanner folder that holds index.html

mkdir -p app build
cp "$SRC/index.html" "$SRC/manifest.webmanifest" "$SRC/apple-touch-icon.png" \
   "$SRC/favicon-32.png" "$SRC/icon-192.png" "$SRC/icon-512.png" app/
cp -r "$SRC/fonts" app/

# App icon for electron-builder (512x512 PNG; builder generates .icns/.ico).
cp "$SRC/icon-512.png" build/icon.png

echo "app/ and build/icon.png ready. Next: npm run dist:mac"
