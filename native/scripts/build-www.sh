#!/usr/bin/env bash
# Assembles the www/ folder Capacitor ships: the SuraObd2 web app + the native BLE bridge.
# Run from the native/ directory:  npm run build:www
set -e
cd "$(dirname "$0")/.."

SRC=".."   # the obd-scanner folder that holds index.html

mkdir -p www
cp "$SRC/index.html" "$SRC/manifest.webmanifest" "$SRC/apple-touch-icon.png" \
   "$SRC/favicon-32.png" "$SRC/icon-192.png" "$SRC/icon-512.png" www/
cp -r "$SRC/fonts" www/

# Bundle the BLE bridge into www/ble-bridge.js
npm run build:bridge

# Inject the bridge <script> into www/index.html once (so it loads inside the app).
if ! grep -q 'ble-bridge.js' www/index.html; then
  # Works with GNU sed; on macOS use:  sed -i '' 's#...#...#'  (see BUILD-NATIVE.md)
  sed -i 's#</body>#<script type="module" src="ble-bridge.js"></script>\n</body>#' www/index.html
fi

echo "www/ is ready. Next: npx cap sync"
