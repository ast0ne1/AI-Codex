# Extension packaging guide

Use this when building a zip or directory for the Chrome Web Store (or loading unpacked).

## Files and folders USED at runtime

These are referenced by the manifest, HTML, or JS imports and **must be included**:

| Path | Referenced by |
|------|----------------|
| `manifest.json` | — |
| `background.js` | manifest |
| `popup.html`, `popup.css`, `popup.js` | manifest, popup |
| `options.html`, `options.css`, `options.js` | manifest, options_ui |
| `prompt-form.html`, `prompt-form.css`, `prompt-form.js` | manifest (side_panel) |
| `content.bundle.js` | manifest (content_scripts) |
| `context-menu-content.js`, `floating-menu.js` | manifest (content_scripts) |
| `paste-helpers.js` | Shipped with release zips (same as repo); referenced in docs / future injection |
| `vendor/xlsx.full.min.js` | `options.html` (web spreadsheet import) |
| `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png` | manifest |
| `icons/icon32.png`, `icons/icon32_dm.png` | manifest (web_accessible_resources), floating menu |
| `icons/icon48_dm.png` | popup.html, options.html (dark header logo) |
| `USER_GUIDE.md` | options page FAQ (fetched via `chrome.runtime.getURL`) |
| `docs/images/*.png` | figures embedded in the user guide (`![…](docs/images/…)` → `getURL`) |
| `src/storage.js` | background, options, popup, prompt-form, content.bundle (from content.js) |
| `src/analytics.js` | stub (tracking disabled); background, options, popup, prompt-form |
| `src/analytics-events.js` | event name constants only; tracking disabled |
| `src/dynamic-content-scripts.js` | background, options (floating menu / context-menu script registration) |
| `src/theme.js` | options, popup |
| `src/config/constants.js` | storage, theme, analytics, background, options, popup, prompt-form, injector |
| `src/config/default-providers.js` | storage, background, options, dynamic-content-scripts |
| `src/config/default-skill-providers.js` | storage |
| `src/config/selectors.config.js` | injector (bundled into content.bundle.js) |
| `src/injector.js` | content.js (bundled into content.bundle.js) |

## Exclude when packaging (do not ship)

### 1. Build and tooling (not needed at runtime)

- **`node_modules/`** — Never include. Used only for `npm run build` and icon generation.
- **`scripts/`** — Build scripts (`build-content.js`, `generate-icons.js`). Run `npm run build` before packaging to produce `content.bundle.js`.
- **`content.js`** — Source for the content script. The packaged extension uses **`content.bundle.js`** (built output). Keep `content.js` in the repo but exclude it from the **package zip** if you want the smallest upload; the store only needs `content.bundle.js`.
- **`content.bundle.js.map`** — Source map. Safe to exclude from the package to reduce size.
- **`icons/bkp/`** — Optional local backup folder under `icons`. **`pack-unpacked-extension.bat`** and **`build.bat`** copy `icons/` with **`robocopy /XD bkp`** so it is not included in release zips or `dist/`.

### 2. Remnants / other projects (not part of this extension)

- **`docs/`** — Mostly reference only. **Exception:** ship **`docs/images/*.png`** with the extension so the FAQ tab can load user-guide screenshots (`chrome.runtime.getURL('docs/images/…')`).
  - **`docs/preview/`**, **`docs/images/README.md`** — For regenerating captures locally; optional in the store zip.
  - **`docs/promptmanager-main/`** — Different extension (“Open Prompt Manager”). Not used by AI Codex. Safe to remove or keep only for reference.
  - **`docs/analytics-events-overview.html`** — Historical analytics reference (tracking is disabled in this release).

### 3. Optional (documentation only)

- **`README.md`**, **`CONFIG.md`**, and other PRD / product docs — Not loaded by the extension. Include only if you want them in the zip for reference.

---

## Minimal “include” list for the package

If you prefer to **include only what’s needed**:

```
manifest.json
background.js
popup.html, popup.css, popup.js
options.html, options.css, options.js
prompt-form.html, prompt-form.css, prompt-form.js
content.bundle.js
context-menu-content.js
floating-menu.js
paste-helpers.js
vendor/
  xlsx.full.min.js
icons/
  icon16.png, icon48.png, icon128.png
  icon32.png, icon32_dm.png, icon48_dm.png
USER_GUIDE.md
docs/images/
  (all .png files referenced from the guide)
src/
  analytics-events.js
  analytics.js
  storage.js
  theme.js
  dynamic-content-scripts.js
  config/
    constants.js
    default-providers.js
    default-skill-providers.js
    selectors.config.js
  injector.js
```

## Before packaging

1. Run **`npm run build`** so `content.bundle.js` is up to date (from `content.js`).
2. Ensure all files in the “Minimal include” list exist.
3. Create the zip (or point Chrome at the folder) **without** `node_modules/`, `docs/`, `scripts/`, `content.js`, and optionally `*.map` and doc files.

### `pack-unpacked-extension.bat` (Windows, no PowerShell)

From the extension root, double-click or run **`pack-unpacked-extension.bat`**. It writes **`releases\ai-codex-latest-v-<version>.zip`** using **`cscript`** (reads `manifest.json`) and **`tar`** (creates the zip; included with Windows 10 build 17063+). It copies every runtime file listed above (including **`src/dynamic-content-scripts.js`** and **`vendor/xlsx.full.min.js`**). It does **not** run `npm run build`; do that first if you changed `content.js`.

Tracking is disabled in source (`TRACKING_ENABLED = false`; analytics send path removed). There is no separate no-tracking pack variant.
