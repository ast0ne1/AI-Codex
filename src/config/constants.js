/**
 * Extension constants and default configuration.
 * Domain, list URL matching, and page-type detection.
 */

/**
 * True for Microsoft SharePoint Online hosts (any tenant).
 * Manifest host_permissions / content_scripts use https://*.sharepoint.com/*.
 * @param {string} hostname
 * @returns {boolean}
 */
export function isAllowedSharePointHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  return h === 'sharepoint.com' || h.endsWith('.sharepoint.com');
}

/** Storage key for user-configured additional list URLs (array of strings). */
export const STORAGE_KEYS = {
  PROMPTS: 'prompts',
  SKILLS: 'skills',
  LIST_URLS: 'listUrls',
  COLUMN_MAP: 'columnMap',
  /** Multiple Microsoft List URL → column map entries (see getSharePointListConfigs). */
  SHAREPOINT_LIST_CONFIGS: 'sharePointListConfigs',
  /** SharePoint list config ids where Save to library is active (unset = all configured lists). */
  SHAREPOINT_ACTIVE_LIST_IDS: 'sharePointActiveListIds',
  POPUP_PAGE_SIZE: 'popupPageSize',
  POPUP_VIEW_MODE: 'popupViewMode',
  /** Variable placeholder handling: 'modal' | 'autoFocus'. */
  VARIABLE_USAGE: 'variableUsage',
  /** Variable modal placeholder mode: 'varName' | 'custom'. */
  VARIABLE_PLACEHOLDER_MODE: 'variablePlaceholderMode',
  /** Custom placeholder text (supports {{var}}). */
  VARIABLE_PLACEHOLDER_CUSTOM_TEXT: 'variablePlaceholderCustomText',
  /** Use custom icons for the extension popup (toolbar icon when custom icons enabled). */
  POPUP_USE_CUSTOM_ICON: 'popupUseCustomIcon',
  THEME: 'theme',
  SHAREPOINT_ENABLED: 'sharePointEnabled',
  /** Enabled SharePoint UI features (see SHAREPOINT_MENU_FEATURE_OPTIONS). */
  SHAREPOINT_MENU_FEATURES: 'sharePointMenuFeatures',
  MODE: 'mode',
  TAG_COLORS: 'tagColors',
  /** Legacy install UUID key (unused; tracking disabled). Kept so old backups ignore cleanly. */
  ANALYTICS_VISITOR_ID: 'analyticsVisitorId',
  /** URL patterns (one per line) where the floating prompt menu is shown. */
  FLOATING_MENU_URLS: 'floatingMenuUrls',
  /** Whether the floating menu is enabled (shown on matching URLs). */
  FLOATING_MENU_ENABLED: 'floatingMenuEnabled',
  /** Last FAB position on page: { right: number, bottom: number } in CSS pixels. */
  FLOATING_MENU_POSITION: 'floatingMenuPosition',
  /** Whether right-click context menus (prompt + skill actions) are enabled. */
  CONTEXT_MENU_ENABLED: 'contextMenuEnabled',
  /** Whether the "Use prompt" context submenu is shown (when context menus enabled). */
  CONTEXT_MENU_USE_PROMPT_ENABLED: 'contextMenuUsePromptEnabled',
  /** Whether the "Copy prompt" submenu (clipboard only, copy compose mode) is shown. */
  CONTEXT_MENU_COPY_PROMPT_ENABLED: 'contextMenuCopyPromptEnabled',
  /** Whether the "Add new prompt" context menu item is shown (when context menus enabled). */
  CONTEXT_MENU_ADD_PROMPT_ENABLED: 'contextMenuAddPromptEnabled',
  /** Whether the "Use skill" context submenu is shown (when context menus enabled). */
  CONTEXT_MENU_USE_SKILL_ENABLED: 'contextMenuUseSkillEnabled',
  /** Whether the "Copy skill" submenu (clipboard only) is shown. */
  CONTEXT_MENU_COPY_SKILL_ENABLED: 'contextMenuCopySkillEnabled',
  /** Whether the "Add new skill" context menu item is shown (when context menus enabled). */
  CONTEXT_MENU_ADD_SKILL_ENABLED: 'contextMenuAddSkillEnabled',
  /** When true, context-menu page script may run on granted http(s) wildcards; floating menu stays on assigned providers. */
  CONTEXT_MENU_BROAD_SITE_ACCESS: 'contextMenuBroadSiteAccess',
  /** Number of prompts shown by default in the floating menu panel. */
  FLOATING_MENU_PAGE_SIZE: 'floatingMenuPageSize',
  /** View mode in the floating menu panel: 'list' | 'card' | 'card-grid'. */
  FLOATING_MENU_VIEW_MODE: 'floatingMenuViewMode',
  /** Whether the small toolbar (add/search/settings) is shown beneath the FAB. */
  FLOATING_MENU_TOOLBAR_ENABLED: 'floatingMenuToolbarEnabled',
  /** Whether the Add prompt button is shown in the floating toolbar (when toolbar enabled). */
  FLOATING_MENU_TOOLBAR_ADD: 'floatingMenuToolbarAdd',
  /** Whether the Search button is shown in the floating toolbar (when toolbar enabled). */
  FLOATING_MENU_TOOLBAR_SEARCH: 'floatingMenuToolbarSearch',
  /** Whether the Settings button is shown in the floating toolbar (when toolbar enabled). */
  FLOATING_MENU_TOOLBAR_SETTINGS: 'floatingMenuToolbarSettings',
  /** Whether to use custom FAB icons (when false, extension defaults are used). */
  FLOATING_MENU_FAB_ICON_ENABLED: 'floatingMenuFabIconEnabled',
  /** Custom FAB icon (light theme) as data URL (empty = default). */
  FLOATING_MENU_FAB_ICON: 'floatingMenuFabIcon',
  /** Custom FAB icon (dark theme) as data URL (empty = default). */
  FLOATING_MENU_FAB_ICON_DARK: 'floatingMenuFabIconDark',
  /** Whether to use the matched provider's icon. */
  FLOATING_MENU_USE_PROVIDER_ICON: 'floatingMenuUseProviderIcon',
  /** Bumped whenever floating menu display settings are saved so content scripts always get storage.onChanged (batch sets can omit unchanged keys). */
  FLOATING_MENU_DISPLAY_SYNC: 'floatingMenuDisplaySync',
  /** Icon set: 'default' | 'preset2' | 'preset3' | 'custom' (legacy 'preset1' treated as default). When not 'custom', preset provides light/dark icons. */
  FLOATING_MENU_ICON_PRESET: 'floatingMenuIconPreset',
  /** Master switch: when true, custom icon pickers are shown and icons can be used by context menu / FAB. */
  CUSTOM_ICONS_ENABLED: 'customIconsEnabled',
  /** Use centralized custom icon for context menu items. */
  CONTEXT_MENU_USE_CUSTOM_ICON: 'contextMenuUseCustomIcon',
  /** Prompt IDs marked as favourites (array of strings). */
  PROMPT_FAVOURITES: 'promptFavourites',
  /** Skill IDs marked as favourites (array of strings). */
  SKILL_FAVOURITES: 'skillFavourites',
  /** Theme preset: 'default' | 'ocean' | 'forest' | 'sage' | 'custom'. */
  THEME_PRESET: 'themePreset',
  /** Custom theme variables for light mode (object of --var-name -> value). */
  CUSTOM_THEME_LIGHT: 'customThemeLight',
  /** Custom theme variables for dark mode (object of --var-name -> value). */
  CUSTOM_THEME_DARK: 'customThemeDark',
  /** Whether to show a custom header in popup, floating menu, options. */
  CUSTOM_HEADER_ENABLED: 'customHeaderEnabled',
  /** Text used as prefix or full title depending on CUSTOM_HEADER_STYLE. */
  CUSTOM_HEADER_PREFIX: 'customHeaderPrefix',
  /** 'prefix' = prefix + "AI Codex"; 'full' = use text as full title. */
  CUSTOM_HEADER_STYLE: 'customHeaderStyle',
  /** Prompt ID assigned to keyboard shortcut slot 1 (Ctrl+Shift+1). */
  SHORTCUT_SLOT_1: 'shortcutSlot1',
  SHORTCUT_SLOT_2: 'shortcutSlot2',
  SHORTCUT_SLOT_3: 'shortcutSlot3',
  SHORTCUT_SLOT_4: 'shortcutSlot4',
  /** Chat input providers (for "Use here" and floating menu). Array of { id, name, patterns, element_selector, iconUrl?, iconUrlDark? }. */
  CHAT_PROVIDERS: 'chatProviders',
  /** Trusted skill providers (for detecting SKILL.md or equivalent skill URLs). */
  SKILL_PROVIDERS: 'skillProviders',
  /** Provider ids enabled for floating menu (patterns from these are used as FLOATING_MENU_URLS). */
  FLOATING_MENU_PROVIDER_IDS: 'floatingMenuProviderIds',
  /** Popup default view: 'all' | 'favourites'. */
  POPUP_DEFAULT_VIEW: 'popupDefaultView',
  /** Floating menu default view: 'all' | 'favourites'. */
  FLOATING_MENU_DEFAULT_VIEW: 'floatingMenuDefaultView',
  /** Options page navigation visibility preferences. */
  OPTIONS_VISIBLE_TABS: 'optionsVisibleTabs',
  /** Default form surface for add actions: 'sidepanel' | 'modal' | 'extended'. */
  DEFAULT_ADD_BEHAVIOR: 'defaultAddBehavior',
  /** Default form surface for edit actions: 'sidepanel' | 'modal' | 'extended'. */
  DEFAULT_EDIT_BEHAVIOR: 'defaultEditBehavior',
  /** Default form surface for view actions: 'sidepanel' | 'modal' | 'extended'. */
  DEFAULT_VIEW_BEHAVIOR: 'defaultViewBehavior',
  /** Session: handoff to options page for inline (modal) add/edit/view. */
  OPTIONS_INLINE_FORM_INTENT: 'optionsInlineFormIntent',
  /** Session: side panel / expanded form state (prompt-form.html). */
  PROMPT_FORM_STATE: 'promptFormState',
  /** Whether the Skills section is shown when adding or editing a prompt. */
  SKILLS_ENABLED: 'skillsEnabled',
};

/** Preset colours for tags (value is hex). */
export const TAG_COLOR_PRESETS = [
  { name: 'Blue', value: '#1976d2' },
  { name: 'Green', value: '#2e7d32' },
  { name: 'Teal', value: '#00897b' },
  { name: 'Orange', value: '#ef6c00' },
  { name: 'Red', value: '#c62828' },
  { name: 'Purple', value: '#7b1fa2' },
  { name: 'Indigo', value: '#3949ab' },
  { name: 'Slate', value: '#546e7a' },
  { name: 'Amber', value: '#ff8f00' },
  { name: 'Pink', value: '#ad1457' },
];
export const DEFAULT_TAG_COLOR = '#6b7280';

/** Maximum number of previous versions kept per prompt (version history). */
export const MAX_PROMPT_VERSIONS = 30;
/** Maximum number of previous versions kept per skill (version history). */
export const MAX_SKILL_VERSIONS = 30;

/** Stored extension mode: 'default' | 'dev'. Legacy setting; options UI no longer exposes it. Restored from old backups only. */
export const MODE_OPTIONS = ['default', 'dev'];
export const DEFAULT_MODE = 'default';

/** Default for fresh install when no SharePoint keys exist: Save to library is off until the user enables it. */
export const DEFAULT_SHAREPOINT_ENABLED = false;

/** Feature id: show Save-to-library on Microsoft List pages. */
export const SHAREPOINT_MENU_FEATURE_LIST_SAVE = 'listSave';

/** Selectable items under Display → SharePoint menu display. */
export const SHAREPOINT_MENU_FEATURE_OPTIONS = [
  { id: SHAREPOINT_MENU_FEATURE_LIST_SAVE, label: 'Save to library on Microsoft List pages' },
];

/** @type {string[]} */
export const SHAREPOINT_MENU_FEATURE_IDS = SHAREPOINT_MENU_FEATURE_OPTIONS.map((o) => o.id);

/** Default: floating menu is disabled on install (user enables when ready). */
export const DEFAULT_FLOATING_MENU_ENABLED = false;

/** Default: context menus (prompt + skill actions) are disabled on install (user enables when ready). */
export const DEFAULT_CONTEXT_MENU_ENABLED = false;
/** Default: "Use prompt" context submenu is enabled. */
export const DEFAULT_CONTEXT_MENU_USE_PROMPT_ENABLED = true;
/** Default: "Copy prompt" submenu is enabled. */
export const DEFAULT_CONTEXT_MENU_COPY_PROMPT_ENABLED = true;
/** Default: "Add new prompt" context menu item is enabled. */
export const DEFAULT_CONTEXT_MENU_ADD_PROMPT_ENABLED = true;
/** Default: "Use skill" context submenu is enabled. */
export const DEFAULT_CONTEXT_MENU_USE_SKILL_ENABLED = true;
/** Default: "Copy skill" submenu is enabled. */
export const DEFAULT_CONTEXT_MENU_COPY_SKILL_ENABLED = true;
/** Default: "Add new skill" context menu item is enabled. */
export const DEFAULT_CONTEXT_MENU_ADD_SKILL_ENABLED = true;
/** Default: context-menu helper only on assigned provider origins unless user opts in. */
export const DEFAULT_CONTEXT_MENU_BROAD_SITE_ACCESS = false;

/** Default: when inserting prompts with {{var}} placeholders, show popup form to collect values. */
export const DEFAULT_VARIABLE_USAGE_MODE = 'modal';

/** Variable usage modes for prompt insertion. */
export const VARIABLE_USAGE_MODES = ['modal', 'autoFocus'];

/** Default: variable name as placeholder text. */
export const DEFAULT_VARIABLE_PLACEHOLDER_MODE = 'varName';

/** Variable placeholder handling modes. */
export const VARIABLE_PLACEHOLDER_MODES = ['varName', 'custom'];

/** Default placeholder text when mode === 'custom'. */
export const DEFAULT_VARIABLE_PLACEHOLDER_CUSTOM_TEXT = '';

/** Theme preference (variant): 'light' | 'dark' | 'system' (follow OS). */
export const THEME_OPTIONS = ['light', 'dark', 'system'];
export const DEFAULT_THEME = 'system';

/** Theme preset: 'default' (current colours), 'ocean', 'forest', 'sage', or 'custom'. */
export const THEME_PRESET_OPTIONS = ['default', 'ocean', 'forest', 'sage', 'custom'];
export const DEFAULT_THEME_PRESET = 'default';

/** Options tabs that can be shown/hidden in the options nav strip. */
export const DEFAULT_OPTIONS_VISIBLE_TABS = {
  sharepoint: true,
  skills: true,
  tags: true,
  providers: true,
  providerPrompts: true,
  providerSkills: true,
  shortcuts: true,
  backup: true,
  faq: true,
  about: true,
};

/** Default form behavior surface for add/edit/view flows. */
export const FORM_BEHAVIOR_OPTIONS = ['sidepanel', 'modal', 'extended'];
export const DEFAULT_ADD_BEHAVIOR = 'sidepanel';
export const DEFAULT_EDIT_BEHAVIOR = 'sidepanel';
export const DEFAULT_VIEW_BEHAVIOR = 'sidepanel';

/** CSS variable names used for theme (and custom theme editor). */
export const THEME_CSS_VARS = [
  '--bg', '--surface', '--border', '--text', '--text-muted',
  '--primary', '--primary-hover', '--danger', '--radius', '--shadow',
  '--btn-primary-text', '--status-success',
];

/** Default theme variable values (options page :root and [data-theme="dark"]). Used for custom theme fallbacks and preset "default". */
export const DEFAULT_THEME_VARS = {
  light: {
    '--bg': '#fafafa', '--surface': '#fff', '--border': '#e0e0e0',
    '--text': '#1a1a1a', '--text-muted': '#666', '--primary': '#1976d2', '--primary-hover': '#1565c0',
    '--danger': '#c62828', '--radius': '8px', '--shadow': '0 1px 3px rgba(0,0,0,0.08)',
    '--btn-primary-text': '#fff', '--status-success': '#2e7d32',
  },
  dark: {
    '--bg': '#1e1e1e', '--surface': '#2d2d2d', '--border': '#404040',
    '--text': '#e8e8e8', '--text-muted': '#a0a0a0', '--primary': '#42a5f5', '--primary-hover': '#64b5f6',
    '--danger': '#ef5350', '--radius': '8px', '--shadow': '0 1px 4px rgba(0,0,0,0.4)',
    '--btn-primary-text': '#fff', '--status-success': '#66bb6a',
  },
};

/** Preset theme variable sets (light/dark) for ocean, forest, sage. "default" uses DEFAULT_THEME_VARS. */
export const PRESET_THEME_VARS = {
  ocean: {
    light: {
      '--bg': '#f0f7ff', '--surface': '#fff', '--border': '#b3d4fe',
      '--text': '#0c2d4a', '--text-muted': '#4a6fa3', '--primary': '#0284c7', '--primary-hover': '#0369a1',
      '--danger': '#b91c1c', '--radius': '8px', '--shadow': '0 1px 3px rgba(2,132,199,0.12)',
      '--btn-primary-text': '#fff', '--status-success': '#0d9488',
    },
    dark: {
      '--bg': '#0c1929', '--surface': '#132f4c', '--border': '#1e4976',
      '--text': '#e0f2fe', '--text-muted': '#7dd3fc', '--primary': '#38bdf8', '--primary-hover': '#7dd3fc',
      '--danger': '#f87171', '--radius': '8px', '--shadow': '0 1px 4px rgba(0,0,0,0.5)',
      '--btn-primary-text': '#0c1929', '--status-success': '#5eead4',
    },
  },
  forest: {
    light: {
      '--bg': '#f0fdf4', '--surface': '#fff', '--border': '#bbf7d0',
      '--text': '#052e16', '--text-muted': '#166534', '--primary': '#15803d', '--primary-hover': '#166534',
      '--danger': '#b91c1c', '--radius': '8px', '--shadow': '0 1px 3px rgba(21,128,61,0.1)',
      '--btn-primary-text': '#fff', '--status-success': '#15803d',
    },
    dark: {
      '--bg': '#0f172a', '--surface': '#14532d', '--border': '#166534',
      '--text': '#dcfce7', '--text-muted': '#86efac', '--primary': '#4ade80', '--primary-hover': '#86efac',
      '--danger': '#f87171', '--radius': '8px', '--shadow': '0 1px 4px rgba(0,0,0,0.4)',
      '--btn-primary-text': '#052e16', '--status-success': '#4ade80',
    },
  },
  sage: {
    light: {
      '--bg': '#f8faf8', '--surface': '#fff', '--border': '#c5d9c5',
      '--text': '#1a2e1a', '--text-muted': '#4a6b4a', '--primary': '#2d5a2d', '--primary-hover': '#234723',
      '--danger': '#b91c1c', '--radius': '8px', '--shadow': '0 1px 3px rgba(45,90,45,0.08)',
      '--btn-primary-text': '#fff', '--status-success': '#2d5a2d',
    },
    dark: {
      '--bg': '#1a1f1a', '--surface': '#252d25', '--border': '#3d4d3d',
      '--text': '#e2ebe2', '--text-muted': '#9cb59c', '--primary': '#7cb87c', '--primary-hover': '#9cb59c',
      '--danger': '#f87171', '--radius': '8px', '--shadow': '0 1px 4px rgba(0,0,0,0.35)',
      '--btn-primary-text': '#1a2e1a', '--status-success': '#7cb87c',
    },
  },
};

/** Default number of cards shown in popup before "View all" link. */
export const POPUP_PAGE_SIZE_OPTIONS = [4, 8, 10];
export const DEFAULT_POPUP_PAGE_SIZE = 8;

/** Popup view mode: 'list' (compact), 'card' (single column), 'card-grid' (2 columns). */
export const POPUP_VIEW_MODES = ['list', 'card', 'card-grid'];
export const DEFAULT_POPUP_VIEW_MODE = 'card';
/** Default: popup does not use custom icon. */
export const DEFAULT_POPUP_USE_CUSTOM_ICON = false;
/** Default: popup opens with 'all' prompts. */
export const DEFAULT_POPUP_DEFAULT_VIEW = 'all';

/** Default floating menu display: same options as popup. */
export const DEFAULT_FLOATING_MENU_PAGE_SIZE = 8;
export const DEFAULT_FLOATING_MENU_VIEW_MODE = 'card';
/** Default: show the small toolbar (add, search, settings) beneath the FAB. */
export const DEFAULT_FLOATING_MENU_TOOLBAR_ENABLED = true;
/** Default: show Add, Search, Settings in the floating toolbar when toolbar is on. */
export const DEFAULT_FLOATING_MENU_TOOLBAR_ADD = true;
export const DEFAULT_FLOATING_MENU_TOOLBAR_SEARCH = true;
export const DEFAULT_FLOATING_MENU_TOOLBAR_SETTINGS = true;
/** Default: use custom FAB icons when set; when false, extension defaults are always used. */
export const DEFAULT_FLOATING_MENU_FAB_ICON_ENABLED = true;
/** Default: do not override default icon with provider icon automatically. */
export const DEFAULT_FLOATING_MENU_USE_PROVIDER_ICON = false;
/** Default: custom icons section off (user must enable to use presets or upload). */
export const DEFAULT_CUSTOM_ICONS_ENABLED = false;
/** Default: context menu does not use custom icon. */
export const DEFAULT_CONTEXT_MENU_USE_CUSTOM_ICON = false;
/** Default: floating menu opens with 'all' prompts. */
export const DEFAULT_FLOATING_MENU_DEFAULT_VIEW = 'all';

/** Default icon set: use extension default icons. */
export const DEFAULT_FLOATING_MENU_ICON_PRESET = 'default';

/**
 * Icon set options for Custom icons dropdown. Each preset uses standard 32×32 SVG application icons.
 * Default = built-in PNG only. Custom = user upload. Preset 1 = document/library, Preset 2 = chat bubble, Preset 3 = lightning.
 */
export const ICON_PRESET_OPTIONS = [
  { id: 'default', name: 'Default' },
  { id: 'preset2', name: 'Preset 1: Message Icon', light: 'icons/preset2-light.svg', dark: 'icons/preset2-dark.svg' },
  { id: 'preset3', name: 'Preset 2: AI Message', light: 'icons/preset3-light.svg', dark: 'icons/preset3-dark.svg' },
  { id: 'custom', name: 'Custom' },
];

/** Default: skills section is shown in the add/edit prompt form. */
export const DEFAULT_SKILLS_ENABLED = true;

/** Default: custom header is off. */
export const DEFAULT_CUSTOM_HEADER_ENABLED = false;
/** Default custom header text (empty). */
export const DEFAULT_CUSTOM_HEADER_PREFIX = '';
/** Default: show prefix before "AI Codex". */
export const DEFAULT_CUSTOM_HEADER_STYLE = 'prefix';

/** Default list column → our field mapping (data-automationid values). */
export const DEFAULT_COLUMN_MAP = {
  title: 'field-LinkTitle',
  description: 'field-Description',
  content: 'field-Prompt',
  /** Optional SharePoint column internal names (as field-*) to read as tags; multiple columns merge. */
  tagFields: [],
};

/**
 * URL patterns to detect page type for selector choice.
 * Content script uses these to decide PowerApp vs List injector.
 */
export const PAGE_TYPES = {
  /** SharePoint list view (e.g. AllItems.aspx) */
  LIST: 'list',
  /** PowerApp or other app page */
  POWERAPP: 'powerapp',
  /** Unknown / no injection */
  UNKNOWN: 'unknown',
};

/**
 * Detect page type from current URL.
 * @param {string} url - window.location.href
 * @returns {string} PAGE_TYPES.LIST | PAGE_TYPES.POWERAPP | PAGE_TYPES.UNKNOWN
 */
export function getPageType(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || !isAllowedSharePointHost(u.hostname)) return PAGE_TYPES.UNKNOWN;
    const pl = u.pathname.toLowerCase();
    // Microsoft Lists: classic segment …/Lists/<name>/(AllItems|AllItems.aspx)
    if (/\/Lists\/[^/]+\/(AllItems|AllItems\.aspx)/i.test(u.pathname)) {
      return PAGE_TYPES.LIST;
    }
    // Nested or alternate paths still ending in AllItems.aspx under /lists/
    if (pl.includes('/lists/') && pl.includes('allitems.aspx')) {
      return PAGE_TYPES.LIST;
    }
    // PowerApp or other app on same domain
    return PAGE_TYPES.POWERAPP;
  } catch {
    return PAGE_TYPES.UNKNOWN;
  }
}

/**
 * Check if the current URL matches a user-configured list URL prefix.
 * @param {string} url
 * @param {string[]} listUrlPatterns - union of assigned configs’ URL prefixes (from storage)
 * @returns {boolean}
 */
export function isSupportedListUrl(url, listUrlPatterns = []) {
  const all = Array.isArray(listUrlPatterns) ? listUrlPatterns : [];
  const normalized = normalizeListPageUrl(url);
  return all.some((base) => normalized === base || normalized.startsWith(base));
}

/**
 * Strip hash and query for stable list URL prefix matching.
 * @param {string} url
 * @returns {string}
 */
export function normalizeListPageUrl(url) {
  try {
    return String(url).replace(/#.*$/, '').split('?')[0];
  } catch {
    return '';
  }
}

/**
 * Flatten unique URL patterns from SharePoint list configs (used with isSupportedListUrl).
 * @param {Array<{ patterns?: string[] }>} configs
 * @returns {string[]}
 */
export function collectAllListUrlPatterns(configs) {
  if (!Array.isArray(configs)) return [];
  const out = [];
  const seen = new Set();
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

/**
 * @param {Array<{ id?: string }>} configs
 * @param {string[]} activeIds - only these config ids are used for patterns/column map (empty = none).
 * @returns {Array<{ id?: string }>}
 */
export function filterSharePointConfigsByActiveListIds(configs, activeIds) {
  if (!Array.isArray(configs)) return [];
  const ids = Array.isArray(activeIds) ? activeIds : [];
  if (ids.length === 0) return [];
  const set = new Set(ids);
  return configs.filter((c) => c && typeof c.id === 'string' && set.has(c.id));
}

/**
 * Pick column map for the current list URL: longest matching pattern wins (per config).
 * If nothing matches, returns {@link DEFAULT_COLUMN_MAP} (injection should be gated by isSupportedListUrl).
 * @param {string} url
 * @param {Array<{ id?: string, name?: string, patterns: string[], columnMap: { title: string, content: string, description?: string, tagFields?: string[] } }>} configs
 * @returns {{ title: string, description: string, content: string, tagFields: string[] }}
 */
export function resolveColumnMapForListUrl(url, configs) {
  const normalized = normalizeListPageUrl(url);
  /** @type {{ title: string, description: string, content: string, tagFields: string[] } | null} */
  let best = null;
  let bestLen = -1;
  if (Array.isArray(configs)) {
    for (const c of configs) {
      if (!c || !c.columnMap || typeof c.columnMap !== 'object') continue;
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
    const tagFields = Array.isArray(m.tagFields)
      ? Array.from(new Set(m.tagFields.map((x) => String(x).trim()).filter(Boolean)))
      : [];
    return {
      title: typeof m.title === 'string' && m.title.trim() ? m.title.trim() : DEFAULT_COLUMN_MAP.title,
      description:
        typeof m.description === 'string' ? m.description : DEFAULT_COLUMN_MAP.description ?? '',
      content: typeof m.content === 'string' && m.content.trim() ? m.content.trim() : DEFAULT_COLUMN_MAP.content,
      tagFields,
    };
  };
  if (best) return merge(best);
  return merge(DEFAULT_COLUMN_MAP);
}
