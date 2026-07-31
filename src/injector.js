/**
 * Injects Favorite buttons into prompt cards/rows and syncs state with storage.
 * Used by the content script; runs in the page context's DOM.
 */

import {
  getPageType,
  isSupportedListUrl,
  DEFAULT_COLUMN_MAP,
  STORAGE_KEYS,
  collectAllListUrlPatterns,
  resolveColumnMapForListUrl,
} from './config/constants.js';
import { getSelectorsForPageType } from './config/selectors.config.js';
import {
  getPrompts,
  addPrompt,
  removePrompt,
  createPrompt,
  createStableId,
  getSharePointListConfigsForInjection,
} from './storage.js';
import { trackEvent } from './analytics.js';
import { ANALYTICS_EVENTS } from './analytics-events.js';

const DATA_INJECTED = 'plc-injected';
const DATA_PROMPT_ID = 'plc-prompt-id';

/** @type {string} */
let pageType = 'unknown';
/** @type {Array<{ id: string, name: string, patterns: string[], columnMap: object }>} */
let listConfigs = [];
/** @type {{ title: string, description: string, content: string, tagFields?: string[] }} */
let columnMap = { ...DEFAULT_COLUMN_MAP };
/** @type {Set<string>} */
let favoritedIds = new Set();

/**
 * Resolve selectors: first matching selector in a comma-separated list.
 * @param {Element} root
 * @param {string} selectorList
 * @returns {Element|null}
 */
function queryOne(root, selectorList) {
  const selectors = selectorList.split(',').map((s) => s.trim());
  for (const sel of selectors) {
    const el = root.querySelector(sel);
    if (el) return el;
  }
  return null;
}

/**
 * Get text content from element or its descendants.
 * @param {Element} root
 * @param {string} selectorList
 * @returns {string}
 */
function getText(root, selectorList) {
  const el = queryOne(root, selectorList);
  return el ? (el.textContent || '').trim() : '';
}

/**
 * Get text from a list cell by field internal id (settings column map → field-* automation ids).
 * Supports both data-automationid and data-automation-id (modern SharePoint).
 */
function getCellText(card, fieldId, preferValue = false) {
  const cell = card.querySelector(
    `[data-automationid="${fieldId}"], [data-automation-id="${fieldId}"]`
  );
  if (!cell) return '';
  if (preferValue && fieldId.includes('LinkTitle')) {
    const span = cell.querySelector('[class*="heroText"]') || cell.querySelector('span[title]');
    return span ? (span.textContent || span.getAttribute('title') || '').trim() : (cell.textContent || '').trim();
  }
  let text = (cell.textContent || '').trim();
  if (!text) text = (cell.innerText || '').trim();
  if (!text) {
    const input = cell.querySelector('input[type="text"], textarea');
    if (input && 'value' in input) text = String(input.value || '').trim();
  }
  return text;
}

/**
 * Split SharePoint choice / multi-choice / taxonomy cell text into tag strings.
 *
 * Supports:
 * - Plain text or single-line values (trimmed as one tag).
 * - Delimited text: comma, semicolon, pipe, newline (e.g. "A, B" or "A; B").
 * - Classic SharePoint multi-choice storage: ";#Label1;#Label2;#" or "1;#L1;#3;#L2" (numeric id segments dropped).
 *
 * Note: If the list UI renders each choice as separate DOM nodes with no separators, `textContent` can glue
 * labels together (e.g. "FooBar"); in that case the grid must expose separated text or `;#` in the cell.
 * @param {string} raw
 * @returns {string[]}
 */
function parseTagsFromSharePointCell(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.includes(';#')) {
    const parts = trimmed
      .split(';#')
      .map((t) => t.trim())
      .filter((t) => t.length > 0)
      .filter((t) => !/^\d+$/.test(t));
    if (parts.length > 0) return parts;
  }

  return trimmed
    .split(/[,;\n|]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Collect tags from one or more list columns (internal names from settings).
 * @param {Element} card
 * @param {string[]} tagFieldIds
 * @returns {string[]}
 */
function extractListTags(card, tagFieldIds) {
  if (!Array.isArray(tagFieldIds) || tagFieldIds.length === 0) return [];
  const seen = new Set();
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

/**
 * Extract title, description, content, tags, and stable id from a card/row element.
 * For list pages uses columnMap so field aliases from settings are respected.
 * @param {Element} card
 * @param {{ CARD?: string, TITLE: string, CONTENT: string, DESCRIPTION?: string, ID: string }} selectors
 * @returns {{ title: string, description: string, content: string, id: string, tags: string[] }}
 */
function extractFromCard(card, selectors) {
  let title, description, content;
  /** @type {string[]} */
  let tags = [];
  if (pageType === 'list') {
    title = getCellText(card, columnMap.title, true);
    description = getCellText(card, columnMap.description, false);
    content = getCellText(card, columnMap.content, false);
    tags = extractListTags(card, columnMap.tagFields || []);
  } else {
    title = getText(card, selectors.TITLE);
    description = '';
    content = getText(card, selectors.CONTENT);
  }
  let id = '';
  const idEl = selectors.ID ? queryOne(card, selectors.ID) : null;
  if (idEl) {
    id = (
      idEl.getAttribute('data-id') ||
      idEl.getAttribute('data-item-id') ||
      idEl.getAttribute('data-automationid') ||
      idEl.getAttribute('data-automation-id') ||
      ''
    ).trim();
  }
  if (!id && pageType === 'list') {
    id = (
      card.getAttribute('data-automationid') ||
      card.getAttribute('data-automation-id') ||
      card.getAttribute('data-grid-row') ||
      ''
    ).trim();
  }
  const stableId = id || createStableId(title, content);
  return { title, description: description || '', content, id: stableId, tags };
}

/**
 * Create the Favorite button element.
 * @param {boolean} isFavorited
 * @param {string} promptId
 * @returns {HTMLButtonElement}
 */
function createButton(isFavorited, promptId) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'plc-fav-btn';
  btn.setAttribute(DATA_PROMPT_ID, promptId);
  btn.setAttribute('aria-label', isFavorited ? 'Saved to library' : 'Save to library');
  btn.textContent = isFavorited ? '★ Saved' : '☆ Save';
  btn.dataset.favorited = isFavorited ? '1' : '0';
  return btn;
}

/**
 * Wrap the Save control so a toast can stack under the button (all inject targets).
 * @param {HTMLButtonElement} btn
 * @returns {HTMLDivElement}
 */
function createFavHost(btn) {
  const host = document.createElement('div');
  host.className = 'plc-fav-host';
  host.appendChild(btn);
  return host;
}

/**
 * Brief pulse on the button plus a small toast under it after a successful save.
 * @param {HTMLButtonElement} btn
 */
function showSaveAddedFeedback(btn) {
  btn.classList.remove('plc-fav-confirm-pulse');
  // retrigger animation if user saves again quickly
  void btn.offsetWidth;
  btn.classList.add('plc-fav-confirm-pulse');
  const endPulse = () => btn.classList.remove('plc-fav-confirm-pulse');
  btn.addEventListener('animationend', endPulse, { once: true });
  setTimeout(endPulse, 650);

  const host = btn.parentElement;
  if (!host || !host.classList.contains('plc-fav-host')) return;

  host.querySelectorAll('.plc-fav-toast').forEach((el) => el.remove());

  const toast = document.createElement('span');
  toast.className = 'plc-fav-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = 'Added to library';
  btn.insertAdjacentElement('afterend', toast);
  requestAnimationFrame(() => {
    toast.classList.add('plc-fav-toast--visible');
  });
  const dismiss = () => {
    toast.classList.remove('plc-fav-toast--visible');
    toast.classList.add('plc-fav-toast--out');
    setTimeout(() => toast.remove(), 320);
  };
  setTimeout(dismiss, 2200);
}

/**
 * Inject styles for the button once. Prominent so it’s easy to see in the list.
 */
function ensureStyles() {
  if (document.getElementById('plc-injector-styles')) return;
  const style = document.createElement('style');
  style.id = 'plc-injector-styles';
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

/**
 * Process a single card: inject button if not already injected, update state.
 * @param {Element} card
 */
function processCard(card) {
  if (card.getAttribute(DATA_INJECTED) === '1') return;

  const selectors = getSelectorsForPageType(pageType);
  const { title, content, id } = extractFromCard(card, selectors);
  if (!title && !content) return;

  const isFavorited = favoritedIds.has(id);
  const btn = createButton(isFavorited, id);

  btn.addEventListener('click', async () => {
    const sel = getSelectorsForPageType(pageType);
    if (btn.dataset.favorited === '1') {
      const storedId = btn.getAttribute(DATA_PROMPT_ID);
      if (storedId) {
        await removePrompt(storedId);
        favoritedIds.delete(storedId);
      }
      btn.dataset.favorited = '0';
      btn.textContent = '☆ Save';
      btn.setAttribute('aria-label', 'Save to library');
    } else {
      const fresh = extractFromCard(card, sel);
      if (!fresh.title && !fresh.content) return;
      const prompt = createPrompt({
        title: fresh.title,
        description: fresh.description,
        content: fresh.content,
        tags: fresh.tags,
        source: 'powerapp',
        id: fresh.id,
      });
      const addResult = await addPrompt(prompt);
      if (addResult.added) {
        trackEvent(ANALYTICS_EVENTS.PROMPT_ADDED, {
          type: 'list-save',
          source: 'float-ui',
          surface: 'inline',
        });
      }
      favoritedIds.add(fresh.id);
      btn.setAttribute(DATA_PROMPT_ID, fresh.id);
      btn.dataset.favorited = '1';
      btn.textContent = '★ Saved';
      btn.setAttribute('aria-label', 'Saved to library');
      showSaveAddedFeedback(btn);
    }
  });

  ensureStyles();
  card.setAttribute(DATA_INJECTED, '1');

  const injectAnchor =
    pageType === 'list' && selectors.INJECT_ANCHOR
      ? card.querySelector(selectors.INJECT_ANCHOR)
      : null;

  if (injectAnchor) {
    const isHeroCommands =
      injectAnchor.getAttribute('data-automationid') === 'heroCommands' ||
      injectAnchor.getAttribute('data-automation-id') === 'heroCommands';
    if (isHeroCommands) {
      injectAnchor.appendChild(createFavHost(btn));
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'plc-fav-wrap plc-fav-host';
      wrap.appendChild(btn);
      injectAnchor.appendChild(wrap);
    }
  } else {
    const fallback = card.querySelector('[data-automation-id], .ms-List-cell, .ms-DetailsRow') || card;
    (fallback || card).appendChild(createFavHost(btn));
  }
}

/**
 * Find all cards/rows and process them. Skips header row (list only).
 */
function scanAndInject() {
  const selectors = getSelectorsForPageType(pageType);
  const containerSelector = pageType === 'list' ? selectors.ROW : selectors.CARD;
  const list = document.querySelectorAll(containerSelector);
  list.forEach((node) => {
    if (pageType === 'list') {
      if (node.getAttribute('class')?.includes('headerRow')) return;
      // Do not skip row-1: on many grids it is the first data row; skipping hid all buttons for single-row lists.
    }
    processCard(node);
  });
}

/**
 * Initialize: determine page type, load favorited ids, run observer.
 * @param {Array<{ id: string, name: string, patterns: string[], columnMap: object }> | null} prefetchedListConfigs
 */
export async function initInjector(prefetchedListConfigs = null) {
  const url = window.location.href;
  pageType = getPageType(url);
  listConfigs =
    prefetchedListConfigs && Array.isArray(prefetchedListConfigs)
      ? prefetchedListConfigs
      : await getSharePointListConfigsForInjection();
  const extraPatterns = collectAllListUrlPatterns(listConfigs);

  if (pageType === 'unknown') return;
  if (pageType === 'list' && !isSupportedListUrl(url, extraPatterns)) return;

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
    if (area !== 'local') return;
    if (
      changes[STORAGE_KEYS.SHAREPOINT_LIST_CONFIGS] ||
      changes[STORAGE_KEYS.LIST_URLS] ||
      changes[STORAGE_KEYS.COLUMN_MAP] ||
      changes[STORAGE_KEYS.SHAREPOINT_ACTIVE_LIST_IDS]
    ) {
      getSharePointListConfigsForInjection().then((cfgs) => {
        listConfigs = cfgs;
        if (pageType === 'list') {
          columnMap = resolveColumnMapForListUrl(window.location.href, cfgs);
        }
      });
    }
    if (!changes.prompts) return;
    const next = changes.prompts.newValue;
    favoritedIds = new Set(Array.isArray(next) ? next.map((p) => p.id) : []);
    document.querySelectorAll('.plc-fav-btn').forEach((btn) => {
      const id = btn.getAttribute(DATA_PROMPT_ID);
      const fav = favoritedIds.has(id);
      btn.dataset.favorited = fav ? '1' : '0';
      btn.textContent = fav ? '★ Saved' : '☆ Save';
      btn.setAttribute('aria-label', fav ? 'Saved to library' : 'Save to library');
    });
  });
}
