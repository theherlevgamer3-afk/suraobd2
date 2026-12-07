# Build the SuraObd2 desktop app (.dmg for macOS)

This produces a **double-click .dmg installer** for macOS (and can also build a
Windows .exe and a Linux AppImage). It wraps the SuraObd2 web app in Electron,
whose Chromium engine supports **Web Bluetooth**, so your ELM327 adapter connects
— no browser needed.

## 0. What you need

- A **Mac** (to build a macOS .dmg) with **Node.js 18+** installed.
- That's all for a personal/unsigned build. For a .dmg other people can open
  without macOS warnings you also need an **Apple Developer account ($99/yr)** —
  see "Signing & notarizing" below.

## 1. Build it

```bash
cd desktop
npm install
npm run dist:mac
```

The installer appears in **`desktop/dist/`** as `SuraObd2-1.0.0.dmg` (or similar).
Double-click it, drag SuraObd2 to Applications, done.

To try it without packaging first: `npm start`.

Windows / Linux (run on that OS): `npm run dist:win` / `npm run dist:linux`.

## 2. First launch on macOS (unsigned build)

An unsigned app is blocked by Gatekeeper the first time. Either:

- **Right-click** the app in Applications → **Open** → **Open** in the dialog, or
- **System Settings → Privacy & Security** → scroll to the blocked-app notice →
  **Open Anyway**.

macOS will then ask for **Bluetooth permission** the first time you connect an
adapter — allow it.

## 3. Connecting an adapter

Open SuraObd2 → **Bluetooth LE adapter**. The desktop app auto-selects the first
BLE adapter it sees (it prefers names like *OBD, ELM, Vgate, Veepeak, VLink*). If
you have more than one BLE device nearby, keep only the adapter powered on while
connecting. (The chooser logic is in `main.js` → `select-bluetooth-device` if you
want to change it.)

## 4. Signing & notarizing (so others can open it cleanly) — optional

Without this, anyone you send the .dmg to must do the right-click→Open step above.
To remove that:

1. Join the **Apple Developer Program** ($99/yr) and create a *Developer ID
   Application* certificate in your Mac's Keychain.
2. Add notarization credentials and let electron-builder sign + notarize:

   ```bash
   export APPLE_ID="you@example.com"
   export APPLE_APP_SPECIFIC_PASSWORD="xxxx-xxxx-xxxx-xxxx"
   export APPLE_TEAM_ID="YOURTEAMID"
   npm run dist:mac
   ```

   electron-builder signs and notarizes automatically when these are set and a
   Developer ID certificate is in the Keychain. (For Bluetooth, hardened runtime
   is on by default; the Info.plist Bluetooth string is already included.)

## 4b. Signing & notarizing in GitHub Actions (automatic releases)

The release workflow (`.github/workflows/release.yml`) already reads signing
credentials from GitHub **repository secrets** and passes them to
electron-builder + the `build/notarize.js` hook. **With no secrets set, builds
stay unsigned and still work** — add the secrets and the next release is signed
and notarized automatically, no code changes needed.

Add these under **repo → Settings → Secrets and variables → Actions → New
repository secret**:

| Secret | What it is |
| --- | --- |
| `APPLE_ID` | your Apple account email |
| `APPLE_APP_SPECIFIC_PASSWORD` | an app-specific password from appleid.apple.com → Sign-In and Security |
| `APPLE_TEAM_ID` | your 10-character Developer Team ID (membership page) |
| `MAC_CSC_LINK` | your *Developer ID Application* certificate exported as a `.p12`, then base64-encoded (`base64 -i cert.p12 \| pbcopy`) |
| `MAC_CSC_KEY_PASSWORD` | the password you set when exporting that `.p12` |

For a signed **Windows** `.exe`, add `WIN_CSC_LINK` (your code-signing
certificate as base64 `.p12`) and `WIN_CSC_KEY_PASSWORD`. Linux AppImages are
not signed this way and need nothing.

After adding the secrets, cut a new release (e.g. tag `v1.0.1`) and the
installers come out signed — no Gatekeeper or SmartScreen warnings.

## 5. Hosting the download

Put the `.dmg` anywhere and share the link — your own site, GitHub Releases,
Google Drive, Dropbox. There's no store or review for a direct .dmg download.

## Notes

- The app loads the web UI from `app/`. When you update SuraObd2, re-run
  `npm run dist:mac` (it recopies the latest web files first).
- The icon comes from `build/icon.png` (the 512px gauge icon). For a crisper
  result you can replace it with a 1024×1024 PNG.
- Serial (USB/classic Bluetooth) is browser-only and not part of this desktop
  build; the desktop app uses BLE, same as the phone apps.
