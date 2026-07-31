# AI Codex - Config & supported surfaces

## Domain

- **SharePoint hosts:** any `https://*.sharepoint.com` tenant (manifest host permission + content script matches).
- Page-type detection accepts those hosts only; list matching still uses **your configured URL prefixes**.

## Supported pages

1. **PowerApp** – Any PowerApp on a SharePoint Online host (in scope when card selectors exist).
2. **Microsoft Lists** – List views on the same domain. Matching uses **only** the **URL prefixes** you configure on **assigned** list rows (no hardcoded default list URL).
   - **User-configured:** **Enable** (`sharePointEnabled` / `sharePointMenuFeatures`) controls whether **Save to library** is injected. **Assign lists** (Display) is only shown in Options when **Enable** is on; it stores **`sharePointActiveListIds`**. List definitions (`sharePointListConfigs`) are edited on **SharePoint Lists** regardless of **Enable**. Nothing is injected until **Enable** is on, you assign at least one list, and the URL matches. New list configs are **not** auto-assigned. Each config must include at least one URL prefix; the content script picks the **longest** matching prefix among **assigned** configs only.

## Page-type detection

- **List:** URL path matches `/Lists/<ListName>/AllItems.aspx` (or `AllItems`).
- **PowerApp:** Same SharePoint host, not a list URL → treated as PowerApp.
- **Unknown:** Non-SharePoint origin → no injection.

## Selectors

- **PowerApp:** `src/config/selectors.config.js` → `POWERAPP_SELECTORS` (placeholder until DOM is inspected).
- **Microsoft Lists:** `LIST_SELECTORS` in the same file. Rows: `[role="row"]` with `data-automationid^="row-"` or `data-automation-id^="row-"` (modern pages may use the hyphenated attribute). Title/description/content/tag columns use `field-*` ids from the column map (`tagFields` is an array of extra column ids). Tag parsing: delimiters `,;|newline`; SharePoint **multi-choice** `;#`-encoded values in the cell string; if the UI only concatenates pill text with no separators, parsing may not split (see `parseTagsFromSharePointCell` in `injector.js`). Selectors include both attribute spellings. Inject near `[data-automationid="heroCommands"]` or `[data-automation-id="heroCommands"]` when present.

## Settings (SharePoint lists)

- Injection and column mapping use **only** URL prefixes from **assigned** `sharePointListConfigs` rows. Users add **list configurations** (URL prefixes + column aliases). Storage: `sharePointListConfigs` (array). `listUrls` is kept as the union of all patterns for older code paths; `columnMap` mirrors the **first** configuration’s map.
