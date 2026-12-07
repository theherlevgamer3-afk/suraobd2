# SuraObd2 — Security & Privacy

Last reviewed: 2026-12-07

## The honest headline

No software can promise "no virus or malware can ever get in" — anyone who
promises that is selling something. What a well-built app *can* do is make the
attack surface as small as possible and give users a way to verify that what
they downloaded is exactly what we published. SuraObd2 is built that way, and
this document lists exactly what is done and what you still need to do.

## Why this app is low-risk by design

- **No backend, no account, no database.** The app is a single static HTML
  file plus fonts and icons. There is no server to breach and no stored
  user data to steal.
- **No tracking.** No analytics, no cookies, no ads, no third-party scripts.
  Nothing is loaded from a CDN — all JavaScript is inline and all fonts are
  shipped with the app, so there is not even a request to Google Fonts.
- **Everything stays on the device.** Scan history, settings and your own car
  photos live only in the browser's local storage on your device.
- **The one optional network feature is off by default.** A VIN/model + photo
  lookup can be switched on in Settings; only then does the app contact the US
  NHTSA VIN database and Wikimedia Commons. This is disclosed in the app's
  Privacy section and the toggle itself.

## Hardening applied to the web app

- **Strict Content-Security-Policy** (meta tag): `default-src 'self'`. Scripts
  and styles are same-origin only (plus the app's own inline code). The only
  permitted outbound connections are the opt-in lookup hosts
  (`vpic.nhtsa.dot.gov`, `*.wikimedia.org`). `object-src 'none'`,
  `base-uri 'self'`, `form-action 'none'`, `frame-src 'none'`. This blocks
  injected scripts, data exfiltration to unknown hosts, and clickjacking via
  embedded frames.
- **`X-Content-Type-Options: nosniff`** and **`referrer: no-referrer`** — the
  browser won't second-guess content types, and outbound links (e.g. the
  donate link) leak no referrer URL.
- **Output encoding.** All external/decoded data (VIN decode results, model
  names) is HTML-escaped via `esc()` before it touches the DOM — no XSS path
  from the lookup APIs.

## Hardening applied to the desktop app (Electron)

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`,
  `webviewTag: false`, `webSecurity: true` — the page cannot reach Node.js,
  the filesystem, or `child_process`.
- **Permissions are allow-listed** to Bluetooth and geolocation only; camera,
  microphone, USB, HID, MIDI and notifications are denied.
- **Network allow-list.** A `webRequest` filter cancels every request that is
  not the local app file or one of the three permitted lookup hosts.
- **No remote navigation.** `will-navigate` and `setWindowOpenHandler` keep the
  window pinned to the local app; external links open in the user's real
  browser instead of inside the app.
- **Single-instance lock** so a second launch can't inject switches.

## Hardening applied to the mobile app (Capacitor)

- `cleartext: false` (HTTPS only), `allowMixedContent: false`.
- `allowNavigation` limited to the three lookup hosts.
- iOS `limitsNavigationsToAppBoundDomains: true`.
- Android remote web-contents debugging disabled in release builds.

## What YOU should do for distribution integrity

These are the steps that stop a tampered or fake installer reaching your users.
They mostly cost money or require accounts, so they're your call:

1. **Publish SHA-256 checksums** for every installer on the GitHub Release.
   This is free and lets anyone verify a download byte-for-byte. The release
   workflow (see `BUILD-*.md`) can generate a `SHA256SUMS.txt` automatically.
   Users verify with `shasum -a 256 SuraObd2.dmg` (Mac/Linux) or
   `Get-FileHash SuraObd2-Setup.exe` (Windows).
2. **Code-sign + notarize the macOS app** with an Apple Developer ID
   (~$99/year). Without it, macOS Gatekeeper warns users the app is from an
   "unidentified developer." Signing + notarization removes the warning and
   proves the file is unmodified.
3. **Code-sign the Windows .exe** with an Authenticode certificate. Without it,
   SmartScreen warns on first run. An OV certificate is the cheaper option; an
   EV certificate clears SmartScreen immediately.
4. **Build only in CI, never hand-upload.** Building on GitHub Actions clean
   runners (not a personal laptop) means no local malware can be baked into the
   installer. Pin each Action to a commit SHA, grant the workflow
   `contents: write` and nothing more.
5. **Lock the supply chain.** Commit `package-lock.json`, run `npm audit` in
   CI, and turn on Dependabot so a vulnerable Electron/Capacitor dependency is
   flagged automatically.
6. **Never ask users to disable their antivirus or Gatekeeper.** A legitimate,
   signed app never needs that.

## What this app will never do

It never reads files outside its own folder, never runs commands on your
machine, never phones home, and never collects personal data. If a future
build needs any of that, it belongs in this document first.
