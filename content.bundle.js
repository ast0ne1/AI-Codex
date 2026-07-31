(() => {
  // src/config/constants.js
  function isAllowedSharePointHost(hostname) {
    const h = String(hostname || "").toLowerCase();
    return h === "sharepoint.com" || h.endsWith(".sharepoint.com");
  }
  var STORAGE_KEYS = {
    PROMPTS: "prompts",
    SKILLS: "skills",
    LIST_URLS: "listUrls",
    COLUMN_MAP: "columnMap",
    /** Multiple Microsoft List URL → column map entries (see getSharePointListConfigs). */
    SHAREPOINT_LIST_CONFIGS: "sharePointListConfigs",
    /** SharePoint list config ids where Save to library is active (unset = all configured lists). */
    SHAREPOINT_ACTIVE_LIST_IDS: "sharePointActiveListIds",
    POPUP_PAGE_SIZE: "popupPageSize",
    POPUP_VIEW_MODE: "popupViewMode",
    /** Variable placeholder handling: 'modal' | 'autoFocus'. */
    VARIABLE_USAGE: "variableUsage",
    /** Variable modal placeholder mode: 'varName' | 'custom'. */
    VARIABLE_PLACEHOLDER_MODE: "variablePlaceholderMode",
    /** Custom placeholder text (supports {{var}}). */
    VARIABLE_PLACEHOLDER_CUSTOM_TEXT: "variablePlaceholderCustomText",
    /** Use custom icons for the extension popup (toolbar icon when custom icons enabled). */
    POPUP_USE_CUSTOM_ICON: "popupUseCustomIcon",
    THEME: "theme",
    SHAREPOINT_ENABLED: "sharePointEnabled",
    /** Enabled SharePoint UI features (see SHAREPOINT_MENU_FEATURE_OPTIONS). */
    SHAREPOINT_MENU_FEATURES: "sharePointMenuFeatures",
    MODE: "mode",
    TAG_COLORS: "tagColors",
    /** Legacy install UUID key (unused; tracking disabled). Kept so old backups ignore cleanly. */
    ANALYTICS_VISITOR_ID: "analyticsVisitorId",
    /** URL patterns (one per line) where the floating prompt menu is shown. */
    FLOATING_MENU_URLS: "floatingMenuUrls",
    /** Whether the floating menu is enabled (shown on matching URLs). */
    FLOATING_MENU_ENABLED: "floatingMenuEnabled",
    /** Last FAB position on page: { right: number, bottom: number } in CSS pixels. */
    FLOATING_MENU_POSITION: "floatingMenuPosition",
    /** Whether right-click context menus (prompt + skill actions) are enabled. */
    CONTEXT_MENU_ENABLED: "contextMenuEnabled",
    /** Whether the "Use prompt" context submenu is shown (when context menus enabled). */
    CONTEXT_MENU_USE_PROMPT_ENABLED: "contextMenuUsePromptEnabled",
    /** Whether the "Copy prompt" submenu (clipboard only, copy compose mode) is shown. */
    CONTEXT_MENU_COPY_PROMPT_ENABLED: "contextMenuCopyPromptEnabled",
    /** Whether the "Add new prompt" context menu item is shown (when context menus enabled). */
    CONTEXT_MENU_ADD_PROMPT_ENABLED: "contextMenuAddPromptEnabled",
    /** Whether the "Use skill" context submenu is shown (when context menus enabled). */
    CONTEXT_MENU_USE_SKILL_ENABLED: "contextMenuUseSkillEnabled",
    /** Whether the "Copy skill" submenu (clipboard only) is shown. */
    CONTEXT_MENU_COPY_SKILL_ENABLED: "contextMenuCopySkillEnabled",
    /** Whether the "Add new skill" context menu item is shown (when context menus enabled). */
    CONTEXT_MENU_ADD_SKILL_ENABLED: "contextMenuAddSkillEnabled",
    /** When true, context-menu page script may run on granted http(s) wildcards; floating menu stays on assigned providers. */
    CONTEXT_MENU_BROAD_SITE_ACCESS: "contextMenuBroadSiteAccess",
    /** Number of prompts shown by default in the floating menu panel. */
    FLOATING_MENU_PAGE_SIZE: "floatingMenuPageSize",
    /** View mode in the floating menu panel: 'list' | 'card' | 'card-grid'. */
    FLOATING_MENU_VIEW_MODE: "floatingMenuViewMode",
    /** Whether the small toolbar (add/search/settings) is shown beneath the FAB. */
    FLOATING_MENU_TOOLBAR_ENABLED: "floatingMenuToolbarEnabled",
    /** Whether the Add prompt button is shown in the floating toolbar (when toolbar enabled). */
    FLOATING_MENU_TOOLBAR_ADD: "floatingMenuToolbarAdd",
    /** Whether the Search button is shown in the floating toolbar (when toolbar enabled). */
    FLOATING_MENU_TOOLBAR_SEARCH: "floatingMenuToolbarSearch",
    /** Whether the Settings button is shown in the floating toolbar (when toolbar enabled). */
    FLOATING_MENU_TOOLBAR_SETTINGS: "floatingMenuToolbarSettings",
    /** Whether to use custom FAB icons (when false, extension defaults are used). */
    FLOATING_MENU_FAB_ICON_ENABLED: "floatingMenuFabIconEnabled",
    /** Custom FAB icon (light theme) as data URL (empty = default). */
    FLOATING_MENU_FAB_ICON: "floatingMenuFabIcon",
    /** Custom FAB icon (dark theme) as data URL (empty = default). */
    FLOATING_MENU_FAB_ICON_DARK: "floatingMenuFabIconDark",
    /** Whether to use the matched provider's icon. */
    FLOATING_MENU_USE_PROVIDER_ICON: "floatingMenuUseProviderIcon",
    /** Bumped whenever floating menu display settings are saved so content scripts always get storage.onChanged (batch sets can omit unchanged keys). */
    FLOATING_MENU_DISPLAY_SYNC: "floatingMenuDisplaySync",
    /** Icon set: 'default' | 'preset2' | 'preset3' | 'custom' (legacy 'preset1' treated as default). When not 'custom', preset provides light/dark icons. */
    FLOATING_MENU_ICON_PRESET: "floatingMenuIconPreset",
    /** Master switch: when true, custom icon pickers are shown and icons can be used by context menu / FAB. */
    CUSTOM_ICONS_ENABLED: "customIconsEnabled",
    /** Use centralized custom icon for context menu items. */
    CONTEXT_MENU_USE_CUSTOM_ICON: "contextMenuUseCustomIcon",
    /** Prompt IDs marked as favourites (array of strings). */
    PROMPT_FAVOURITES: "promptFavourites",
    /** Skill IDs marked as favourites (array of strings). */
    SKILL_FAVOURITES: "skillFavourites",
    /** Theme preset: 'default' | 'ocean' | 'forest' | 'sage' | 'custom'. */
    THEME_PRESET: "themePreset",
    /** Custom theme variables for light mode (object of --var-name -> value). */
    CUSTOM_THEME_LIGHT: "customThemeLight",
    /** Custom theme variables for dark mode (object of --var-name -> value). */
    CUSTOM_THEME_DARK: "customThemeDark",
    /** Whether to show a custom header in popup, floating menu, options. */
    CUSTOM_HEADER_ENABLED: "customHeaderEnabled",
    /** Text used as prefix or full title depending on CUSTOM_HEADER_STYLE. */
    CUSTOM_HEADER_PREFIX: "customHeaderPrefix",
    /** 'prefix' = prefix + "AI Codex"; 'full' = use text as full title. */
    CUSTOM_HEADER_STYLE: "customHeaderStyle",
    /** Prompt ID assigned to keyboard shortcut slot 1 (Ctrl+Shift+1). */
    SHORTCUT_SLOT_1: "shortcutSlot1",
    SHORTCUT_SLOT_2: "shortcutSlot2",
    SHORTCUT_SLOT_3: "shortcutSlot3",
    SHORTCUT_SLOT_4: "shortcutSlot4",
    /** Chat input providers (for "Use here" and floating menu). Array of { id, name, patterns, element_selector, iconUrl?, iconUrlDark? }. */
    CHAT_PROVIDERS: "chatProviders",
    /** Trusted skill providers (for detecting SKILL.md or equivalent skill URLs). */
    SKILL_PROVIDERS: "skillProviders",
    /** Provider ids enabled for floating menu (patterns from these are used as FLOATING_MENU_URLS). */
    FLOATING_MENU_PROVIDER_IDS: "floatingMenuProviderIds",
    /** Popup default view: 'all' | 'favourites'. */
    POPUP_DEFAULT_VIEW: "popupDefaultView",
    /** Floating menu default view: 'all' | 'favourites'. */
    FLOATING_MENU_DEFAULT_VIEW: "floatingMenuDefaultView",
    /** Options page navigation visibility preferences. */
    OPTIONS_VISIBLE_TABS: "optionsVisibleTabs",
    /** Default form surface for add actions: 'sidepanel' | 'modal' | 'extended'. */
    DEFAULT_ADD_BEHAVIOR: "defaultAddBehavior",
    /** Default form surface for edit actions: 'sidepanel' | 'modal' | 'extended'. */
    DEFAULT_EDIT_BEHAVIOR: "defaultEditBehavior",
    /** Default form surface for view actions: 'sidepanel' | 'modal' | 'extended'. */
    DEFAULT_VIEW_BEHAVIOR: "defaultViewBehavior",
    /** Session: handoff to options page for inline (modal) add/edit/view. */
    OPTIONS_INLINE_FORM_INTENT: "optionsInlineFormIntent",
    /** Session: side panel / expanded form state (prompt-form.html). */
    PROMPT_FORM_STATE: "promptFormState",
    /** Whether the Skills section is shown when adding or editing a prompt. */
    SKILLS_ENABLED: "skillsEnabled"
  };
  var DEFAULT_SHAREPOINT_ENABLED = false;
  var SHAREPOINT_MENU_FEATURE_LIST_SAVE = "listSave";
  var SHAREPOINT_MENU_FEATURE_OPTIONS = [
    { id: SHAREPOINT_MENU_FEATURE_LIST_SAVE, label: "Save to library on Microsoft List pages" }
  ];
  var SHAREPOINT_MENU_FEATURE_IDS = SHAREPOINT_MENU_FEATURE_OPTIONS.map((o) => o.id);
  var DEFAULT_COLUMN_MAP = {
    title: "field-LinkTitle",
    description: "field-Description",
    content: "field-Prompt",
    /** Optional SharePoint column internal names (as field-*) to read as tags; multiple columns merge. */
    tagFields: []
  };
  var PAGE_TYPES = {
    /** SharePoint list view (e.g. AllItems.aspx) */
    LIST: "list",
    /** PowerApp or other app page */
    POWERAPP: "powerapp",
    /** Unknown / no injection */
    UNKNOWN: "unknown"
  };
  function getPageType(url) {
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" || !isAllowedSharePointHost(u.hostname)) return PAGE_TYPES.UNKNOWN;
      const pl = u.pathname.toLowerCase();
      if (/\/Lists\/[^/]+\/(AllItems|AllItems\.aspx)/i.test(u.pathname)) {
        return PAGE_TYPES.LIST;
      }
      if (pl.includes("/lists/") && pl.includes("allitems.aspx")) {
        return PAGE_TYPES.LIST;
      }
      return PAGE_TYPES.POWERAPP;
    } catch {
      return PAGE_TYPES.UNKNOWN;
    }
  }
  function isSupportedListUrl(url, listUrlPatterns = []) {
    const all = Array.isArray(listUrlPatterns) ? listUrlPatterns : [];
    const normalized = normalizeListPageUrl(url);
    return all.some((base) => normalized === base || normalized.startsWith(base));
  }
  function normalizeListPageUrl(url) {
    try {
      return String(url).replace(/#.*$/, "").split("?")[0];
    } catch {
      return "";
    }
  }
  function collectAllListUrlPatterns(configs) {
    if (!Array.isArray(configs)) return [];
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const c of configs) {
      if (!c || !Array.isArray(c.patterns)) continue;
      for (const p of c.patterns) {
        const s = String(p).trim();
        if (s && !seen.has(s)) {
          seen.add(s);
          out.push(s);
        }
      }
    }
    return out;
  }
  function filterSharePointConfigsByActiveListIds(configs, activeIds) {
    if (!Array.isArray(configs)) return [];
    const ids = Array.isArray(activeIds) ? activeIds : [];
    if (ids.length === 0) return [];
    const set = new Set(ids);
    return configs.filter((c) => c && typeof c.id === "string" && set.has(c.id));
  }
  function resolveColumnMapForListUrl(url, configs) {
    const normalized = normalizeListPageUrl(url);
    let best = null;
    let bestLen = -1;
    if (Array.isArray(configs)) {
      for (const c of configs) {
        if (!c || !c.columnMap || typeof c.columnMap !== "object") continue;
        if (!Array.isArray(c.patterns)) continue;
        for (const p of c.patterns) {
          const base = String(p).trim();
          if (!base) continue;
          if (normalized === base || normalized.startsWith(base)) {
            if (base.length > bestLen) {
              bestLen = base.length;
              best = c.columnMap;
            }
          }
        }
      }
    }
    const merge = (m) => {
      const tagFields = Array.isArray(m.tagFields) ? Array.from(new Set(m.tagFields.map((x) => String(x).trim()).filter(Boolean))) : [];
      return {
        title: typeof m.title === "string" && m.title.trim() ? m.title.trim() : DEFAULT_COLUMN_MAP.title,
        description: typeof m.description === "string" ? m.description : DEFAULT_COLUMN_MAP.description ?? "",
        content: typeof m.content === "string" && m.content.trim() ? m.content.trim() : DEFAULT_COLUMN_MAP.content,
        tagFields
      };
    };
    if (best) return merge(best);
    return merge(DEFAULT_COLUMN_MAP);
  }

  // src/storage.js
  function getFavourites() {
    return new Promise((resolve) => {
      chrome.storage.local.get(STORAGE_KEYS.PROMPT_FAVOURITES, (result) => {
        const v = result[STORAGE_KEYS.PROMPT_FAVOURITES];
        resolve(Array.isArray(v) ? v.filter((id) => typeof id === "string" && id) : []);
      });
    });
  }
  function setFavourites(ids) {
    return new Promise((resolve) => {
      const list = Array.isArray(ids) ? ids.filter((id) => typeof id === "string" && id) : [];
      chrome.storage.local.set({ [STORAGE_KEYS.PROMPT_FAVOURITES]: list }, resolve);
    });
  }
  function createStableId(title, content) {
    let str = (title || "").trim() + "\n" + (content || "").trim();
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h = Math.imul(31, h) + c | 0;
    }
    return "h-" + Math.abs(h).toString(36) + "-" + str.length;
  }
  function createUUID() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === "x" ? r : r & 3 | 8;
      return v.toString(16);
    });
  }
  function normalizeTags(tags) {
    if (!Array.isArray(tags)) return [];
    return tags.map((t) => String(t).trim()).filter(Boolean);
  }
  function normalizeStringIds(ids) {
    if (!Array.isArray(ids)) return [];
    return Array.from(new Set(ids.map((id) => String(id).trim()).filter(Boolean)));
  }
  function createPrompt(opts) {
    const now = Date.now();
    const id = opts.id || (opts.source === "custom" ? createUUID() : createStableId(opts.title, opts.content));
    return {
      id,
      title: (opts.title || "").trim(),
      content: (opts.content || "").trim(),
      description: opts.description !== void 0 ? String(opts.description || "").trim() : void 0,
      tags: normalizeTags(opts.tags),
      skillIds: normalizeStringIds(opts.skillIds),
      source: opts.source || "powerapp",
      createdAt: now,
      updatedAt: now
    };
  }
  function getPrompts() {
    return new Promise((resolve) => {
      chrome.storage.local.get(STORAGE_KEYS.PROMPTS, (result) => {
        const list = result[STORAGE_KEYS.PROMPTS];
        const prompts = Array.isArray(list) ? list : [];
        resolve(prompts.map((p) => ({ ...p, tags: normalizeTags(p.tags), skillIds: normalizeStringIds(p.skillIds) })));
      });
    });
  }
  function setPrompts(prompts) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: prompts }, resolve);
    });
  }
  function findDuplicate(list, opts) {
    if (opts.id) {
      const byId = list.find((p) => p.id === opts.id);
      if (byId) return byId;
    }
    const stableId = createStableId(opts.title, opts.content);
    return list.find(
      (p) => p.id === stableId || p.title === opts.title.trim() && p.content === opts.content.trim()
    );
  }
  async function addPrompt(prompt) {
    const list = await getPrompts();
    const dup = findDuplicate(list, prompt);
    if (dup) {
      return { added: false, prompt: dup };
    }
    list.push(prompt);
    await setPrompts(list);
    return { added: true, prompt };
  }
  async function removePrompt(id) {
    const list = await getPrompts();
    const next = list.filter((p) => p.id !== id);
    if (next.length === list.length) return false;
    await setPrompts(next);
    const [favourites, slots] = await Promise.all([getFavourites(), getShortcutSlots()]);
    const nextFavourites = favourites.filter((favId) => favId !== id);
    const nextSlots = {};
    if (slots.slot1 === id) nextSlots.slot1 = null;
    if (slots.slot2 === id) nextSlots.slot2 = null;
    if (slots.slot3 === id) nextSlots.slot3 = null;
    if (slots.slot4 === id) nextSlots.slot4 = null;
    if (nextFavourites.length !== favourites.length) {
      await setFavourites(nextFavourites);
    }
    if (Object.keys(nextSlots).length > 0) {
      await setShortcutSlots(nextSlots);
    }
    return true;
  }
  function normalizeColumnTagFields(v) {
    if (!Array.isArray(v)) return [];
    return Array.from(new Set(v.map((x) => String(x).trim()).filter(Boolean)));
  }
  function normalizeSharePointListConfigEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    const patterns = Array.isArray(raw.patterns) ? raw.patterns.map((p) => String(p).trim()).filter(Boolean) : typeof raw.patterns === "string" ? raw.patterns.split(/\n/).map((l) => l.trim()).filter(Boolean) : [];
    const cm = raw.columnMap && typeof raw.columnMap === "object" ? raw.columnMap : {};
    const columnMap2 = {
      title: typeof cm.title === "string" && cm.title.trim() ? cm.title.trim() : DEFAULT_COLUMN_MAP.title,
      description: typeof cm.description === "string" ? cm.description : DEFAULT_COLUMN_MAP.description ?? "",
      content: typeof cm.content === "string" && cm.content.trim() ? cm.content.trim() : DEFAULT_COLUMN_MAP.content,
      tagFields: normalizeColumnTagFields(cm.tagFields)
    };
    return { id, name, patterns, columnMap: columnMap2 };
  }
  function migrateLegacyListSettingsToConfig(result) {
    const urls = Array.isArray(result[STORAGE_KEYS.LIST_URLS]) ? result[STORAGE_KEYS.LIST_URLS] : [];
    const map = result[STORAGE_KEYS.COLUMN_MAP];
    const merged = map && typeof map.title === "string" && typeof map.content === "string" ? { ...DEFAULT_COLUMN_MAP, ...map } : { ...DEFAULT_COLUMN_MAP };
    merged.tagFields = normalizeColumnTagFields(merged.tagFields);
    return {
      id: "default",
      name: "Default",
      patterns: urls.filter((u) => typeof u === "string" && u.trim()),
      columnMap: merged
    };
  }
  function getSharePointListConfigs() {
    return new Promise((resolve) => {
      chrome.storage.local.get(
        [STORAGE_KEYS.SHAREPOINT_LIST_CONFIGS, STORAGE_KEYS.LIST_URLS, STORAGE_KEYS.COLUMN_MAP],
        (result) => {
          const stored = result[STORAGE_KEYS.SHAREPOINT_LIST_CONFIGS];
          if (Array.isArray(stored) && stored.length > 0) {
            const normalized = stored.map(normalizeSharePointListConfigEntry).filter(Boolean);
            if (normalized.length > 0) {
              resolve(normalized);
              return;
            }
          }
          resolve([migrateLegacyListSettingsToConfig(result)]);
        }
      );
    });
  }
  function getSharePointActiveListIds() {
    return new Promise((resolve) => {
      chrome.storage.local.get(STORAGE_KEYS.SHAREPOINT_ACTIVE_LIST_IDS, (result) => {
        const v = result[STORAGE_KEYS.SHAREPOINT_ACTIVE_LIST_IDS];
        if (v === void 0) resolve([]);
        else resolve(Array.isArray(v) ? v.filter((id) => typeof id === "string" && id) : []);
      });
    });
  }
  function getSharePointListConfigsForInjection() {
    return Promise.all([getSharePointListConfigs(), getSharePointActiveListIds()]).then(
      ([configs, activeIds]) => filterSharePointConfigsByActiveListIds(configs, activeIds)
    );
  }
  function normalizeSharePointMenuFeatures(arr) {
    if (!Array.isArray(arr)) return [];
    const allowed = new Set(SHAREPOINT_MENU_FEATURE_IDS);
    return [...new Set(arr.filter((id) => typeof id === "string" && allowed.has(id)))];
  }
  function getSharePointMenuFeatures() {
    return new Promise((resolve) => {
      chrome.storage.local.get(
        [STORAGE_KEYS.SHAREPOINT_MENU_FEATURES, STORAGE_KEYS.SHAREPOINT_ENABLED],
        (result) => {
          const feats = result[STORAGE_KEYS.SHAREPOINT_MENU_FEATURES];
          if (Array.isArray(feats)) {
            resolve(normalizeSharePointMenuFeatures(feats));
            return;
          }
          const legacy = result[STORAGE_KEYS.SHAREPOINT_ENABLED];
          const on = typeof legacy === "boolean" ? legacy : DEFAULT_SHAREPOINT_ENABLED;
          resolve(on ? [SHAREPOINT_MENU_FEATURE_LIST_SAVE] : []);
        }
      );
    });
  }
  function getSharePointEnabled() {
    return getSharePointMenuFeatures().then((f) => f.length > 0);
  }
  function getShortcutSlots() {
    return new Promise((resolve) => {
      chrome.storage.local.get(
        [STORAGE_KEYS.SHORTCUT_SLOT_1, STORAGE_KEYS.SHORTCUT_SLOT_2, STORAGE_KEYS.SHORTCUT_SLOT_3, STORAGE_KEYS.SHORTCUT_SLOT_4],
        (result) => {
          const id = (v) => typeof v === "string" && v.trim() ? v.trim() : null;
          resolve({
            slot1: id(result[STORAGE_KEYS.SHORTCUT_SLOT_1]),
            slot2: id(result[STORAGE_KEYS.SHORTCUT_SLOT_2]),
            slot3: id(result[STORAGE_KEYS.SHORTCUT_SLOT_3]),
            slot4: id(result[STORAGE_KEYS.SHORTCUT_SLOT_4])
          });
        }
      );
    });
  }
  function setShortcutSlots(slots) {
    return new Promise((resolve) => {
      const o = {};
      if (slots.slot1 !== void 0) o[STORAGE_KEYS.SHORTCUT_SLOT_1] = slots.slot1 || "";
      if (slots.slot2 !== void 0) o[STORAGE_KEYS.SHORTCUT_SLOT_2] = slots.slot2 || "";
      if (slots.slot3 !== void 0) o[STORAGE_KEYS.SHORTCUT_SLOT_3] = slots.slot3 || "";
      if (slots.slot4 !== void 0) o[STORAGE_KEYS.SHORTCUT_SLOT_4] = slots.slot4 || "";
      if (Object.keys(o).length === 0) {
        resolve();
        return;
      }
      chrome.storage.local.set(o, resolve);
    });
  }

  // src/config/selectors.config.js
  var POWERAPP_SELECTORS = {
    /** Container for a single prompt card (we inject one button per card). */
    CARD: '[data-automation-id="PromptCard"], .prompt-card, [class*="promptCard"]',
    /** Element containing the prompt title text. */
    TITLE: '[data-automation-id="PromptTitle"], .prompt-title, [class*="title"]',
    /** Element containing the prompt body/copyable content. */
    CONTENT: '[data-automation-id="PromptContent"], .prompt-content, [class*="content"]',
    /** Optional: attribute or element with stable unique id per card (e.g. data-id). */
    ID: "[data-id], [data-item-id]"
  };
  var LIST_SELECTORS = {
    /** Data rows only (exclude header row so button is not in header). */
    ROW: '[role="row"][data-automationid^="row-"]:not([class*="headerRow"]), [role="row"][data-automation-id^="row-"]:not([class*="headerRow"])',
    /** Element to inject the Favorite button into: hero commands (next to row actions). */
    INJECT_ANCHOR: '[data-automationid="heroCommands"], [data-automation-id="heroCommands"]',
    /** Cell containing the prompt title; prefer inner span (value) not header. */
    TITLE: '[data-automationid="field-LinkTitle"] [class*="heroText"], [data-automationid="field-LinkTitle"] span[title], [data-automationid="field-LinkTitle"], [data-automation-id="field-LinkTitle"] [class*="heroText"], [data-automation-id="field-LinkTitle"] span[title], [data-automation-id="field-LinkTitle"]',
    /** Cell containing the main prompt content (Prompt column). */
    CONTENT: '[data-automationid="field-Prompt"], [data-automation-id="field-Prompt"]',
    /** Cell containing description (alias configurable in settings). */
    DESCRIPTION: '[data-automationid="field-Description"], [data-automation-id="field-Description"]',
    /** Stable id. */
    ID: '[data-automationid^="row-selection-"], [data-automation-id^="row-selection-"]'
  };
  function getSelectorsForPageType(pageType2) {
    return pageType2 === PAGE_TYPES.LIST ? LIST_SELECTORS : POWERAPP_SELECTORS;
  }

  // src/analytics-events.js
  var TRACKING_ENABLED = false;
  var ANALYTICS_EVENTS = Object.freeze({
    // Prompt events
    PROMPT_ADDED: "prompt_added",
    PROMPT_COPIED: "prompt_copied",
    PROMPT_USED: "prompt_used",
    PROMPTS_IMPORTED: "prompts_imported",
    PROMPTS_EXPORTED: "prompts_exported",
    // Skill events
    SKILL_ADDED: "skill_added",
    SKILL_COPIED: "skill_copied",
    SKILL_USED: "skill_used",
    SKILLS_IMPORTED: "skills_imported",
    SKILLS_EXPORTED: "skills_exported"
  });
  var ANALYTICS_EVENT_ATTRS = Object.freeze({
    [ANALYTICS_EVENTS.PROMPT_ADDED]: ["type", "source", "surface"],
    [ANALYTICS_EVENTS.PROMPT_COPIED]: ["source", "slot"],
    [ANALYTICS_EVENTS.PROMPT_USED]: ["source", "provider", "slot"],
    [ANALYTICS_EVENTS.PROMPTS_IMPORTED]: ["count", "format", "source"],
    [ANALYTICS_EVENTS.PROMPTS_EXPORTED]: ["count", "format", "source", "type"],
    [ANALYTICS_EVENTS.SKILL_ADDED]: ["type", "source", "surface"],
    [ANALYTICS_EVENTS.SKILL_COPIED]: ["source", "slot"],
    [ANALYTICS_EVENTS.SKILL_USED]: ["source", "provider", "slot"],
    [ANALYTICS_EVENTS.SKILLS_IMPORTED]: ["count", "format", "source"],
    [ANALYTICS_EVENTS.SKILLS_EXPORTED]: ["count", "format", "source", "type"]
  });

  // src/analytics.js
  function trackEvent(_name, _data = {}) {
    if (!TRACKING_ENABLED) return;
  }

  // src/injector.js
  var DATA_INJECTED = "plc-injected";
  var DATA_PROMPT_ID = "plc-prompt-id";
  var pageType = "unknown";
  var listConfigs = [];
  var columnMap = { ...DEFAULT_COLUMN_MAP };
  var favoritedIds = /* @__PURE__ */ new Set();
  function queryOne(root, selectorList) {
    const selectors = selectorList.split(",").map((s) => s.trim());
    for (const sel of selectors) {
      const el = root.querySelector(sel);
      if (el) return el;
    }
    return null;
  }
  function getText(root, selectorList) {
    const el = queryOne(root, selectorList);
    return el ? (el.textContent || "").trim() : "";
  }
  function getCellText(card, fieldId, preferValue = false) {
    const cell = card.querySelector(
      `[data-automationid="${fieldId}"], [data-automation-id="${fieldId}"]`
    );
    if (!cell) return "";
    if (preferValue && fieldId.includes("LinkTitle")) {
      const span = cell.querySelector('[class*="heroText"]') || cell.querySelector("span[title]");
      return span ? (span.textContent || span.getAttribute("title") || "").trim() : (cell.textContent || "").trim();
    }
    let text = (cell.textContent || "").trim();
    if (!text) text = (cell.innerText || "").trim();
    if (!text) {
      const input = cell.querySelector('input[type="text"], textarea');
      if (input && "value" in input) text = String(input.value || "").trim();
    }
    return text;
  }
  function parseTagsFromSharePointCell(raw) {
    if (!raw || typeof raw !== "string") return [];
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.includes(";#")) {
      const parts = trimmed.split(";#").map((t) => t.trim()).filter((t) => t.length > 0).filter((t) => !/^\d+$/.test(t));
      if (parts.length > 0) return parts;
    }
    return trimmed.split(/[,;\n|]+/).map((t) => t.trim()).filter(Boolean);
  }
  function extractListTags(card, tagFieldIds) {
    if (!Array.isArray(tagFieldIds) || tagFieldIds.length === 0) return [];
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const fid of tagFieldIds) {
      const text = getCellText(card, fid, false);
      for (const tag of parseTagsFromSharePointCell(text)) {
        if (!seen.has(tag)) {
          seen.add(tag);
          out.push(tag);
        }
      }
    }
    return out;
  }
  function extractFromCard(card, selectors) {
    let title, description, content;
    let tags = [];
    if (pageType === "list") {
      title = getCellText(card, columnMap.title, true);
      description = getCellText(card, columnMap.description, false);
      content = getCellText(card, columnMap.content, false);
      tags = extractListTags(card, columnMap.tagFields || []);
    } else {
      title = getText(card, selectors.TITLE);
      description = "";
      content = getText(card, selectors.CONTENT);
    }
    let id = "";
    const idEl = selectors.ID ? queryOne(card, selectors.ID) : null;
    if (idEl) {
      id = (idEl.getAttribute("data-id") || idEl.getAttribute("data-item-id") || idEl.getAttribute("data-automationid") || idEl.getAttribute("data-automation-id") || "").trim();
    }
    if (!id && pageType === "list") {
      id = (card.getAttribute("data-automationid") || card.getAttribute("data-automation-id") || card.getAttribute("data-grid-row") || "").trim();
    }
    const stableId = id || createStableId(title, content);
    return { title, description: description || "", content, id: stableId, tags };
  }
  function createButton(isFavorited, promptId) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "plc-fav-btn";
    btn.setAttribute(DATA_PROMPT_ID, promptId);
    btn.setAttribute("aria-label", isFavorited ? "Saved to library" : "Save to library");
    btn.textContent = isFavorited ? "\u2605 Saved" : "\u2606 Save";
    btn.dataset.favorited = isFavorited ? "1" : "0";
    return btn;
  }
  function createFavHost(btn) {
    const host = document.createElement("div");
    host.className = "plc-fav-host";
    host.appendChild(btn);
    return host;
  }
  function showSaveAddedFeedback(btn) {
    btn.classList.remove("plc-fav-confirm-pulse");
    void btn.offsetWidth;
    btn.classList.add("plc-fav-confirm-pulse");
    const endPulse = () => btn.classList.remove("plc-fav-confirm-pulse");
    btn.addEventListener("animationend", endPulse, { once: true });
    setTimeout(endPulse, 650);
    const host = btn.parentElement;
    if (!host || !host.classList.contains("plc-fav-host")) return;
    host.querySelectorAll(".plc-fav-toast").forEach((el) => el.remove());
    const toast = document.createElement("span");
    toast.className = "plc-fav-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.textContent = "Added to library";
    btn.insertAdjacentElement("afterend", toast);
    requestAnimationFrame(() => {
      toast.classList.add("plc-fav-toast--visible");
    });
    const dismiss = () => {
      toast.classList.remove("plc-fav-toast--visible");
      toast.classList.add("plc-fav-toast--out");
      setTimeout(() => toast.remove(), 320);
    };
    setTimeout(dismiss, 2200);
  }
  function ensureStyles() {
    if (document.getElementById("plc-injector-styles")) return;
    const style = document.createElement("style");
    style.id = "plc-injector-styles";
    style.textContent = `
    .plc-fav-host {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      vertical-align: middle;
    }
    .plc-fav-wrap.plc-fav-host { margin-top: 4px; }
    [data-automationid="heroCommands"] .plc-fav-host,
    [data-automation-id="heroCommands"] .plc-fav-host { margin-left: 2px; }
    .plc-fav-btn {
      font-size: 12px;
      font-weight: 600;
      padding: 4px 8px;
      cursor: pointer;
      border: 1px solid #1976d2;
      border-radius: 4px;
      background: #fff;
      color: #1976d2;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .plc-fav-btn:hover { background: #e3f2fd; border-color: #1565c0; color: #1565c0; }
    .plc-fav-btn:focus { outline: 2px solid #1976d2; outline-offset: 1px; }
    .plc-fav-btn[data-favorited="1"] { background: #1976d2; color: #fff; border-color: #1976d2; }
    .plc-fav-btn[data-favorited="1"]:hover { background: #1565c0; border-color: #1565c0; color: #fff; }
    @keyframes plc-fav-save-pulse {
      0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(25, 118, 210, 0.45); }
      55% { transform: scale(1.07); box-shadow: 0 0 0 8px rgba(25, 118, 210, 0.12); }
      100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(25, 118, 210, 0); }
    }
    .plc-fav-btn.plc-fav-confirm-pulse { animation: plc-fav-save-pulse 0.55s ease-out; }
    .plc-fav-toast {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.02em;
      line-height: 1.2;
      color: #064e3b;
      background: linear-gradient(165deg, #ecfdf5 0%, #d1fae5 48%, #a7f3d0 100%);
      border: 1px solid rgba(16, 185, 129, 0.35);
      border-radius: 9999px;
      padding: 6px 12px 6px 7px;
      opacity: 0;
      transform: translateY(-5px) scale(0.94);
      transition:
        opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1),
        transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      pointer-events: none;
      white-space: nowrap;
      box-shadow:
        0 1px 0 rgba(255, 255, 255, 0.65) inset,
        0 1px 2px rgba(5, 46, 22, 0.06),
        0 6px 16px rgba(5, 150, 105, 0.2);
    }
    .plc-fav-toast::before {
      content: '';
      flex-shrink: 0;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background-image:
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E"),
        linear-gradient(145deg, #34d399 0%, #059669 55%, #047857 100%);
      background-repeat: no-repeat, no-repeat;
      background-position: center, center;
      background-size: 11px 11px, 100% 100%;
      box-shadow:
        0 1px 0 rgba(255, 255, 255, 0.25) inset,
        0 2px 5px rgba(5, 150, 105, 0.4);
    }
    .plc-fav-toast.plc-fav-toast--visible { opacity: 1; transform: translateY(0) scale(1); }
    .plc-fav-toast.plc-fav-toast--out {
      opacity: 0;
      transform: translateY(-3px) scale(0.96);
      transition: opacity 0.32s ease, transform 0.32s ease;
    }
  `;
    document.head.appendChild(style);
  }
  function processCard(card) {
    if (card.getAttribute(DATA_INJECTED) === "1") return;
    const selectors = getSelectorsForPageType(pageType);
    const { title, content, id } = extractFromCard(card, selectors);
    if (!title && !content) return;
    const isFavorited = favoritedIds.has(id);
    const btn = createButton(isFavorited, id);
    btn.addEventListener("click", async () => {
      const sel = getSelectorsForPageType(pageType);
      if (btn.dataset.favorited === "1") {
        const storedId = btn.getAttribute(DATA_PROMPT_ID);
        if (storedId) {
          await removePrompt(storedId);
          favoritedIds.delete(storedId);
        }
        btn.dataset.favorited = "0";
        btn.textContent = "\u2606 Save";
        btn.setAttribute("aria-label", "Save to library");
      } else {
        const fresh = extractFromCard(card, sel);
        if (!fresh.title && !fresh.content) return;
        const prompt = createPrompt({
          title: fresh.title,
          description: fresh.description,
          content: fresh.content,
          tags: fresh.tags,
          source: "powerapp",
          id: fresh.id
        });
        const addResult = await addPrompt(prompt);
        if (addResult.added) {
          trackEvent(ANALYTICS_EVENTS.PROMPT_ADDED, {
            type: "list-save",
            source: "float-ui",
            surface: "inline"
          });
        }
        favoritedIds.add(fresh.id);
        btn.setAttribute(DATA_PROMPT_ID, fresh.id);
        btn.dataset.favorited = "1";
        btn.textContent = "\u2605 Saved";
        btn.setAttribute("aria-label", "Saved to library");
        showSaveAddedFeedback(btn);
      }
    });
    ensureStyles();
    card.setAttribute(DATA_INJECTED, "1");
    const injectAnchor = pageType === "list" && selectors.INJECT_ANCHOR ? card.querySelector(selectors.INJECT_ANCHOR) : null;
    if (injectAnchor) {
      const isHeroCommands = injectAnchor.getAttribute("data-automationid") === "heroCommands" || injectAnchor.getAttribute("data-automation-id") === "heroCommands";
      if (isHeroCommands) {
        injectAnchor.appendChild(createFavHost(btn));
      } else {
        const wrap = document.createElement("div");
        wrap.className = "plc-fav-wrap plc-fav-host";
        wrap.appendChild(btn);
        injectAnchor.appendChild(wrap);
      }
    } else {
      const fallback = card.querySelector("[data-automation-id], .ms-List-cell, .ms-DetailsRow") || card;
      (fallback || card).appendChild(createFavHost(btn));
    }
  }
  function scanAndInject() {
    const selectors = getSelectorsForPageType(pageType);
    const containerSelector = pageType === "list" ? selectors.ROW : selectors.CARD;
    const list = document.querySelectorAll(containerSelector);
    list.forEach((node) => {
      var _a;
      if (pageType === "list") {
        if ((_a = node.getAttribute("class")) == null ? void 0 : _a.includes("headerRow")) return;
      }
      processCard(node);
    });
  }
  async function initInjector(prefetchedListConfigs = null) {
    const url = window.location.href;
    pageType = getPageType(url);
    listConfigs = prefetchedListConfigs && Array.isArray(prefetchedListConfigs) ? prefetchedListConfigs : await getSharePointListConfigsForInjection();
    const extraPatterns = collectAllListUrlPatterns(listConfigs);
    if (pageType === "unknown") return;
    if (pageType === "list" && !isSupportedListUrl(url, extraPatterns)) return;
    columnMap = resolveColumnMapForListUrl(url, listConfigs);
    const prompts = await getPrompts();
    favoritedIds = new Set(prompts.map((p) => p.id));
    ensureStyles();
    scanAndInject();
    const observer = new MutationObserver(() => {
      scanAndInject();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes[STORAGE_KEYS.SHAREPOINT_LIST_CONFIGS] || changes[STORAGE_KEYS.LIST_URLS] || changes[STORAGE_KEYS.COLUMN_MAP] || changes[STORAGE_KEYS.SHAREPOINT_ACTIVE_LIST_IDS]) {
        getSharePointListConfigsForInjection().then((cfgs) => {
          listConfigs = cfgs;
          if (pageType === "list") {
            columnMap = resolveColumnMapForListUrl(window.location.href, cfgs);
          }
        });
      }
      if (!changes.prompts) return;
      const next = changes.prompts.newValue;
      favoritedIds = new Set(Array.isArray(next) ? next.map((p) => p.id) : []);
      document.querySelectorAll(".plc-fav-btn").forEach((btn) => {
        const id = btn.getAttribute(DATA_PROMPT_ID);
        const fav = favoritedIds.has(id);
        btn.dataset.favorited = fav ? "1" : "0";
        btn.textContent = fav ? "\u2605 Saved" : "\u2606 Save";
        btn.setAttribute("aria-label", fav ? "Saved to library" : "Save to library");
      });
    });
  }

  // content.js
  Promise.all([getSharePointEnabled(), getSharePointListConfigsForInjection()]).then(([enabled, listConfigs2]) => {
    if (!enabled) return;
    return initInjector(listConfigs2);
  }).catch((err) => console.error("[AI Codex]", err));
})();
//# sourceMappingURL=content.bundle.js.map
