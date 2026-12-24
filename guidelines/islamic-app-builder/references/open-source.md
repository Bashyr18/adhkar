# Making a project ready to publish as open source

The user plans to open-source these apps. Code that strangers will read and change must be clean,
safe to publish, and guarded by checks that run without us. This is what Adhkār needed.

## Contents
1. Before the first public commit
2. One version, one place
3. Reformatting without changing behaviour
4. The contributor files
5. Automated checks
6. What the user has already decided

## 1. Before the first public commit

| Item | Why | How |
|---|---|---|
| The signing key and its password | If committed, the key must be treated as leaked, and updates can be forged | Keep `keystore/` out of the repository (`.gitignore`), ideally outside the project folder entirely, with `build.sh` reading its path from an environment variable |
| Build output and installed tools | They would add tens of MB and churn on every build | Ignore `build/`, `dist/`, `*.idsig`, `tools/.node/node_modules/`, `tools/.bin/`; keep `package.json` and `package-lock.json` |
| A licence | Without one, nobody may reuse the code | The user's choice: GPL-3.0 stops someone adding adverts and closing it; Apache-2.0 or MIT allows the widest reuse |
| Third-party notices | Fonts under the SIL Open Font License must ship with the licence text; recordings need their terms recorded | A `NOTICE` file listing each source and its terms |
| Generated files | `data.js` and `hadith.js` come from the build | Generate them in the build and in CI; whether to commit them is the user's call (committing them lets the app run straight from a clone) |
| The README | An out-of-date README misleads every contributor | Rewrite for contributors (§4) |

`.gitignore` used in Adhkār:

```
build/
dist/
*.idsig
keystore/
tools/.node/node_modules/
tools/.bin/
.claude/
*.log
```

## 2. One version, one place

- A `VERSION` file: line 1 is the name people see (`11.7`), line 2 is the code Android compares (`27`).
- `build.sh` reads both and passes them to both `aapt2 link` calls; the manifest carries **no**
  `versionCode` or `versionName` (they disagreed before, and the build script silently won).
- `bundle.py` prepends `window.APP_VERSION='<name>';` to the bundle, so the web build shows the same
  version in About.
- Tests: `VERSION` holds a name and a code; the manifest has no version of its own.
- Raise the code for every release that leaves the machine; never lower it (a phone refuses to
  install a lower code over a higher one).

## 3. Reformatting without changing behaviour

The biggest readability win was reformatting lines of up to 1,037 characters. Do it once, in its own
step, and **prove** it changed nothing:

1. Ask before downloading the formatter (Prettier, about 11 MB from npm), then install it into
   `tools/.node` with an exact version.
2. Add `.prettierrc.json` (`printWidth 120`, `singleQuote`, `trailingComma none`, `endOfLine lf`) and
   `.prettierignore` (generated files, data tables such as the city list, build output, tools).
3. Bundle the app **before** (`python tools/bundle.py web <scratch>/pre x`).
4. Run Prettier on `web/js/*.js`, `web/*.css`, `tools/*.js`.
5. Bundle **after** and `cmp` the minified `app.js` and `app.css`. If they are byte-for-byte
   identical, the reformat changed only layout. (Adhkār's were.)
6. Run every test.

Lines still over the width afterwards are single text strings; leave them.

## 4. The contributor files

**README.md:** what the app is, its principles (why it is shaped as it is), the layout of the
project, how to build (including `npm ci` in `tools/.node`), the version file, signing, the tests,
and how content is sourced (with the `FIX` and `NOTE` dictionaries). Adhkār's README is the model.

**CONTRIBUTING.md:** two sets of rules.
- *Religious content:* nothing typed by hand; verbatim with source and grade; only authentic
  narrations; corrections and explanations written down in `FIX`/`NOTE`; **a named reviewer** for
  any content change; audio that matches the text, from a human reciter.
- *Code and design:* format before committing; test what you change (and add a check named as a
  sentence about what the user experiences); every new setting in `defaults()`; every new string
  with its Arabic; escape everything put into the page; the house voice (no em dashes,
  "Translation", "Ramaḍān Mubārak", transliteration with its marks); no bells or music; check on a
  phone in both themes, both languages and at 320 px.

## 5. Automated checks

`.github/workflows/test.yml` (template in `assets/scaffold/.github/workflows/test.yml`), on every
push and pull request:

1. Node 22, Java 17 (for the JS↔Java parity test) and Python 3.12;
2. `cd tools/.node && npm ci`;
3. `prettier --check` on the formatted files;
4. build the content (`build_content.py`, `build_hadith.py`);
5. `node tools/test.js` and `node tools/smoke.js` (both exit non-zero on failure).

## 6. What the user has already decided (Adhkār)

- Their permission for The Clear Quran, the sunnah.com translations and the hisnmuslim.com Arabic
  covers publishing them in a public repository.
- They own the posture illustrations.
- Their contact email appears in the app's About page.

Do not raise these again. For a new app, ask once about each new source or asset, and record the
answer in memory.
