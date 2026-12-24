# The Windows edition

Read this when the Android app is finished and the user wants it on the computer too, or for any later
work on a Windows build. It was distilled from building **Miftāḥ for Windows**
(`windows/`, `web/js/core/desk.js`, `web/css/07-desk.css`) and
**Adhkār for Windows** (`windows/`, `web/js/desk.js`, `web/desk.css`).
Reuse their **plumbing** (the shell, the bridge, serving, storage, paper rules, the build). Never reuse
their **design**: each app's desktop is its own, invented from its own idea (§ 0). The user rejected
Adhkār's first desktop build as "forced copy" of Miftāḥ, even though every piece worked.

The goal is not "the phone app in a window". It is the same app, with the same record and the same
content rules, re-thought for a big screen, a keyboard, a mouse, a printer and a family's shared
computer. The user judged early Windows builds harshly when they felt like a stretched phone: wasted
space, zoomed-up controls, panels bleeding into each other, a cut-off search bar. Everything below is
there so that doesn't happen again.

## 0. Make it this app's own (do this before writing any desktop code)

The engineering below is shared; the experience is not. A desktop edition that wears another app's
rail, brand block and page set is judged a copy, however well built. Design the desktop from **this
app's core loop and motif** (its App Brief), then borrow plumbing to build it.

1. **Answer three questions in the brief's Desktop section, in this app's words:**
   - What does a person do with this app **at a desk** that the phone can't serve? (Adhkār: see the
     whole day's remembrance at once; read a full session with its list beside it; print the booklet
     and the masjid's timetable. Miftāḥ: a parent planning, marking and printing for children.)
   - What does **width** let this app show **at once** that the phone has to show one screen at a time?
   - What is this app's **motif**, and how does it grow on a big screen? (Adhkār: the sky card became
     the day band and the sky at the head of the rail. Miftāḥ: its key and its children.)
2. **Invent two or three signature desktop features** from those answers before choosing anything
   from the catalogue (§ 4). Each must be something only this app would have. Examples that came from
   Adhkār's own idea:
   - **The day band:** Fajr to the next Fajr across the top of Today, the sky's colour following the
     day's real times, every prayer marked (prayed ones bolder), the adhkār, Ḍuḥā and last-third
     windows laid on it, a needle at now, each part a link. Overlapping labels drop to a second row.
   - **The sky at the head of the rail:** the colour of this moment of the day, with the Hijri and
     calendar dates, instead of a generic logo block.
   - **The session pane:** the reader's whole session beside it, each item with its count, the open
     one marked, any one a click away.
3. **Only then take from the catalogue**, and re-shape each piece to the app: what the rail holds,
   what Ctrl K searches, what the keyboard does (Adhkār: Space is the counting circle, held to pause,
   so the Sunnah's finger counting works at a desk), what is printed.
4. **Before showing the user, run the copy check:** put a screenshot of this app's desktop beside the
   reference app's. If the rail, header, brand block or page set could be swapped between them
   unnoticed, redesign that part. Reference apps are for *how to build*, not *what to show*; don't
   open them for design decisions at all.

## 1. House platform defaults

| Decision | Why |
|---|---|
| **Rust + WebView2** (crates `windows` and `webview2-com` pinned by the project, a plain Win32 window), the web core shared with Android unchanged | One codebase for content, logic and tests. WebView2 is Chromium and ships with Windows 10 and 11. Rust gives one self-contained `.exe` (the WebView2 loader is linked statically), no .NET, and a cargo workspace CI builds as is. Miftāḥ moved from C# to Rust in Nov 2026 at the user's request. |
| **A cargo workspace in `windows/`: `app` (the program), `setup` (the installer), `common` (installing, Win32 and WebView2 helpers)**; `build.rs` writes the `.rc` (icon, version info, a PerMonitorV2 manifest) and compiles it with `embed-resource`; the lessons zip and the setup's payload come in by `include_bytes!` from paths in env vars set by `tools/build_windows.py` | `cargo build --release --locked`; `Cargo.lock` is committed. |
| **A real installer, `<App>-Setup.exe`, as the download**: it embeds the app `.exe` (WebView2 DLLs and `app.zip` inside it) | Users expect a Windows app to install: its own folder, Start menu, Settings › Apps. A bare `.exe` that just opens reads as broken (Miftāḥ 2.1 users said exactly this). Keep the bare `.exe` as a release file only for in-app updates. |
| **Data in `%LOCALAPPDATA%\<App>`**: `state.json` plus `backups\`, `media\` and `<app>-desk.json` settings | Visible to the family. `state.json` is byte-compatible with the phone's record. |
| **The phone's bridge names, kept exactly** (`window.AndroidBridge`) | The web code doesn't fork. A parity test proves every Android bridge method exists on Windows. |
| **Phone and computer join over home Wi-Fi only** (no account, no cloud), with the family file as the fallback | Privacy is a non-negotiable (SKILL.md #6). |
| **Stable release asset names**: `<App>.apk` and `<App>-Windows.exe` beside the versioned ones | Then `releases/latest/download/<name>` links in the README and guide never go stale. |

## 2. Files and responsibilities (as in Miftāḥ)

```
windows/
  app/src/main.rs    entry point, single instance (mutex + named pipe), unpack once per version, the Win32
                     window, tray, reminders, Focus and full screen
  app/src/web.rs     WebView2 settings and events, serving pages (WebResourceRequested), dropped files
  app/src/bridge.rs  the phone's methods plus desktop-only ones, answered as JSON
  app/src/store.rs   the record (atomic write: side file, then rename), 30 daily backups, media, settings
  app/src/link.rs    LAN pairing and sync (only if the app has more than one device to join)
  app/src/net.rs     the few downloads (recitations, updates), ureq with Windows' own TLS (native-tls)
  setup/src/         the installer: main.rs and page.html (its window is a page in WebView2)
  common/src/        installer.rs (folder, shortcuts via IShellLinkW, Settings > Apps, Run key,
                     close-running, remove), registry.rs, WebView2 start-up and the UI-thread job queue
  shim.js         adapts the trusted app’s bridge protocol; runs in the top frame only
  icon.png        source for the multi-size .ico
web/js/core/desk.js    everything desktop-only on the page: rail, palette, keyboard, wide layouts, pages
web/css/07-desk.css    every desktop style, scoped under html.is-desk
tools/build_windows.py bundles web/, zips it, stages icon and payload, builds the pinned Rust workspace
tools/bridge-check.js  Android ↔ Windows bridge parity (part of npm test)
```

Keep desktop code out of the shared views. `desk.js` decorates and re-lays the shared screens after
they render (`after()`/`wide()`), and it adds pages of its own (`desk/print`, `desk/link`, `desk/pc`).
When a shared screen needs a hook, add a small named one (`A.grownOpen`, `A.Sync.open`) rather than
`if (desk)` branches throughout the views.

## 3. The shell: patterns that work

- **Serving.** Use `CoreWebView2.AddWebResourceRequestedFilter("https://<app>.example/*")` and answer
  from the unpacked folder: status **200** with the correct `Content-Type`, and **206 with
  `Content-Range`** for media, or seeking in videos and audio breaks. Never use `file://`: storage,
  fetch and module rules differ.
- **Settings.** Turn off the default context menu, DevTools (except when `<APP>_DEBUG_PORT` is set),
  the status bar and browser accelerator keys. Turn off WebView zoom by gesture: the app owns its own
  zoom (70% to 200%, saved per computer).
- **The bridge.** The Rust reference answers the shared contract through a trusted app-origin request handler. Keep synchronous calls small. Run files, PDF and network work off the UI thread and marshal callbacks back to the WebView’s window thread. Scope the handler to the trusted app and keep external frames outside it. C# host-object and `BeginInvoke` examples apply only when maintaining the retired implementation.
- **Inject the shim safely.** Use `AddScriptToExecuteOnDocumentCreatedAsync`.
  - It runs before `document.documentElement` exists, so guard every DOM touch.
  - It runs in **every frame**, so begin it with
    `if (location.origin !== 'https://<app>.example' || window.top !== window) return;`.
    Without this, iframes such as simulations throw "Element not found" host-object errors.
- **Single instance.** On start, try to connect to a named pipe:
  - if it answers, hand over the arguments (a dropped file, `--route`, `--show`) and exit;
  - otherwise become the listener.
- **Unpack once per content hash.** Mark the fully installed bundle ready only after validation. Keep a rollback copy as needed. The current Rust build links the loader statically; the host still needs the required WebView2 runtime. Legacy C# loader instructions are historical.
- **The window.**
  - Restore bounds only if they intersect a current screen; remember maximised.
  - Paint the title bar in the page's theme with DWM (`DWMWA_USE_IMMERSIVE_DARK_MODE`,
    `DWMWA_CAPTION_COLOR`, `DWMWA_TEXT_COLOR`).
  - Set `DefaultBackgroundColor` to the theme's background, so there's no white flash on load.
    It also paints any page margin in a PDF: see § 6.
- **Record safety.** Write a side file, flush and atomically replace the record with recovery available. Keep a copy
  per day for 30 days, and offer restore from a list. Before any import or restore, export the current
  record to a file.

## 4. What makes it unique on a computer (the feature catalogue)

Building blocks, not a template: choose only what serves this app's own desktop (§ 0), and re-shape
every one you take. Miftāḥ has all of these; Adhkār took the rail, Ctrl K, the keyboard, print, tray
and backups, re-thought for remembrance, and left Focus, writing on screen and drag-and-drop media.

| Feature | Notes |
|---|---|
| **A rail, not a tab bar** | Left side (right in Arabic): people, places, grown-up tools, plus theme and Focus at the foot. It collapses to icons below 1150 px. |
| **Command palette (Ctrl K)** | Finds any person, page, lesson or tool. Arrow keys, Enter, Esc. The field is a fixed height inside padded chrome, so it can never be cut at the top. |
| **The keyboard everywhere** | Digits answer number pads, letters pick choices (with small key labels), Enter submits, Ctrl 1 to 9 switch person, Ctrl Z undoes ink, PageUp and PageDown turn pages, and there's a shortcuts sheet. Ignore keys while typing in a field. |
| **Wide layouts, designed, not stretched** | Multi-column dashboards (summary, week, people). Lessons split into symmetric halves: the question and squared working paper on one side, the answer on the other. Nothing scaled up. |
| **Print Studio and PDF** | Several sheets at once, one PDF via `PrintToPdfAsync` into `Documents\<App>\Printables`, and "Open it" and "Show in folder" afterwards. |
| **Write on screen** | Any written sheet can be done with a mouse, pen or touch screen at page width, then marked by a grown-up. The same data as the phone's. |
| **Drag and drop** | Files dropped on the window import (family file, media, challenge) with their real paths. |
| **Tray and daily reminder** | Closing can keep it in the tray, so the phone can sync. Say so once with a balloon, and never trap the user. |
| **Start with Windows, shortcuts, uninstall** | Per user, no administrator, with an entry in Settings › Apps. Uninstall keeps the family's record unless the parent says otherwise. |
| **Focus (kiosk) mode** | A child's lesson fills the screen and stays on top. Leaving needs the grown-up check. Closing the window is intercepted while locked. |
| **Backups** | Thirty days, restorable, plus "Open the data folder". |

## 5. Phone and computer together

- **Discovery.** The phone broadcasts `<TAG>?` to a UDP port. The computer answers `<TAG>!` and a
  small JSON card (name, port, version).
- **Pairing.**
  - The computer shows six digits for ten minutes.
  - The phone seals its first message with a key derived from them (PBKDF2-SHA256 with a salt), and
    gets back a long random key, sealed the same way.
  - Every later message uses AES-256-CBC, then HMAC-SHA256 over the whole message (encrypt, then MAC,
    with a constant-time compare).
  - Wrong codes and unknown phones are refused. After 8 wrong tries the code is withdrawn (locked).
- **Sync.** One request and answer per TCP connection, length-prefixed. The page merges records with
  the same function it uses for a family file (`A.Sync.merge`), so there is one merge path to test.
  Media goes by name, with missing names only.
- **Fallback.** "Send to my other device" makes the family file (a zip of the record and media) for
  any channel.
- **Testing.** The Android emulator reaches the PC as `10.0.2.2`. Set `<APP>_LINK_LOCAL=1` so tests
  listen on loopback only. `tools/link-test.js <code>` must pass: wrong codes and foreign keys
  refused, files and records exchanged.

## 6. Paper, PDF and writing space (each item here was a reported bug)

- **The whole A4 is the sheet.** Use `@page { size: A4; margin: 0 }` and give the sheet
  `width: 210mm; height: 297mm; padding: 11mm; background: #fff`.
  - With a margin on `@page`, `PrintToPdfAsync` paints that margin in the WebView's
    `DefaultBackgroundColor`. The cream border around every PDF came from this.
  - Check a PDF's corner pixels are white (PyMuPDF) before calling a print change done.
- **Backgrounds must print.** Put `-webkit-print-color-adjust: exact; print-color-adjust: exact` on the
  sheet. Without it, Windows' own print dialog drops ruled lines and grids.
- **No repeating gradients on paper.** Chromium's PDF output renders them blurred and patchy. Draw
  rules and squares as **tiled** backgrounds instead:
  - ruled lines: `linear-gradient(transparent calc(100% - .7pt), #c9bda3 calc(100% - .7pt)) 0 0/100% 9mm`;
  - 5 mm squares: two crossed tiles.
- **Don't hide the app while printing on the computer.** The phone needs the screen swapped for the
  sheet, because its print capture ignores print styles. On Windows, put the sheet in a
  `@media print` block and keep the app on screen. Otherwise every Print and Save PDF flashes the
  whole window away.
- **Name the buttons for what they do.** With a separate "Save as PDF", the main button is "Print"
  (not "Print or save as PDF"). "Do it on screen" offers **Open it now, here**, so a parent at the
  computer isn't sent away to another page.
- **Writing space that fits a hand.**
  - Answer slots are boxes, not underlines: at least **24 × 10 mm**, rounded, on white.
  - Every maths question gets a **5 mm squared working area** filling the rest of its cell. A written
    answer in other subjects gets **9 mm ruled lines**.
  - A question answered by circling gets no working area.
  - Go to two columns whenever more than six questions need working space, so no cell is squeezed to
    a strip.
  - On screen, a wide short window opens the sheet at **page width** (scrolling), with a button for
    the whole page. Fitting a whole A4 into 790 px leaves writing too small.
- **Measure questions, never share a page in equal rows.**
  - Equal rows let a long scenario or a diagram run into the next question, and they squeeze the
    working space to a strip.
  - Lay the questions out at true A4 size in a shadow root and measure each row. Give every row at least
    its question plus its working minimum (`minmax(<need>mm, 1fr)`), and share out what's left.
  - If the questions are just over a page, shrink the working space, but never below 10 mm.
  - Otherwise continue on another page, with the rows shared evenly so no page holds one stretched row.
  - Text keeps a normal line height (1.4). The answer box carries its own vertical margin.
  - **Prove it** with `tools/sheet-check.js`: every printable kind, for several ages, over 25 random
    versions, in both languages. It reports OFF, BLEED, OVERLAP, SQUEEZE and SLOT, and passes only at 0.
- **Always a way out of the print view.** On the phone, the app swaps itself for the sheet while
  printing. Leaving must never depend on a single signal. Use all of these:
  - a "Back to Miftāḥ" button on the sheet, hidden from the printout by `@media print`;
  - the system Back button;
  - Esc;
  - `afterprint`;
  - the app resuming.

  On the computer, the sheet stays invisible on screen and is cleared after printing, when a PDF is
  saved, or on the next navigation. Never pull it out while the print preview may still be reading it.
- **Maths as maths.** Render `x^5`, `(x − 3)^2`, `10^−3` and `9^(1/2)` as superscripts in one shared
  helper, used by lessons, sheets and marking. Plain-text lists use Unicode superscripts (`x⁵`).
  Never show a raw caret to a child.

## 7. Desktop design rules

- **Test sizes.** Check 1333 × 790 (a real laptop window), 1600 × 1000 and 1920 × 1080, at 100%, 125%
  and 150% Windows scaling, in light, dark and Arabic.
- **Nothing touches an edge.**
  - Every card has at least 16 px of inner padding.
  - Fields sit inside padded chrome, with a fixed height and no border-box surprises.
  - Headers never touch the first card below them (the audit's TOUCH check).
- **Use the space.** No centred phone column with empty sides. Use symmetric halves, equal gutters,
  and columns that align. A screen that looks zoomed in is a bug.
- **Panels never overlap.** Fixed layers (lesson stages, sheets, simulations) start after the rail
  (`inset-inline-start: var(--rail)`). Wait until a frame's size has held for three frames before
  laying out inside an iframe.
- **Same visual language as the phone, no new metaphors.** Don't force the app's name into every icon
  (the Miftāḥ "key everywhere" complaint). Avoid ornaments that read as glitches: an oval behind a
  word, a shadow flashing before an animation.
- **Structure, not sentences.** Use short icon-led lines, and no explanatory paragraphs in dialogs
  (the user's standing rule).
- **Run `tools/audit.js` in the running app** at the test sizes in both languages, and fix every EDGE,
  CLIP, BOXCLIP and TOUCH finding, or exclude it in the audit with a reason.

## 8. Bug-proofing: current patterns and historical gotchas

Old C# examples in this section explain observed failures. Use the current Rust files and the signed update procedure for implementation.

0. **Installing (as in Miftāḥ 2.1.1, `windows/shared/Installer.cs` + `windows/setup/Setup.cs`).**
   - Per user, no administrator: `%LOCALAPPDATA%\Programs\<App>`, a Start menu shortcut, an optional desktop one, and `HKCU\...\Uninstall\<App>` with `UninstallString` = `"<exe>" --uninstall` and a `QuietUninstallString`. Give the Setup a manifest with `asInvoker`, or Windows' "setup" name heuristic asks for an administrator.
   - **Never make shortcuts with `WScript.Shell`**: it is ANSI and fails to save a name with ā or ḥ (the 2.1 Install button copied the program, then threw). Use `IShellLinkW` + `IPersistFile` through COM interop.
   - Share one installer file between the Setup and the app; the Setup carries the app as a resource and offers Install / Update / Reinstall by comparing `DisplayVersion`.
   - Before replacing the file, ask the installed copy to close through the single-instance pipe (`--quit`), and only kill it after a wait. Only touch processes whose path is the installed one; a copy running from Downloads is the user's.
   - An in-app "Install" must hand over: start the installed copy with `--handover` (it waits on the single-instance mutex), then quit.
   - Uninstall: confirm, close the installed copy, remove shortcuts and keys, say it is done, and only then start the delayed `rmdir` of the program folder. The family's data folder stays.
   - **Test in a sandbox**: an environment variable (`MIFTAH_INSTALL_TEST`) puts the program, shortcuts and a separate Uninstall key into a scratch folder, plus `<APP>_DATA` for the record, so the user's real install and open app are never touched. Drive the Setup window with `PrintWindow` captures from a DPI-aware script.

1. **The bridge is a synchronous request, not a host object.** The page's bridge calls must return values
   synchronously (as Android's do), and a Rust IDispatch host object is a lot of COM. Instead the shim does a
   synchronous `XMLHttpRequest` POST to `https://<app>.example/__bridge/<method>` with the arguments as JSON
   and an `X-<App>: 1` header; `WebResourceRequested` reads the body (`Request().Content()`), answers
   `{"r": value}` (no `r` = undefined), and refuses anything without the header or from another origin.
   6 MB of record round-trips in about 90 ms; small calls take about 1 ms.
2. **WebView2 rewinds a response stream.** Seeking an `IStream` before `CreateWebResourceResponse` does
   nothing: a `206` must carry only its own bytes. Read the asked range into `SHCreateMemStream`, capped
   (8 MB) for open ranges; video asks for the next part itself.
3. **Everything WebView2 runs on the window's thread.** Other threads (downloads, the pipe, the LAN link)
   queue closures and `PostMessage` a `WM_APP` the window procedure drains; COM pointers ride in a
   `Send` wrapper. Never open a dialog inside a WebView2 callback: queue it.
4. **`webview2_com` exports its own `Result`**: write `std::result::Result` in modules that glob-import it.
   `BOOL` lives in `windows::core` in 0.61.
5. **Updates without a script**: Windows lets a running `.exe` be renamed, so move it to `.exe.old`, copy
   the new file in, start it with `--handover`, quit; the next start deletes `.old`.
3. **The user data folder** goes under `%LOCALAPPDATA%\<App>\webview`, never beside the `.exe`, which may
   sit in Downloads or a read-only place.
4. **`window.print()` in WebView2** opens Edge's print preview from a snapshot of the page. Restore
   the page after the call returns (Miftāḥ calls `onResume`), never before it.
5. **`PrintToPdfAsync`** set-up:
   - set `ShouldPrintBackgrounds = true`, zero margins and `ShouldPrintHeaderAndFooter = false`;
   - save to a unique name (`name (2).pdf`);
   - report the path back to the page.
6. **The shim must not assume `document.body`.** It is created per document, and per frame unless it
   guards against that (§ 3).
7. **The SmartScreen warning.** An unsigned `.exe` shows "Windows protected your PC". Document
   **More info › Run anyway** in the README and the guide until there is a signing certificate.
8. **A build that empties `build/`** deletes anything else kept there, such as guide captures. Keep
   inputs elsewhere (`docs/guide/marks.json`).
9. **Long builds and servers** run with the tool's `run_in_background`, never a trailing `&`.
10. **cdp test scripts with regexes** are written with the Write tool, not heredocs, which mangle
    escapes and characters like `›` on this machine.
11. **Clear device emulation** (`Emulation.clearDeviceMetricsOverride`) at the end of every cdp run,
    and close the app before rebuilding: a running `.exe` locks the output file.

## 8b. Updates inside the app

Use `in-app-updates.md` for signed metadata, verified replacement and rollback. The retired scripts and installers described in dated notes are migration references.

## 8c. Install guidance (both platforms)

- Explain once, calmly, why the warning appears: the device has not met the app yet. Back that up with facts: open source, one signing key, published SHA-256s, no ads or tracking.
- **Show real screens.** On Android, capture the flow in Chrome on an emulator started `-read-only` (so a shared AVD is untouched):
  - the file in Downloads;
  - "isn't allowed to install unknown apps from this source";
  - "Allow from this source";
  - "Do you want to install this app?";
  - "App installed".
- A Google APIs image has no Play Protect, so describe **Scan app** in words. Never fake its dialog.
- **Windows SmartScreen** may not appear on the developer's PC. Launching through `explorer.exe` with a `Zone.Identifier` (ZoneId=3) runs the check, but the PC can still pass the file silently.
  - Never change security settings to force the dialog.
  - Draw it faithfully, in Windows' exact words, and label it "What Windows shows".
  - **Give any copy launched this way its own data folder** (`<APP>_DATA`). One copy started without it opened the user's real record, and was found running minutes later.

## 9. Proving it works

- `<APP>_DEBUG_PORT=9444 <APP>_DATA=<scratch> dist\<App>.exe` opens the real app with a debug port and
  throwaway data. `CDP_ATTACH=1 node tools/cdp.js <script> <out> 9444` drives it: seed, navigate,
  click, screenshot.
- `npm test` includes `bridge-check.js`, so a bridge method added on Android and missed on Windows
  fails the build.
- Every flow that writes a file (PDF, backup, family file) is checked by the file itself: open it,
  render it, look at it.
- `tools/sheet-check.js` runs before any change to printables is called done, and passes at 0.
- CI: a `windows-latest` job runs `setup-node`, `npm ci`, `pip install pillow` and
  `build_windows.py`, then uploads the `.exe` as an artifact. The Linux job keeps the offline checks.
- Look at every screenshot (rule from SKILL.md). Zoom on edges, the command bar, headers and paper.

## 10. Release

1. Raise the project’s canonical version source (`VERSION` for new apps, `version.txt` in existing Miftāḥ). Run `./build.sh` (tests, then the signed APK) and
   `python -I tools/build_windows.py`.
2. Upload the authorized artifacts, using versioned and stable names for the APK and Windows app
   where applicable. Stable names include `<App>.apk`, `<App>-Windows.exe` and `<App>-Setup.exe`
   for an installer. Add `SHA256SUMS.txt` and `SHA256SUMS.txt.sig` for Adhkār Windows, or the
   signed release metadata the installed updater expects. Verify the downloaded manifest and signature.
3. The README's top shows the download badges, the guide link and the maker's link. The guide's top
   bar has GitHub, LinkedIn, Android and Windows buttons. Both use the stable links.
4. Update the guide's desktop spreads if any desktop screen changed.

## 11. Definition of done for the Windows edition

- [ ] One `.exe` builds on a clean Windows machine and in CI. It starts with no installer and no
      administrator, and installs and uninstalls itself per user.
- [ ] Every Android bridge method exists on Windows (`bridge-check` passes). Desktop-only calls are
      asynchronous, and none blocks the UI thread.
- [ ] The record is the phone's format, written atomically, with 30 daily backups. Pairing and sync
      pass `link-test` with a real phone or the emulator.
- [ ] The desktop features chosen in the brief all work by keyboard and mouse: rail, palette,
      shortcuts, wide layouts, print and PDF, writing on screen, drag and drop, tray, Focus.
- [ ] Paper: `sheet-check` reports 0; a saved PDF is white to the edge, ruled lines and grids print crisply, answer boxes and
      working space fit a child's hand, and there's no raw `^` anywhere.
- [ ] The audit is clean at 1333 × 790 and 1600 × 1000, in light, dark and Arabic, and every
      screenshot has been looked at.
- [ ] The release has versioned and stable assets plus checksums. The README and guide link to the
      stable names. The SmartScreen step is documented.

## Lessons from Adhkār 13.0

- **A floating desktop surface (the pill) is drawn by the app, not by WinForms.** GDI+ has none of the app's fonts
  (woff2 cannot be loaded) and looks foreign. Paint it on a canvas in the page with the app's own fonts, tokens and
  icons (`A.iconPaths`), hand the PNG to the host, and float it with `UpdateLayeredWindow` (per-pixel alpha, smooth
  edges and shadow). Anything that changes every second (a countdown) is composited by the host from a digit atlas
  the page drew, so it keeps ticking while the hidden page is throttled; when the countdown reaches zero the host
  calls the page (`ExecuteScript`) to repaint.
- **Make it the user's:** place (top like a notch, corner, free; dragging makes it free), size, open on hover,
  which lines it shows. On by default, and independent of the main window (no `Owner`), so minimising keeps it.
- **Use the OS print dialog** (`CoreWebView2.ShowPrintUI(System)`), never `window.print()`: the browser preview has no
  way back once accelerator keys are off.
- **Views mount on a persistent container.** A `mount(el)` that does `el.addEventListener` adds a handler on every
  redraw, so one click acts several times (repeated print dialogs, toggles flipping twice). Guard with a flag and
  check the route inside the handler; keep window listeners module-level.
- **Every bare full-screen phone view** (`position: fixed; inset: 0`) needs `html.has-rail … { inset-inline-start:
  var(--rail) }` and a desktop layout of its own (Learn the prayer: the figure on one side, the words on the other).
- **A rule that hides something in the narrow rail must beat `#rail …` rules** in specificity; check the narrow rail
  in light and dark, since it has no sky behind it.

## Test copies and rebuilds (learned the hard way)

- **A test copy appears on the user's real desktop.** Say so before launching one, and stop only the
  process you started (by its PID), never `taskkill /IM <App>.exe`, which also kills the user's copy.
  A user once reported the app "flashing and buggy" when the cause was test launches.
- **Keep test copies apart from the user's copy:** when `<APP>_DATA` is set, add a hash of it to the
  single-instance mutex and pipe names, so a test copy never hands off to, or steals from, the
  installed one.
- **A running `.exe` is locked, but Windows lets you rename it.** Rename `dist/<App>.exe` to
  `.previous.exe` and rebuild, or build elsewhere with `WIN_OUT=<path>`. Then update the installed copy
  too (`%LOCALAPPDATA%\Programs\<App>`), or the user keeps testing a stale build.
- **Desktop mode in a plain browser:** `?desk` turns `desk.js` on with a stand-in bridge, which is
  enough for headless screenshots of the desktop layout (see launch-and-marketing § 5).

## The layout engine (as in Adhkār 13.1, `web/js/desk.js`)

- **Lay pages out on purpose, never in CSS columns.** `column-count` split pages wherever the browser chose,
  clipped content under the other column and left half-empty pages. Each page names where its right column
  starts (`SPLIT[name]`); the blocks before go left, the rest right, the header and any `.dk-span` across both.
- **Several candidate split points, chosen by measuring:** take the one that leaves the columns closest in
  height. Measure again once the page has settled (a timeout after drawing) and on window resize; move the
  split only if another balances better. Pages without a split are never touched (moving nodes there would
  wake the redraw observer in a loop).
- **Fill a short column with real figures** (this week's counts, today's answered times), never filler.
- **Cards dealt by height** into two or three columns by the room available (`deal`), for settings-like pages.
- **Lay out inside the MutationObserver callback, not a timer after it.** The callback runs before paint;
  a 16 ms timer let every redraw (each tap or toggle) show one frame in the phone layout first: a flash.
  Prove it: redraw ten times and check, in the next animation frame, that the desktop layout is present.
- The computer's own pages sit inside the app's view: widen that view with `:has(> .dk-page)`.
- Hide phone-only controls on a computer (home-screen widgets, device settings).
- **A generic split for the long tail** (`auto`): any block may start the right column except one straight
  after its heading; `balance()` measures and picks. A page's sub-pages (a lesson, the quiz) get their own key
  so they are never split like their parent; give each a layout of its own (the quiz: a centred stage,
  answers two by two, keys 1 to 4 and Enter).
- **Lists in two columns** use `column-count` on the list itself (`display: block`, rows `break-inside: avoid`),
  never on its card: the card's one child is the list, so the columns never appear.
- **Never name a desktop class after a shared one.** `.empty` on the week card picked up the app's centred
  empty-state style; prefix desktop classes (`dk-…`).
- **Empty states on a computer are compact:** a short strip, one line of what fills it, one link, never a tall
  empty chart.
- **Sweep every screen** (`tools/desk-sweep.js`; `SHOTS=1` saves each, then make a contact sheet and look): both languages, both sizes, script errors and anything
  wider than the window; then look at what it flags (a muṣḥaf's off-screen pages are not a bug).

## Media in WebView2

- The page's content-security policy must allow media (`media-src 'self' blob:`): `'none'` silences every
  sound on the desktop while the phone, which plays natively, is unaffected. Keep a test for it.
- WebView2 does not pass an `<audio>` element's requests through the app's own resource handler; `fetch`
  does. Fetch the file, hold it as a blob URL (keep a small cache, revoke old ones), play from that, and
  fetch the next item while the current one plays.

## Historical installer migration (Adhkār 13.4 C#)

Keep the user-facing installer lessons below. For new implementation use the Rust workspace and installer in §1–3 and the Rust notes below.

People expect a Windows app to install, not to run from Downloads. Ship `<App>-Setup.exe` as the download, and keep
the single `<App>-Windows.exe` on the release for the in-app updater and for running without installing.
- **Per user, no administrator:** `%LOCALAPPDATA%\Programs\<App>`, a Start shortcut, an optional desktop shortcut, an
  `HKCU\...\Uninstall\<App>` entry (DisplayName, DisplayVersion, Publisher, DisplayIcon, InstallLocation,
  UninstallString, QuietUninstallString, URLInfoAbout, InstallDate, EstimatedSize, NoModify, NoRepair), and an
  optional Run value for starting in the tray. Manifest `asInvoker`: a file named "Setup" is otherwise assumed to need
  elevation.
- **A second cargo package**, the app embedded with `include_bytes!`. It closes an open copy first (send `--quit` down the
  single-instance pipe, wait, end it only if it will not close), writes `<exe>.new`, then swaps it in (moving a held
  file aside as `.old`), and never shows a half-installed state (closing is refused while working).
- **Shortcut names lose their diacritics** through `WScript.Shell` (it writes in the old code page: "Adhkār.lnk"
  became "Adhkar.lnk", so the app never saw itself installed). Save under a plain name, then `File.Move` to the real one.
- **Uninstall from Settings > Apps** runs `<exe> --uninstall`: close the open window through the pipe, remove links,
  the Uninstall and Run entries, then a hidden `cmd /c ping -n 4 127.0.0.1 >nul & rmdir /s /q <dir>` (`timeout` fails
  without a console). The record lives elsewhere and stays.
- An installed copy that updates itself rewrites DisplayVersion on start. A downloaded copy's Install button installs
  (never over a newer installed copy), starts the installed one with `--after-update <pid>` and quits.
- **The window is the app's own design, not a wizard:** a brand panel drawn in headless Edge with the app's fonts and
  logo (`art.html` -> `tools/setup-art.js`, since GDI+ cannot shape Arabic in web fonts), the rest painted at 96-dpi
  units x the screen's scale, mirrored for Arabic, dark or light as Windows is set; switches like the app's settings;
  steps that tick off; pages that slide in; Tab, Space, Enter, Esc. `--shot <dir>` renders every page for the guide.
  Keep each line of text on its own row: a footer note beside the buttons ran into Cancel.
- **Prove it in a test root:** `<APP>_INSTALL_ROOT` moves the folder, links and registry entry (`<App>-Test`); run
  `/S`, open the app, install again over it, uninstall it while open, and check folder, entry, links and record.

## The shell in Rust (as in Miftāḥ 2.2 and Adhkār 13.6)

Both apps' Windows shells are now a Cargo workspace in `windows/`: `app` (the program), `setup` (the installer),
`common` (WebView2 setup, work handed to the window's thread, the title bar, registry, shortcuts, installing). Pinned by
`windows/Cargo.lock`; `windows` 0.61 + `webview2-com` 0.38; built by `tools/build_windows.py` with `cargo build --release
--locked`. No .NET, a quicker start, one small file. Rewrite only the shell: the web core and Android stay.
- **The bridge is `/__bridge/<method>`:** the shim sends each call as a synchronous XHR POST with a marker header
  (`X-Adhkar: 1`), JSON arguments in, `{"r": value}` out; the resource handler answers only POSTs from the app's own
  origin. Keep every method name and return type, so the shared web code changes nothing; `tools/bridge-check.js`
  reads the Rust `match` arms.
- **Port, then prove compatibility with what is installed:** keep the record's folder and files, `desk.json`, the
  single-instance mutex and pipe names (so an old copy and a new one still recognise each other), the registry keys,
  the release asset names, and the updater's handshake (`--after-update <pid>`). Prove: the old installer, then its app
  open, then the new installer over it (the old app is asked to close and exits cleanly); the old app's own updater
  pointed at a local test release (`<APP>_UPDATE_API`) installing the new build; reinstall and uninstall while open.
- **The VERSIONINFO resource matters:** earlier updaters check the downloaded file's version; `build_support.rs` writes
  it from the project's `VERSION`, with the icon and a PerMonitorV2 + UTF-8 manifest (`embed-resource`).
- **Unpack the web app by a hash of its contents**, never its length (Miftāḥ's first Rust shell used the length).
- **A floating window drawn by the app** (Adhkār's pill): decode its PNGs with WIC (`IWICImagingFactory`, 32bpp
  PBGRA), scale with `IWICBitmapScaler`, compose premultiplied pixels in software, push with `UpdateLayeredWindow`;
  `WS_EX_LAYERED | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE`, `MA_NOACTIVATE`; define `WM_MOUSELEAVE` (0x02A3) yourself.
- **Location** through WinRT `Windows.Devices.Geolocation.Geolocator` (crate features `Devices_Geolocation`,
  `Foundation`), with your own timeout.
- **The installer's window is a WebView2 page** (`NavigateToString`) with the app's fonts embedded as data URLs, so
  Arabic is shaped and the design is the app's own; a plain message box installs when WebView2 is missing.
- CSS: `font: 700 14px/1 inherit` is invalid (no `inherit` inside the shorthand) and drops the whole declaration.
- Screenshot the installer through its own debug port (`<APP>_DEBUG_PORT`, `<APP>_SETUP_STAGE/THEME/LANG`).
- `tools/cdp.js` makes its output argument a folder: write files inside it.

