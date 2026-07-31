# AI Codex - User Guide

![Settings — About](docs/images/options-about.png)

---

## At a glance

- **Browse your library**: open the popup and switch between **Prompts** and **Skills**.
- **Insert quickly**: use right-click **Use prompt** / **Use skill**, floating menu **Use here**, or shortcut slots; use **Copy prompt** / **Copy skill** in the same menu when you only want the composed text on the clipboard.
- **Manage content**: add/edit/delete prompts and skills from dedicated management tabs.
- **Configure behavior**: theme, icons, context menus, floating menu, variable handling, and tab visibility are in **Display**.
- **Back up and restore**: full backup includes prompts, skills, providers, shortcuts, display settings, and more.

---

## Opening the extension

- **Popup**: click the toolbar icon.
- **Settings (Options)**: click the popup gear or right-click extension icon -> **Options**.

Main settings sections include:

- **Display**
- **Prompt Management**
- **Skills Management**
- **Tag Management**
- **Providers**
- **SharePoint Lists**
- **Shortcuts**
- **System Backup**
- **FAQ**
- **About**

![Settings — Display (Basic)](docs/images/options-display.png)

In **Display → Advanced → Options Menu Visibility**, you can show or hide optional tabs (including **SharePoint Lists**) in the top settings menu.

---

## Popup usage

The popup has two modes:

- **Prompts**
- **Skills**

Use the footer view switch to toggle between **Prompts** and **Skills** at any time.

![Toolbar popup — Prompts](docs/images/popup-prompts.png)

![Toolbar popup — Skills](docs/images/popup-skills.png)

**+ Add** in the header and **Add your first item** on an empty list open the same flow: a **chooser** to create a **new prompt** or a **new skill**. That is the same in both views—only the list below changes with the mode. Your **Display → Default behaviour → Add** setting still controls **Side panel**, **Modal (inline)**, or **Extended**.

### In Prompts mode

- Search by title/description/content.
- Filter by tag.
- Toggle **Favourites**.
- Set default opening view to **All Prompts**, **All Skills**, **Favourites: Prompts**, or **Favourites: Skills** in Display settings.
- Copy, edit, delete, or open details.
- Opening a **prompt** shows a detail view with **Copy** and **Edit** icon buttons.
- The **Edit** button in the detail view respects the default **Edit** behaviour setting (**Side panel**, **Modal (inline)**, or **Extended**).

### In Skills mode

- Search/filter skills.
- Toggle **Favourites**.
- Copy skill content block.
- Opening a **skill** shows a detail view with **Copy** and **Edit** icon buttons.
- The **Edit** button respects the default **Edit** behaviour setting (**Side panel**, **Modal (inline)**, or **Extended**).
- **+ Add** / **Add your first item** still offer **new prompt** or **new skill** (see above).

---

## Prompts

Prompts support:

- Title, description, tags, and main prompt text.
- Variable placeholders using `{{variableName}}`.
- Optional attached skills (`skillIds`) to include when composing output in prompt/skill workflows.

### Prompt Management tab

![Prompt Management](docs/images/options-prompt-management.png)

- Add prompt
- Export prompts (JSON): choose which prompts to include; **Select all** includes every prompt (filter the list first if you only want a subset)
- **Import** prompts: see [Importing prompts](#importing-prompts) below
- Filter: **All prompts**, **Favourites**, **Version history**
- Search and list/card/grid view
- Edit/delete/favourite
- Clear all prompts

### Importing prompts

**Import** opens **Import prompts**:

1. **Local file (JSON or CSV)** — Opens the file picker. **JSON** replaces your whole prompt library (with a confirmation if imported IDs match existing prompts). **CSV** opens the column-mapping step and **appends** new prompts.
2. **Web spreadsheet (XLSX)** — Paste a URL to load the workbook’s **first worksheet**. Works with **Google Sheets** (share links are converted to an export URL), **SharePoint / OneDrive** (you must be signed in to Microsoft in the same browser; viewer-style links are retried as downloads automatically), or any direct **`.xlsx`** link the browser can fetch. If a non-Microsoft URL ends with **`.xlsx?…`**, the extension also tries the same path **without** the query string (SharePoint-style URLs keep their full query). If a share link still fails, use the file’s **Download** action and paste that URL.

**Column mapping** (CSV and web XLSX):

- Map **Title**, **Description**, **Prompt text**, and **Tags** to columns.
- Dropdown labels use the **first row’s** cell text; blank cells show **Column 1**, **Column 2**, …; duplicate labels become **Name (2)**, **Name (3)**, etc.
- **Use first row as header** (default **on**): the first row only names columns and is **not** imported as a prompt. Turn it **off** if every row—including the first—is data.

**Web XLSX only — matches in your library:**

- If a row’s **title** and **description** (trimmed) match an existing prompt, **Review matching prompts** appears before import.
- For each match choose **Overwrite existing**, **Skip**, or **Add as new** (or **Apply to all matches below**). Overwrite updates prompt text/tags and keeps the same prompt id, favourites, and version-history behaviour.

### Version history

Version history supports:

- View a saved version (title, description, tags, assigned skills, and prompt text)
- Compare two versions — diffs title, description, tags, assigned skills, and prompt text
- Restore previous version (including its skill assignments)

---

## Skills

Skills are reusable markdown-like content blocks you can store and reuse independently or attach to prompts.

### Skills Management tab

![Skills Management](docs/images/options-skills-management.png)

- Add skill
- Export skills (**Skills.md**): choose which skills to include; **Select all** includes every skill (filter the list first if you only want a subset)
- Import skill from markdown file
- Filter: **All skills**, **Favourites**, **Version history**
- Search and list/card/grid view
- Copy / Edit / Delete / Favourite skill
- Clear all skills

### Skill version history

Skill version history supports:

- View a saved version (title, description, tags, and skill content)
- Compare two versions — diffs title, description, tags, and skill content
- Restore previous version

---

## Tag Management

Tags organize prompts and skills for filtering, search, and coloured pills in lists. You can manage them in one place or while editing individual prompts and skills.

Configure in **Settings -> Tag Management**.

![Tag Management — options](docs/images/options-tags.png)

- **Add tag**: enter a **Tag name**, optionally open **Select prompts…** and/or **Select skills…** to attach the tag when you create it, then **Add tag**.
- **Tags in your library**: for each tag you can:
  - Choose a **colour** preset (how the tag appears in prompt/skill lists).
  - **Edit assignments** — open a dialog with **Prompts** and **Skills** tabs; uncheck items to remove the tag from them, then **Save**.
  - **Rename** — changes the tag name everywhere it is used (prompts and skills).
  - **Remove from all** — removes that tag from every prompt and skill (confirmation required).

The **Tags** tab refreshes when prompts or skills change in storage (for example after **Save to library** from SharePoint), without reloading the whole settings page.

- Tags can also be added or toggled from **Prompt Management** and **Skills Management** when you edit a prompt or skill.
- If you do not need this tab, hide it under **Display → Advanced → Options Menu Visibility → Tag Management**.

---

## Variable behavior

Variable handling is configured in:

**Settings -> Display -> Advanced -> Variable Usage**

![Display — Variable Usage](docs/images/display-variable-usage.png)

Options:

- **Modal**: prompt for variable values before insertion (default).
- **Auto-focus**: insert immediately and **select** the first variable placeholder (e.g. `{{name}}`) so you can type over it; works the same when the chat field is inside an embedded iframe composer.

Placeholder text in variable input forms is configurable:

- **Variable name** (default)
- **Custom text**

Custom text supports `{{var}}` token (replaced with each variable name).

---

## Context menu (right-click)

Enable in:

**Settings -> Display -> Context menu display**

![Display — Context menu settings](docs/images/display-context-menu-settings.png)

![Context menu (illustration)](docs/images/context-menu-mock.png)

When the context menu is enabled, the extension adds top-level entries on the page (including on editable fields and when text is selected). Each entry opens a submenu listing your prompts or skills by title. The menu is built in the **frame where you right-click**—useful for editors and embedded inputs inside iframes.

You can show or hide each group independently under **Settings -> Display -> Context menu display** (prompt groups and skill groups are separate toggles):

- **Use prompt** — Composes the prompt (and any attached skills in **use** style—see below), **inserts** at the cursor in the focused/right-clicked field when possible, **and** copies the same string to the clipboard.
- **Copy prompt** — Composes the prompt (and attached skills in **copy** style—see below) and puts it on the clipboard **only**; the page field is **not** modified.
- **Add new prompt** — Opens the add-prompt flow (respects **Default behaviour** on the Display tab).
- **Use skill** — Composes the skill text in **use** style, **inserts** and **copies** like **Use prompt**.
- **Copy skill** — Composes the skill text in **copy** style and copies **only** (no insert).
- **Add new skill** — Opens the add-skill flow (same default-behaviour rules).

**Use** vs **Copy** composition (prompts with attached skills, or standalone skills): **Copy** builds a compact block—prompt body, then the skill attachment content. **Use** adds the same pieces but inserts a short instruction line between them so the pasted text explicitly tells the model to treat the following block as supporting **skills** context (aligned with the floating menu **Copy** vs **Use here** behavior). If there are no attached skills, prompt **Use** and **Copy** produce the same body; for a skill-only action, **Use skill** vs **Copy skill** still differ when that instruction line applies.

**Use prompt** / **Use skill** paste into the field you right-clicked when possible and mirror the composed text to the clipboard (including literal `{{variable}}` placeholders in prompts). They do **not** open the variable modal or auto-focus selection—that behavior applies to **floating menu Use here** and **keyboard shortcut** insertion (content script path), not to this context-menu path.

**Copy prompt** / **Copy skill** never insert into the page. A toast at the bottom shows **Copied to clipboard** or **Could not copy to clipboard** when the clipboard step finishes.

After **Use prompt** or **Use skill**, a short toast at the bottom summarizes the outcome: **Prompt inserted** / **Skill inserted** when the text was placed in the field (insert is prioritized in the message). If insert failed but the clipboard succeeded: **Could not insert in page, Prompt copied to clipboard** (or **Skill**). If both failed: **Could not copy Prompt to clipboard** (or **Skill**). Empty or whitespace-only composed text shows **No prompt text to use.** or **No skill text to use.** (no insert or clipboard attempt).

---

## Floating menu

Enable in:

**Settings -> Display -> Floating menu display**

![Display — Floating menu settings](docs/images/display-floating-menu-settings.png)

![Floating menu (illustration)](docs/images/floating-menu-mock.png)

Key points:

- Appears on sites matching assigned **Prompt providers**.
- Has a built-in view switch (dot tabs) to toggle between **Prompts** and **Skills**.
- Each card has three action buttons: **Copy**, **Edit**, and **Use here**.
- Clicking a card (outside the buttons) opens a scrollable read-only detail view, which also has **Copy**, **Edit**, and **Use here**.
- The **Edit** button respects the default **Edit** behaviour setting (**Side panel**, **Modal (inline)**, or **Extended**).
- The **Add** button respects the default **Add** behaviour setting (same three options).
- Set default opening view to **All Prompts**, **All Skills**, **Favourites: Prompts**, or **Favourites: Skills**.
- **Use here** pastes into the chat field using, in order: the focused editable (never the floating panel’s own fields), a field you **right-clicked** (context menu marks it), or the matched provider selector. When a **prompt provider** has **Iframe embed** on (under **Providers → Prompt providers → edit → Advanced**) and at least one **Iframe URL pattern**, the floating menu stays on the **parent shell** only—no duplicate FAB inside the embed, and background paste can scan subframes when needed. **Providers without** iframe embed + patterns use a **faster** path (main document only) when the menu has focus instead of the chat field—typical for ChatGPT-style sites. Opening an iframe composer host as the **top-level** tab still shows the menu when that host matches a provider pattern.
- **Long prompts** (e.g. 1000+ words): **Use here** (and shortcut paste via the content script) use a faster path for large plain text in **contenteditable** fields (`paste-helpers.js`). **Right-click Use prompt / Use skill** uses a simpler in-page insert and may be slower on very large **contenteditable** bodies. **Copy prompt** / **Copy skill** only update the clipboard (no insert), so they avoid that insert path. Very long pastes in **textarea** fields with **Auto-focus** variables skip extra delayed selection retries used for shorter text (background paste path).
- Variable behavior (**Modal** vs **Auto-focus**) applies to **Use here** the same as elsewhere.
- Configurable list size, view mode, and toolbar buttons (Add/Search/Settings).
- Supports custom FAB icons and optional **Use provider icon**: when on, a matched provider’s icon URL is used directly on the FAB (`<img src="…">`), which is less often blocked by strict page **CSP** than fetch-then-data-URL loading; if the icon fails to load, preset/default FAB icons apply again.

---

## Providers

![Providers](docs/images/options-providers.png)

Providers tab has two subtypes:

- **Prompt providers**: URL patterns + chat input selector used for insertion targets and floating menu matching. **Advanced** can turn on **Iframe embed** and list **Iframe URL patterns** when the chat UI loads inside an iframe (same wildcard style as page patterns)—useful so the FAB appears on the shell page only, not inside the embed.
- **Skill providers**: URL patterns + skill URL marker (`skill_url_contains`) for skill-source workflows.

Both can include optional icon URL/local image.

---

## Display settings

Display has **Basic** and **Advanced** levels.

![Display — Advanced (full page)](docs/images/display-advanced.png)

### Basic covers

- Theme preset and appearance
- Popup display options
- Context menu enablement
- Floating menu enablement and assigned providers
- **Default behaviour** — **Side panel**, **Modal (inline)** as a **compact centered extension window** on the same browser window (dimmed backdrop and card layout aligned with the options inline prompt modal; not drawn inside the web page, because sites’ security policies block extension pages in iframes), or **Extended** (large popup, same as Expand in the side panel) for Add, Edit, and View; changes take effect immediately (auto-saved on change). Popup, floating menu, and context-menu flows respect the same choices.
- **Enable skills** toggle — when off, hides the Skills attachment section from all add/edit prompt forms (side panel, extended window, and inline modal)

### Advanced adds

- Variable Usage section (mode + placeholder behavior)
- Custom header
- Custom icons (with friendly preset labels: **Preset 1: Message Icon**, **Preset 2: AI Message**)
- Per-item context menu toggles (**Use** / **Copy** / **Add** for prompts and for skills)
- Floating toolbar item toggles
- **Use provider icon** toggle for floating menu (when on, the FAB uses each site’s matched provider icon URL directly when available, instead of the FAB preset; see **Floating menu** above)
- Options tab visibility controls (including **SharePoint Lists**, plus sub-toggles for **Prompt Providers** and **Skill Providers** within the Providers tab)

---

## Keyboard shortcuts

![Shortcuts](docs/images/options-shortcuts.png)

Configure in **Settings -> Shortcuts**:

- Assign prompt to slot 1-4.
- Open Chrome shortcut settings from the provided link.

Typical defaults:

- Open prompt list: `Ctrl+Shift+P` / `Cmd+Shift+P`
- Insert slot 1-4: `Ctrl+Shift+1..4` / `Cmd+Shift+1..4`
- Slot 4 key may require manual assignment in Chrome.

---

## System Backup

![System Backup](docs/images/options-backup.png)

### Export full backup

Includes current data/settings such as:

- Prompts (with skill assignments, version history, and last-copied timestamps)
- Skills (with version history)
- Tag colors
- Favourites (prompts and skills)
- Shortcut slots
- Prompt providers + skill providers
- Floating-menu provider assignments
- Display/theme/icon settings
- Popup and floating menu default view preferences
- Context menu settings (prompt + skill items)
- Variable usage and placeholder settings
- Options tab visibility
- Default form behavior settings (Add/Edit/View)
- Enable skills toggle
- SharePoint settings (all **list configurations**: URL prefixes + column maps per list; **Assign lists** / active list ids; older backups may only have flat `listUrls` + single `columnMap`)

### Restore from backup

- Replaces current prompts, skills, and settings with backup contents.
- Prompts are restored with their skill assignments (`skillIds`), version history, and timestamps.
- Skills are restored with their version history.
- The confirmation dialog lists what will be replaced (prompts, skills, and settings).
- If the restore encounters an error, the specific error message is displayed.
- Legacy analytics visitor ids are not restored (tracking is disabled in this release).

---

## SharePoint Lists

![SharePoint Lists](docs/images/options-sharepoint.png)

Open **SharePoint Lists** in the settings menu (after **Providers** by default). If you hide it, turn it back on under **Display → Advanced → Options Menu Visibility**.

Configure:

- Add and edit list definitions on **SharePoint Lists** whenever you like; you do not need **Display → SharePoint menu display → Enable** on first. Turn **Enable** on to reveal **Assign lists** on Display (like **Assign providers**): nothing is active until you add chips from the dropdown; lists you add later on **SharePoint Lists** do **not** turn on automatically—you assign them there, then **Save**. **Enable** also controls whether **Save to library** appears on matching Microsoft List pages. Remove a chip to exclude a list. Save only appears on list views whose URL matches a prefix on an assigned configuration when **Enable** is on (there is no separate hardcoded default list URL).
- One or more **list configurations**, each with optional **name**, **URL prefixes** (one per line — required: prefix or full `AllItems.aspx` URL), and **column aliases** (title, description, content, and optional **tag columns** — one `field-…` internal name per line). Put the most specific prefixes in a dedicated configuration when you use several lists. If several prefixes match the same page, the **longest** one wins.
- Tag values are taken from the cell’s visible text: **comma / semicolon / pipe / newline** separation works; **SharePoint multi-choice** often appears as **`;#Value1;#Value2`** in the cell and is split automatically. If your view renders many choices as separate pills with **no** separators in `textContent`, labels can run together — use a view or column format that shows separated text, or rely on `;#` encoding when the list exposes it.

---

## Default behaviour — Side panel, Modal, or Extended

**Settings → Display → Default behaviour** (under **Basic**; you do not need to switch to Advanced to see it)

![Display — Default behaviour](docs/images/display-default-behaviour.png)

The **Default behaviour** setting on the **Display** tab controls how prompts and skills open for **Add**, **Edit**, and **View** actions. You can set each independently. It applies to both Prompt Management and Skills Management, and the same choices are used from the **popup**, **floating menu**, and **context menu**. **Modal (inline)** shows the add/edit UI over the **page you’re on**; if that isn’t possible (e.g. internal browser pages), the extension opens the settings page with the same flow instead.

Each dropdown can be set to one of the following:

- **Side panel** — Opens in the Chrome side panel. An **Expand** button inside the side panel opens a wider popout (**Extended**-style) window if you need more room without changing the default.
- **Modal (inline)** — Opens the full add/edit form in a **centered extension popup** on the current window. From **Options** only, the same UI still opens as dialogs **inside** the settings page.
- **Extended** — Opens the large **prompt-form** window (same experience as **Expand** from the side panel).

**Clicking a card** (anywhere on the row, not a button) opens in **view-only mode**: fields are read-only, Save and Delete are hidden, and the Cancel button becomes **Close**. This uses the **View** default behaviour setting.

**Clicking the Edit button** (pencil icon) on a card opens in **edit mode** and uses the **Edit** default behaviour setting.

Behavior settings auto-save immediately on change — no need to press the main Save button.

---

## Tips

- Use tags + favourites together: tags narrow by topic, favourites pin high-frequency items.
- In popup and floating UI, switch between **Prompts** and **Skills** first, then search; this is faster than broad searching.
- Choose default view intentionally: **All prompts** (general use), **All skills** (skill-first workflows), or **Favourites** (high-repeat prompts).
- For multi-site use, assign only the providers you actually need to floating menu to reduce clutter.
- If insertion misses the target field, verify the provider's chat input selector in **Providers -> Prompt providers**.
- Use **Use provider icon** in floating menu when you work across many AI tools; it gives instant site context.
- For variable-heavy prompts, keep **Variable Usage = Modal** to reduce mistakes.
- For rapid drafting, use **Auto-focus** variable mode so you can replace the first placeholder inline and continue typing.
- In custom variable placeholder text, include `{{var}}` so each input still shows which variable it is for.
- Attach skills to prompts when you want reusable supporting instructions included during copy/use workflows.
- Keep large reusable instruction sets as standalone skills; attach them only where needed to avoid prompt bloat.
- Use Prompt/Skill Management list/grid views based on task: list for scanning metadata, card/grid for browsing content.
- Use shortcut slots for your top prompts; assign slot 4 manually in Chrome if not already configured.
- Before bulk changes, export a full backup; restore covers prompts, skills, providers, and display behavior settings.
- Use **Skills Management → Export skills** to pick skills (or **Select all**), then generate a portable **Skills.md** file for documentation or sharing.
- For data migration: use prompt JSON import for exact library replacement; use **CSV** or **Web spreadsheet (XLSX)** when adding prompt rows from spreadsheets (see [Importing prompts](#importing-prompts)).
- Use **Clear all favourites** (not clear all prompts) when you only want to reset starred items.
- Use **Version history** in Skills Management before major skill edits so you can quickly compare and restore.
- In **Display -> Advanced**, hide tabs you rarely use to simplify settings navigation.
- Set default Add/Edit/View behavior (**Side panel**, **Modal (inline)**, or **Extended**) to match your workflow. **Modal** uses a centered extension popup (or the settings page when you’re already in Options, or if the popup can’t be opened); **Side panel** adds an expand path; **Extended** opens the large window directly.
- Default behaviour dropdowns auto-save on change — you do not need to press Save.
- If you rarely attach skills to prompts, disable **Enable skills** under Default behaviour to keep the add/edit prompt form focused.
- Click a card to view its details in read-only mode (uses the **View** behaviour setting); use the **Edit** button when you intend to make changes (uses the **Edit** behaviour setting). Both respect **Side panel**, **Modal (inline)**, or **Extended** independently.
- Keep SharePoint list URL prefixes and column aliases updated (per **list configuration**) to avoid save-field mismatches on list pages.
- After changing SharePoint settings, reload the extension or list page as needed and keep a recent backup before large changes.

---

## Top 10 workflows

1. **First-time setup (5 minutes)**
   - Open **Display** and set theme, popup/floating view mode, and default opening view (**All Prompts / All Skills / Favourites: Prompts / Favourites: Skills**).
   - Enable context menu and/or floating menu only if you plan to use them immediately.
   - Set Add/Edit/View defaults (**Side panel**, **Modal (inline)**, or **Extended**) in **Display** (Default behaviour). Changes auto-save immediately.
   - Toggle **Enable skills** off in **Display** (same section) if you only work with prompts and want a simpler form.

2. **Daily prompt reuse**
   - Open popup -> switch to **Prompts** -> filter by tag -> star recurring prompts.
   - Set popup default view to **Favourites** for quickest repeat access.

3. **Daily skill reuse**
   - Open popup or floating menu -> switch to **Skills** view.
   - Set default opening view to **All skills** if skills are your primary workflow.

4. **Skill-assisted prompt output**
   - Store reusable instruction blocks as **Skills**.
   - Attach skills to selected prompts so copy/use flows include supporting context.

5. **Fast insertion while writing**
   - Use right-click **Use prompt** / **Use skill** for local text fields (the menu runs in the frame where you right-click).
   - Use right-click **Copy prompt** / **Copy skill** when you only need the composed text on the clipboard and do **not** want to change the field.
   - Use floating **Use here** on supported provider pages; for embedded chat UIs, click into the chat field first so insertion targets the right frame.

6. **Variable-safe insertion**
   - Use `{{variableName}}` placeholders in prompts.
   - Choose **Modal** variable mode when accuracy matters; switch to **Auto-focus** when speed matters.
   - For prompts with variables, prefer **floating menu Use here** or **shortcut** insertion if you want the modal or auto-focus flow; **context menu Use prompt** inserts literals including `{{…}}`. **Copy prompt** puts the same composed text (including placeholders) on the clipboard without inserting.

7. **Cross-tool floating menu setup**
   - In **Providers -> Prompt providers**, verify URL patterns/selectors.
   - In **Display -> Floating menu display**, assign only needed providers.
   - Optionally enable **Use provider icon** for quick tool recognition.

8. **Keyboard-first workflow**
   - Assign top prompts to shortcut slots 1-4.
   - Use quick shortcut insertion for repetitive tasks without opening popup lists.

9. **Bulk library migration**
   - Use **Prompt Management → Import → Local file** and choose **JSON** to replace a library exactly.
   - Use **Import → Local file → CSV** or **Import → Web spreadsheet (XLSX)** when adding prompts from spreadsheet-style content (see [Importing prompts](#importing-prompts)).
   - Use **Skills Management -> Import** to add skills from markdown files.
   - Use **Skills Management → Export skills** to choose skills (or **Select all**) and create a single **Skills.md** file when you need a portable skill pack.
   - For full environment migration (prompts + skills + settings), prefer **System Backup** export/restore.
   - Validate tags and favourites after migration.

10. **Safe change management**
   - Export **System Backup** before major edits/imports.
   - Restore backup to recover prompts (with skill assignments and version history), skills (with version history), providers, and display behavior settings.
   - If restore fails, the error message indicates the specific cause; check the browser console for details.

---

## Privacy

This extension does **not** collect usage analytics or telemetry. Your prompts, skills, and settings stay in local browser storage unless you export or back them up.

---

## Version

v0.2.0 (see `release_notes.md` for the full change list)
