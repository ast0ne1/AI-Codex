/**
 * Register/unregister dynamic content scripts for chat-provider URLs (floating menu + context-menu helpers).
 * SharePoint keeps the static `content.bundle.js` entry in the manifest; other hosts use optional permissions + scripting.registerContentScripts.
 */

import { STORAGE_KEYS } from './config/constants.js';
import { DEFAULT_CHAT_PROVIDERS } from './config/default-providers.js';

const DYNAMIC_SCRIPT_ID = 'plc-dynamic-provider-ui';

/** Serialize syncs so concurrent callers cannot register the same id twice (Duplicate script ID). */
let syncQueue = Promise.resolve();

/** Same strings as manifest `optional_host_permissions` — used for optional origin grants and broad context-menu injection. */
export const BROAD_OPTIONAL_HTTP_MATCH_PATTERNS = Object.freeze(['https://*/*', 'http://*/*']);

/**
 * Collect URL match patterns for enabled chat providers (patterns + iframe patterns when applicable).
 * @param {Array<{ id?: string, patterns?: string[], iframe_embed_support?: boolean, iframe_url_patterns?: string[] }>} providers
 * @param {string[]} enabledIds
 * @returns {string[]}
 */
export function collectMatchPatternsFromProviders(providers, enabledIds) {
  if (!Array.isArray(providers) || !Array.isArray(enabledIds)) return [];
  const idSet = new Set(enabledIds.filter((id) => typeof id === 'string' && id.length > 0));
  const out = new Set();
  for (const p of providers) {
    if (!p || typeof p.id !== 'string' || !idSet.has(p.id)) continue;
    if (Array.isArray(p.patterns)) {
      p.patterns.forEach((pat) => {
        if (typeof pat === 'string' && pat.trim()) out.add(pat.trim());
      });
    }
    if (p.iframe_embed_support && Array.isArray(p.iframe_url_patterns)) {
      p.iframe_url_patterns.forEach((pat) => {
        if (typeof pat === 'string' && pat.trim()) out.add(pat.trim());
      });
    }
  }
  return Array.from(out);
}

/**
 * Convert content-script match patterns to origin strings accepted by `chrome.permissions.request`.
 * Provider patterns often use `*://host/...`; the permissions API does not allow `*://` and only
 * origins compatible with manifest `optional_host_permissions` (here the broad HTTPS and HTTP
 * wildcard origin patterns) may be requested — use explicit per-host https or http origins, or those broad patterns.
 * @param {string[]} matchPatterns
 * @returns {string[]}
 */
export function matchPatternsToPermissionOriginPatterns(matchPatterns) {
  const out = new Set();
  if (!Array.isArray(matchPatterns)) return [];
  for (const raw of matchPatterns) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const p = raw.trim();
    if (p === 'https://*/*' || p === 'http://*/*') {
      out.add(p);
      continue;
    }
    const sep = '://';
    const i = p.indexOf(sep);
    if (i === -1) continue;
    const scheme = p.slice(0, i).toLowerCase();
    const rest = p.slice(i + sep.length);
    const slash = rest.indexOf('/');
    const host = slash === -1 ? rest : rest.slice(0, slash);
    if (!host) continue;
    if (scheme === '*') {
      out.add(`https://${host}/*`);
      out.add(`http://${host}/*`);
    } else if (scheme === 'https' || scheme === 'http') {
      out.add(`${scheme}://${host}/*`);
    }
  }
  return Array.from(out);
}

function storageGet(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, resolve);
  });
}

async function runSyncDynamicProviderContentScripts() {
  const result = await storageGet([
    STORAGE_KEYS.FLOATING_MENU_URLS,
    STORAGE_KEYS.CHAT_PROVIDERS,
    STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS,
    STORAGE_KEYS.CONTEXT_MENU_BROAD_SITE_ACCESS,
    STORAGE_KEYS.CONTEXT_MENU_ENABLED,
    STORAGE_KEYS.FLOATING_MENU_ENABLED,
  ]);

  await chrome.scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] }).catch(() => {});

  const contextMenuOn = result[STORAGE_KEYS.CONTEXT_MENU_ENABLED] !== false;
  const floatingOn = result[STORAGE_KEYS.FLOATING_MENU_ENABLED] !== false;
  if (!contextMenuOn && !floatingOn) {
    return;
  }

  const broad = result[STORAGE_KEYS.CONTEXT_MENU_BROAD_SITE_ACCESS] === true;
  const rawProviders = result[STORAGE_KEYS.CHAT_PROVIDERS];
  const providers =
    Array.isArray(rawProviders) && rawProviders.length > 0 ? rawProviders : [...DEFAULT_CHAT_PROVIDERS];
  const enabledIdsRaw = result[STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS];
  const enabledIds = Array.isArray(enabledIdsRaw) ? enabledIdsRaw : [];

  const matchSet = new Set();
  const storedUrls = result[STORAGE_KEYS.FLOATING_MENU_URLS];
  if (Array.isArray(storedUrls)) {
    storedUrls.forEach((u) => {
      if (typeof u === 'string' && u.trim()) matchSet.add(u.trim());
    });
  }
  if (matchSet.size === 0 && enabledIds.length > 0) {
    collectMatchPatternsFromProviders(providers, enabledIds).forEach((p) => matchSet.add(p));
  }
  if (broad) {
    BROAD_OPTIONAL_HTTP_MATCH_PATTERNS.forEach((p) => matchSet.add(p));
  }

  const matches = Array.from(matchSet);
  if (matches.length === 0) {
    return;
  }

  const registration = {
    id: DYNAMIC_SCRIPT_ID,
    matches,
    js: ['context-menu-content.js', 'floating-menu.js'],
    runAt: 'document_idle',
    allFrames: true,
  };

  try {
    await chrome.scripting.registerContentScripts([registration]);
  } catch (e) {
    const msg = e && typeof e.message === 'string' ? e.message : '';
    if (msg.includes('Duplicate script ID')) {
      await chrome.scripting.unregisterContentScripts({ ids: [DYNAMIC_SCRIPT_ID] }).catch(() => {});
      await chrome.scripting.registerContentScripts([registration]);
    } else {
      throw e;
    }
  }
}

/**
 * Reconcile `chrome.scripting` registration with stored floating-menu URLs, optional broad access, and provider config.
 * @returns {Promise<void>}
 */
export function syncDynamicProviderContentScripts() {
  if (typeof chrome === 'undefined' || !chrome.storage?.local || !chrome.scripting?.registerContentScripts) {
    return Promise.resolve();
  }

  syncQueue = syncQueue
    .then(() => runSyncDynamicProviderContentScripts())
    .catch((e) => {
      console.error('[AI Codex] syncDynamicProviderContentScripts', e);
    });
  return syncQueue;
}
