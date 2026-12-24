# Updates from inside the app

Reference: Adhkār `web/js/update.js` (shared interface), `android/src/com/adhkar/app/Updater.java`,
`windows/app/src/update.rs`, the bridge methods `updateCan`, `updateCheck`, `updateGet`.
Copies installed from the GitHub release update themselves; a Play copy is updated by Play.

## 1. Principles

- **Use explicit network controls.** New apps default to a manual check and optional auto-check. Preserve a documented, approved policy in an existing app, including old opt-out state. Keep the setting, onboarding, About, README and privacy notice consistent with the actual request and frequency. Rate-limit attempts and back off after failures.
- **The shortcut:** when a newer version is known, a small accent-coloured "Update" key appears where the
  person already looks (the home screen's header; the desktop's rail). Tapping it opens a sheet with the
  version, size, a few lines of release notes, one button, and a progress bar.
- **Authenticate before replacing.** Verify the artifact SHA-256, version and platform identity.
  On Windows require signed release metadata and verify it with the pinned compatible public key
  before staging the expected file. On Android verify the APK signature, package ID, higher version
  code and matching signing certificate. Signed Android metadata is optional unless the installed
  client requires it. A missing or invalid required signature leaves the current install intact.
- **The record is untouched.** It lives apart from the program on both platforms.

## 2. The release this needs

- Stable asset names every release: `<App>.apk`, `<App>-Windows.exe`, plus versioned copies, and
  `SHA256SUMS.txt` listing them, plus the authenticated manifest or detached signature required by the updater. Adhkār Windows uses Ed25519 over its checksum manifest. Miftāḥ uses signed version metadata. Match the installed clients’ supported signature encoding.
- The release marked latest; `GET https://api.github.com/repos/<owner>/<repo>/releases/latest` returns
  `tag_name`, `body` and `assets[].browser_download_url`.
- Release-note lines are shown as plain text: strip Markdown links to their words, drop bare URLs and
  "Download" lines, wrap long words (`overflow-wrap: anywhere`).

## 2b. Two proven ways to find the latest version

- **Miftāḥ: a `version.json` asset** from `releases/latest/download/` holding name, code, bilingual notes and
  per-platform URL, SHA-256, size and signature (written by `tools/release_meta.py`, uploaded with the files: a rebuilt
  exe changes its hash, so upload it again). No API rate limit; the notes are written for the app.
- **Adhkār: the releases API** (`/releases/latest`): use it for release discovery. The Windows client verifies `SHA256SUMS.txt.sig` and the matching artifact. The Android client checks `SHA256SUMS.txt` and authenticates the APK by its signing certificate. Respect the API rate limit.

## 3. The check and the download (both platforms, natively)

The page's content-security policy forbids fetching GitHub from the web layer, so the native side does
the network work and reports to the page through `__native.onUpdate(json)` with states:
`found`, `none`, `progress` (got, total), `verifying`, `installing`, `permission`, `done`, `error` (step, why).

- Follow redirects **by hand**, only between `api.github.com`, `github.com` and `*.githubusercontent.com`,
  over https. Send a User-Agent (GitHub requires one).
- Compare versions part by part as numbers (13.10 > 13.9).

## 4. Android

- Manifest: `REQUEST_INSTALL_PACKAGES` in the APK only. The Play bundle is linked from a copy of the
  manifest with the permission removed by `tools/play_manifest.py`. Adhkār’s own `build.sh` uses
  `grep -v` and a Play package rename. Google Play supplies updates for Play copies.
- `updateCan`: `store` if the installer is `com.android.vending` or the permission is absent; else `yes`.
- If `canRequestPackageInstalls()` is false, open `ACTION_MANAGE_UNKNOWN_APP_SOURCES` for the package and
  report `permission`; the person allows it and taps Install again.
- Install with **PackageInstaller** (no FileProvider or AndroidX needed): create a session, write the APK,
  commit with a mutable `PendingIntent` back to the activity (`FLAG_MUTABLE` on 31+). In `onNewIntent`,
  `STATUS_PENDING_USER_ACTION` → start the system's confirmation intent; success → `done`.
- The app is closed when it is replaced (normal); the record survives. Verify that by reopening.

## 5. Windows

- `Can`: `yes` if the program's own folder is writable (a copy under Program Files is not).
- Stage the verified file on the destination volume. Rename current to backup, promote the staged file and confirm process launch before reporting success or exiting. Restore the backup on move or launch failure and report any restore failure. Keep recovery across interruption. The replacement takes `--after-update <pid>` and waits for the previous instance before taking the single-instance lock. Verify startup before removing the rollback copy.
- **The progress flood:** historical C# download callbacks queued minutes of updates. Carry over the lesson in Rust. Coalesce progress and marshal UI callbacks to the window thread.
- Unpack the embedded web app into a folder named by a **hash of its contents**, never its size: two
  builds came out the same size and the update was never unpacked.

## 6. Proving it

- **Windows, end to end without touching GitHub:** an environment variable (`<APP>_UPDATE_API`) points the
  check at a local `python -m http.server` serving a `latest.json` shaped like GitHub's, a build marked one
  version higher, and its signed update metadata. Permit the local endpoint override only in debug builds. Run a copy from a temp folder with its own data; check, get,
  and confirm the file's version afterwards.
- **Android, end to end against the live release:** build the app marked one version lower (temporarily
  edit `VERSION`, restore it at once, confirm with `git diff`), install it on a read-only emulator, check,
  download, allow, confirm, and read the installed version with `dumpsys package`.
- Screenshot each step; they belong in the guide's installing section.
