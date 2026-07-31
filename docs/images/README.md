# User guide screenshots (PNG)

These PNGs are referenced from `USER_GUIDE.md` (paths like `docs/images/…`). In the extension **FAQ** tab, relative paths are resolved with `chrome.runtime.getURL`, so keep files under `docs/images/` in the packaged extension.

## How they were captured

The embedded automation browser only loads **http/https** pages, not `chrome-extension://` or `file://`. Captures use **static previews** served locally:

1. `npm run docs:preview` — builds `docs/preview/options-static.html` and `popup-static.html` from real extension HTML (no `chrome.*` APIs).
2. `npm run docs:serve` — serves the repo root at `http://127.0.0.1:8765`.
3. Browser screenshots saved by Cursor land under `%TEMP%\cursor\screenshots\docs\images\`. Copy into the repo with:

   `npm run docs:copy-screenshots`

Mocks (no live extension APIs): `floating-mock.html`, `context-menu-mock.html`.

## File list

| PNG | Source |
|-----|--------|
| `options-display.png` | Options static preview, Display, Basic |
| `display-advanced.png` | Same, Advanced, full page |
| `display-variable-usage.png` | Display Advanced, scrolled to Variable Usage |
| `display-context-menu-settings.png` | Section `#display-context-menu-section` |
| `display-floating-menu-settings.png` | Section `#floating-menu-display-section` |
| `display-default-behaviour.png` | Display tab, **Basic** — **Default behaviour** (Add / Edit / View + **Enable skills**). Live Options or `docs/preview/options-static.html` after `npm run docs:preview`. |
| `options-prompt-management.png` | Panel `#panel-prompt` |
| `options-skills-management.png` | Panel `#panel-skills` |
| `options-tags.png` | Panel `#panel-tags` |
| `options-providers.png` | Panel `#panel-providers` |
| `options-sharepoint.png` | Panel `#panel-sharepoint` |
| `options-shortcuts.png` | Panel `#panel-shortcuts` |
| `options-backup.png` | Panel `#panel-backup` |
| `options-faq.png` | Panel `#panel-faq` |
| `options-about.png` | Panel `#panel-about` |
| `popup-prompts.png` | `popup-static.html` |
| `popup-skills.png` | `popup-static.html?view=skills` |
| `floating-menu-mock.png` | `floating-mock.html` |
| `context-menu-mock.png` | `context-menu-mock.html` |
