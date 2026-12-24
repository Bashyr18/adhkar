---
name: islamic-app-builder
description: >-
  Bashyr18's house method for building free, private, Sunnah-faithful Islamic apps end to end: a local-first web
  core in a native Android shell (Gradle-free Java, signed APK and Play bundle), a Rust WebView2 Windows edition
  (installer and one .exe) and an iOS shell where asked. Use whenever the user has an idea for an Islamic or Muslim
  app or wants to build, extend, redesign, audit, test, ship or promote one: Qurʾān, hadith, adhkār, duʿāʾ, tasbīḥ,
  ṣalāh, prayer times, qibla, Ramaḍān, fasting, zakāh, ḥajj and ʿumrah, seerah, Arabic learning, memorisation,
  children's learning, masjid tools, janāzah, farāʾiḍ, or anything with religious text. Also use for follow-up work
  even when the user names only one feature or does not say app: widgets, notifications, Arabic/RTL, onboarding,
  in-app updates, sync, printing, the illustrated guide, README, store listing, screenshots, promo films and
  LinkedIn or Facebook posts. It reuses mechanisms proven in Adhkār and Miftāḥ and sets the floor of quality, never
  the identity.
metadata:
  author: Bashyr18
---

# Islamic App Builder

This is Bashyr18’s house method for building Islamic apps as ṣadaqah jāriyah. It draws on Adhkār
(remembrance, prayer and seasonal practice), Miftāḥ (home education and family practice), and Rājiʿūn
(local janāzah and estate work). Before borrowing a mechanism or claiming parity, read
[project evidence and limits](references/project-evidence.md).

Read this file first, then use the reference map for the features and platforms in scope. **Unsure where to begin, or working
from a short request? [START-HERE.md](START-HERE.md) has the ten rules, a table from what the user says to what to do, and
step by step recipes with a finish line for each.** The skill
activates for Islamic software and its supporting materials. This skill is not for a standalone fiqh
question with no software task.

## Start here

1. Identify the task and its acceptance conditions. For an existing app, inspect the requested behavior, architecture, tests and release channel before changing them. For a new app, write the brief and choose the original identity before styling.
2. Start [research and acceptance](references/research-and-acceptance.md). Trace religious claims, rights, audience needs, platform constraints and testable outcomes. Ask one round of at most four material questions only if an answer changes the work. Keep independent work moving.
3. Choose requested hosts and their native capabilities. Prefer the existing architecture. For a new app, default to a local-first web core and thin native adapters where they satisfy the brief.
4. In one pass, build and prove the core journey through its normal entry point in English and Arabic, then complete the other requested features. Verify the packaged behavior and fix reproducible defects in scope. A build, install or release claim requires proof of that event.
5. Reuse approvals for actions they cover. Group outstanding authorization needs, including unapproved external downloads or publication. Report exact blockers alongside completed work.

## 1. Two kinds of knowledge: the floor, and the app's own

Everything those apps reached is **the floor**: the quality, safety, integrity and plumbing a new app
starts with. None of it is **the identity**. Keep the two apart, always.

| The floor: carry it into every app | The identity: invent it for every app |
|---|---|
| Verified religious text, grades, "Translation" | The name, the Arabic name, the logo and icon |
| The Sunnah shaping design decisions | The palette, the accent, the motif, the illustrations |
| English and Arabic, right to left | Typography beyond the Arabic text faces |
| Native depth (widgets, alarms, tile, haptics) | The home screen, the navigation, the layouts |
| Free, private, offline, no tracking | The voice of the copy, the onboarding story |
| Proof: tests, sweeps, real devices, screenshots | The signature feature only this app has |
| Responsiveness and accessibility budgets | The desktop's own design |
| The build, signing, release and update plumbing | The film's style, pacing and sound |

When this skill says "as in Adhkār" it means **reuse the mechanism** (the bridge, the router, the
updater, the layout engine, the render pipeline), never the look. Read
`references/identity-and-uniqueness.md` before designing anything a person will see; it explains how
to arrive at an original identity and lists what must never be copied from the reference apps.

## 2. Who we build for, and what never changes

The user builds Islamic apps as **ṣadaqah jāriyah**. They follow Sunni positions as the scholars of the
Salaf understood them, and they expect finished, signed, installable apps delivered end to end, never
plans or partial drafts. These are the non-negotiables; each exists because getting it wrong either
misrepresents the religion or breaks the user's trust.

1. **Religious text is never typed from memory.** Arabic comes from verified editions or datasets; translations are
   verbatim from the agreed source and labelled **"Translation"**, never "meaning"; hadith carry their
   grade, and only authentic narrations are used. Read `references/religious-integrity.md`.
2. **The Sunnah shapes the design.** Dhikr counted on the fingers by default; no bells, chimes or music,
   only the human voice (the adhān, a recitation, a nasheed sung unaccompanied); "Ramaḍān Mubārak";
   the basmalah on its own line; the morning adhkār end before Dhuhr and the evening begin at ʿAṣr.
3. **A considered, premium design of the app's own.** Calm motion, design that communicates instead of
   explaining itself, nothing touching an edge. The reference apps' system (`references/design-system.md`)
   is a vocabulary of good decisions to learn from, not a skin to copy.
4. **Native depth, not a wrapped website.** Widgets, exact-time notifications, a quick settings tile,
   shortcuts, haptics, offline first. Read `references/android-native.md`.
5. **English and Arabic, both first-class.** Full right-to-left, Eastern Arabic digits, native strings in
   notifications and widgets. No other languages unless the user asks.
6. **Free and private.** No ads, no account, no tracking. The network only for things the person
   requests, explicitly enables or has authorized under an existing policy, from named hosts. Keep the
   actual defaults and privacy copy aligned.
7. **Prove, don't assume.** Tests, sweeps, real devices, and screenshots you actually look at. A feature
   isn't done until you have seen it working. Read `references/quality-gates.md`.
8. **Ship the whole thing within scope.** For Android, build the requested signed APK and Play bundle.
   For Windows, build the exe and installer where applicable. For iOS, distinguish an unsigned preview
   from signed device, TestFlight or App Store distribution. Include the release assets, authenticated
   update metadata, illustrated guide, README and film required by the brief.
9. **Responsive before decorative; reachable by everyone.** Read `references/performance.md` and
   `references/accessibility.md`.
10. **Open source ready.** Formatted, one `VERSION`, CI green, the keystore never in the repository.
    Read `references/open-source.md`.
11. **Protect family data and high-consequence decisions.** Keep children’s records local and narrowly
    shared. Separate sourced education and examples from personal verdicts. Follow
    [research and acceptance](references/research-and-acceptance.md).

## 3. The App Brief

Before building, write `brief.md` in the new project from `assets/app-brief-template.md`. It records
what is specific to this app: purpose and core loop, audience, content and sources (with permission
status), **identity** (name, logo concept, palette, motif, typography, voice: all original, see the
template's prompts), features (from `references/feature-patterns.md` plus what is new), native
surfaces, the desktop, and decisions as they are made.

Gather it from what the user has said. Ask only what decides the build: one round, at most four
questions, recommended option first. Small choices take sensible defaults, noted in the brief.

## 4. The workflow

Work in phases, each ending with something verifiable. Keep the task list current and give one-line
updates; the user follows progress through those.

| Phase | What | Read |
|---|---|---|
| 0 Brief and identity | `brief.md`; the identity explored and chosen; scaffold from `assets/scaffold/`, the web skeleton and native shell copied from a reference app **and renamed, restyled and stripped** | identity-and-uniqueness, architecture |
| 1 Content | fetch approved source datasets to `tools/src/`, generate data with `build_*.py`, integrity tests alongside | religious-integrity |
| 2 Architecture and look | the app object, router, state and bridge; original tokens, motif and navigation; English and Arabic foundations; accessible onboarding and recovery states | architecture, design-system |
| 3 Features | the core loop first and excellent; each feature with its evidence, smoke checks and Arabic | feature-patterns |
| 4 Native | widgets, alarms, channels, tile, shortcuts, haptics | android-native |
| 5 Arabic | dictionary, patterns, RTL, native strings; test the bundled build | architecture |
| 6 Quality gates | content and smoke tests, parity, 320 px sweep, emulator audit, performance, accessibility, an adversarial bug hunt | quality-gates, performance, accessibility |
| 7 Polish | spacing, typesetting, wording, motion, light and dark, every accent | quality-gates § Final polish |
| 8 Ship | raise the canonical version; build requested APK, AAB, standalone and desktop assets; publish the authorized release with stable names, `SHA256SUMS.txt` and `SHA256SUMS.txt.sig` or the signature the updater expects; verify the updater | build-and-release, in-app-updates |
| 9 Guide and README | the illustrated guide (phone and desktop, installing step by step), the README, all pictures made from the app | guide-readme-and-screens |
| 10 Platform editions | Windows desktop design, shell, bridge parity, layout, sync and paper as needed. For iOS, verify native lifecycle, persistence and distribution separately | windows-desktop, ios-native |
| 11 Launch | the post, store copy, the film in three shapes | launch-and-marketing, promo-films |
| 12 Audits and waves | when asked: measurements first, every screen by name, waves the user chooses | audit-method |

When the user sends feedback, often a screenshot, treat it as one example of a class of problem: find the
root cause, fix it everywhere it occurs, check it on a device, and say what changed and what you couldn't
verify. If a fix lands in source but the user keeps seeing the old behaviour, their installed copy is
potentially stale. Compare the installed version, package and artifact with the candidate. Rebuild and
reinstall the isolated test copy, or use the authorized updater release, then verify the actual view.

## 5. Working habits

**Editing**
- Patch with Python scripts in the scratchpad (`rep()` with `assert s.count(old) == 1`), or the Edit tool;
  the Bash tool mangles heredocs with backslash escapes, quotes and `\n`. Prettier may reformat a line
  you are about to patch: read it again first.
- Read before building on something, and measure (ffprobe durations, real DOM rectangles, real heights).

**Seeing it work**
- Look at every screenshot; crop and zoom on the detail. Contact sheets for anything moving.
- Capture headlessly with `tools/cdp.js` (headless Edge). Seed state with
  `Page.addScriptToEvaluateOnNewDocument` (setting `localStorage` then reloading fails: the app saves over
  it on unload). Two runs at once need separate profiles (`CDP_PROFILE`). Git Bash rewrites `#/route`
  arguments into paths: pass `MSYS_NO_PATHCONV=1` for those commands only, never for the build.
- Verify fixes inside the shipped files (unzip the APK's `assets/www`, the exe's `app.zip`; match by
  pattern, names are minified).

**The user's computer and devices**
- A test copy of a desktop app appears on the user's screen: say so first, give it its own data folder
  and debug port, and stop only its PID. Never `taskkill /IM`. Look before stopping any process: a copy
  started at a time you don't recognise is probably the user's.
- Never touch the user's installed copy or data without saying what you are doing; their record lives
  apart from the program and survives a reinstall.
- Emulators: run read-only (`-read-only -no-snapshot`) so test changes vanish; keep the screen awake;
  security settings are changed only on a throwaway test emulator, never on a real device.
- Check where the actual build writes. Use per-job staging and keep notes outside temporary output.
  Serialize competing builds and renders on a legacy script that clears `build/` until you isolate staging.

**Git and GitHub**
- Preserve configured repository attribution. In Bashyr18’s own repos, use the authorized Bashyr18
  noreply identity and any required trailer. Inspect upstream before rebasing or pushing. Download-stat
  automation can advance the branch.
- CI runs Prettier: keep `prettier --check` green locally; generated files go in `.prettierignore`.
- Ask before downloads (name, source, size), anything outward-facing, and publishing; the user's go-ahead
  for one release does not cover the next. Batch new approvals and reuse explicit authorization.

**Rights and religion**
- Recordings are owned by whoever made them, even when the words are ancient. Use only what is public
  domain, openly licensed, or permitted, and record the source in the code and `NOTICE.md`.
- When the user asks for something with a scholarly concern (the adhān as background audio, for example),
  mention it once, plainly, and let them decide.

**Reporting**
- Say what is done and verified, what isn't verified, and what is open. Correct yourself first if an
  experiment disproves something you said. Record lasting project decisions in the brief. Record
  lasting preferences in memory with the user’s authorization. Propose skill changes and apply them
  on approval.

## 6. Definition of done

Apply the checks for the requested work and platforms. Use the full list for a complete launch.

- [ ] Every religious text has a verified source on file; translations verbatim with references and grades.
- [ ] Content tests, smoke tests and bridge parity pass; CI is green on GitHub.
- [ ] Every screen in scope checked in dark, light, English and Arabic, at 320 px; desktop edition at
      1333 × 790 and 1600 × 1000 with the sweep clean.
- [ ] Widgets, notifications and the tile exercised on a device.
- [ ] Onboarding teaches the core gesture by practice.
- [ ] Responsiveness measured against the budgets; no flash or redraw while idle or on a tap (`rest-check`), and any canvas
      comes back after the graphics card is lost (`gpu-check`).
- [ ] Each widget finishes something without opening the app. Foldable, tablet and round-watch layouts looked at.
- [ ] Store text names every surface the build contains, watch-face complications included, in every listed language.
- [ ] Accessibility checks pass, or what is open is stated.
- [ ] For an approved release, the canonical version is raised. The requested assets have stable names,
      signed update metadata where used, and checksums. Read them back on the named channel.
- [ ] When the user’s installed copy is in scope and the user authorizes updating it, verify it is current.
- [ ] The guide and README show this version's screens, made from the app.
- [ ] The identity is the app's own: nothing in its name, logo, palette, layouts or copy is borrowed
      from a reference app.
- [ ] A new app has an original signature feature and a working offline core journey in English and Arabic,
      with ordinary and failure states tested through its normal entry point.
- [ ] Religious claims and licensed assets have provenance. Disagreement and unresolved high-impact
      cases have an explicit editorial disposition. App, widget, guide and share-card evidence agrees.
- [ ] Upgrade, restore and retry preserve records. For family apps, exercise consent, role, profile,
      direct-route and export boundaries with synthetic data.
- [ ] Record build, signing, install, device and publication evidence separately for each requested target.
      Report unavailable checks and keep an unsigned iOS preview distinct from a store release.
- [ ] The user has the summary: what shipped, what is verified, what is open.

## 7. Reference map

| Read when | File |
|---|---|
| Designing anything people see; naming; the logo | `references/identity-and-uniqueness.md` |
| Any religious text, audio, ruling or wording | `references/religious-integrity.md` |
| UI, motion, copy, onboarding (a vocabulary, not a skin) | `references/design-system.md` |
| Structuring the web app, state, router, i18n | `references/architecture.md` |
| Widgets, alarms, notifications, tile, WebView shell | `references/android-native.md` |
| Building, signing, AAB, releases, testers, store | `references/build-and-release.md` |
| Google Play from bundle to review; after a rejection | `references/play-store.md` |
| A watch app, round screens, Tiles, complications | `references/wear-os.md` |
| Widgets that do the work, the island, the desktop pill, notifications | `references/widgets-and-pills.md` |
| Foldables, tablets, containers and spacing, onboarding on large screens | `references/foldables-and-large-screens.md` |
| A sky, weather, trees, seasons, storms; losing the graphics card | `references/living-sky.md` |
| Updates from inside the app (Android and Windows) | `references/in-app-updates.md` |
| Tests, emulator audit, bug hunt, final polish | `references/quality-gates.md` |
| Choosing and reusing proven features | `references/feature-patterns.md` |
| The illustrated guide, the README, screenshots, download counts | `references/guide-readme-and-screens.md` |
| Promo films: three shapes, motion, sound, rights | `references/promo-films.md` |
| A cinematic launch film in a world of its own | `references/film-world.md` |
| Posts, pitch, store copy, image prompts | `references/launch-and-marketing.md` |
| Responsiveness | `references/performance.md`, `assets/scaffold/tools/perf.sh` |
| Contrast, targets, screen readers | `references/accessibility.md`, `assets/scaffold/tools/a11y_check.py` |
| A full audit and upgrade waves | `references/audit-method.md` |
| Version, formatting, contributor files, CI | `references/open-source.md` |
| The Windows edition | `references/windows-desktop.md` |
| Starting a new app | `assets/app-brief-template.md`, `assets/scaffold/` |
| Research, fiqh uncertainty, family/privacy, visual proof and release readback | [Research and acceptance](references/research-and-acceptance.md) |
| Adhkār, Miftāḥ and Rājiʿūn evidence and limits | [Project evidence](references/project-evidence.md) |
| iPhone/iPad shell, parity, signing and device checks | [iOS native](references/ios-native.md) |
| Testing the skill on realistic prompts | [Evals](evals/evals.json), [Skill evaluation](references/skill-evaluation.md) |
