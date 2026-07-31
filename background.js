/**
 * Service worker: context menus, lifecycle, messaging, side panel, commands.
 */
import { trackEvent } from './src/analytics.js';
import { ANALYTICS_EVENTS } from './src/analytics-events.js';
import { STORAGE_KEYS } from './src/config/constants.js';
import { getPrompts, getShortcutSlots, getSkills, composePromptOutput } from './src/storage.js';
import { syncDynamicProviderContentScripts } from './src/dynamic-content-scripts.js';


const PROMPTS_KEY = 'prompts';
const CONTEXT_MENU_ENABLED_KEY = STORAGE_KEYS.CONTEXT_MENU_ENABLED;
const CONTEXT_MENU_USE_PROMPT_KEY = STORAGE_KEYS.CONTEXT_MENU_USE_PROMPT_ENABLED;
const CONTEXT_MENU_COPY_PROMPT_KEY = STORAGE_KEYS.CONTEXT_MENU_COPY_PROMPT_ENABLED;
const CONTEXT_MENU_ADD_PROMPT_KEY = STORAGE_KEYS.CONTEXT_MENU_ADD_PROMPT_ENABLED;
const CONTEXT_MENU_USE_SKILL_KEY = STORAGE_KEYS.CONTEXT_MENU_USE_SKILL_ENABLED;
const CONTEXT_MENU_COPY_SKILL_KEY = STORAGE_KEYS.CONTEXT_MENU_COPY_SKILL_ENABLED;
const CONTEXT_MENU_ADD_SKILL_KEY = STORAGE_KEYS.CONTEXT_MENU_ADD_SKILL_ENABLED;

/** Default action icon paths (toolbar / context menu use the same icon). */
const DEFAULT_ACTION_ICON = { 16: 'icons/icon16.png', 48: 'icons/icon48.png', 128: 'icons/icon128.png' };

/** Preset PNG paths (from npm run generate-icons). Tried first for reliable updates. */
const ACTION_ICON_PRESET_PATHS = {
  preset2: { 16: 'icons/preset2-light-16.png', 48: 'icons/preset2-light-48.png', 128: 'icons/preset2-light-128.png' },
  preset3: { 16: 'icons/preset3-light-16.png', 48: 'icons/preset3-light-48.png', 128: 'icons/preset3-light-128.png' },
};

/** Preset SVG paths; fallback when PNGs are missing. */
const ACTION_ICON_PRESET_SVG = {
  preset2: 'icons/preset2-light.svg',
  preset3: 'icons/preset3-light.svg',
};
const PREFILL_KEY = 'promptFormPrefill';
const FORM_STATE_KEY = STORAGE_KEYS.PROMPT_FORM_STATE;
/** Session key: `chrome.windows` id for the detached modal prompt form (Modal default behaviour). */
const INLINE_MODAL_WINDOW_KEY = 'inlineModalPromptWindowId';
const SKILL_FORM_STATE_KEY = 'skillFormState';
const USE_PROMPT_PARENT = 'use-prompt-parent';
const COPY_PROMPT_PARENT = 'copy-prompt-parent';
const ADD_PROMPT_PARENT = 'add-prompt-parent';
const USE_SKILL_PARENT = 'use-skill-parent';
const COPY_SKILL_PARENT = 'copy-skill-parent';
const ADD_SKILL_PARENT = 'add-skill-parent';

/**
 * `chrome.scripting.executeScript` target for context-menu handlers.
 * If `frameId` is missing or invalid, omit `frameIds` so Chrome injects the main frame (avoids failed inject when `frameIds: [undefined]`).
 */
function contextMenuScriptTarget(tabId, frameId) {
  const target = { tabId };
  if (typeof frameId === 'number' && Number.isFinite(frameId)) {
    target.frameIds = [frameId];
  }
  return target;
}

/** Last frame where user focused an editable (for floating "Use here" across iframes). */
const lastEditableFrameByTab = new Map();

chrome.tabs.onRemoved.addListener((tabId) => {
  lastEditableFrameByTab.delete(tabId);
});

chrome.windows.onRemoved.addListener((removedWindowId) => {
  chrome.storage.session.get([INLINE_MODAL_WINDOW_KEY], (r) => {
    if (r[INLINE_MODAL_WINDOW_KEY] === removedWindowId) {
      chrome.storage.session.remove([INLINE_MODAL_WINDOW_KEY]);
    }
  });
});

/**
 * Runs in the target tab frame. Must stay self-contained for executeScript.
 * @param {{ text: string, relStart?: number, relEnd?: number, providerSelectors?: string[] }} payload
 * @returns {boolean}
 */
function floatingUseHerePasteInPage(payload) {
  const ROOT_ID = 'plc-floating-root';
  const text = payload && typeof payload.text === 'string' ? payload.text : '';
  const relStart = typeof payload?.relStart === 'number' ? payload.relStart : null;
  const relEnd = typeof payload?.relEnd === 'number' ? payload.relEnd : null;
  const useSelection = relStart != null && relEnd != null;
  const rawSel = payload && payload.providerSelectors;
  const providerSelectors = Array.isArray(rawSel)
    ? rawSel.filter((s) => typeof s === 'string' && s.length > 0 && s.length < 5000).slice(0, 50)
    : [];

  function inOurUi(el) {
    try {
      return !!(el && el.closest && el.closest('#' + ROOT_ID));
    } catch (_) {
      return false;
    }
  }

  function isEditable(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'textarea') return true;
    if (tag === 'input') {
      const t = (el.type && el.type.toLowerCase()) || 'text';
      return ['text', 'search', 'email', 'url', 'tel', 'password', ''].includes(t);
    }
    return el.isContentEditable === true;
  }

  /** Prefer tagName: isolated-world executeScript can fail `instanceof HTMLTextAreaElement`. */
  function isTextLikeControl(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'textarea') return true;
    if (tag === 'input') {
      const t = (el.type && el.type.toLowerCase()) || 'text';
      return ['text', 'search', 'email', 'url', 'tel', 'password', ''].includes(t);
    }
    return false;
  }

  function querySelectorShadow(selector, root) {
    const docRoot = root || document;
    const hit = docRoot.querySelector(selector);
    if (hit) return hit;
    const all = docRoot.querySelectorAll('*');
    for (let i = 0; i < all.length; i++) {
      const node = all[i];
      if (node.shadowRoot) {
        const found = querySelectorShadow(selector, node.shadowRoot);
        if (found) return found;
      }
    }
    return null;
  }

  /** Same threshold as paste-helpers.js — execCommand insertText is slow for large CE bodies. */
  const LARGE_CE_CHARS = 4096;
  /** Skip extra delayed selection re-applies for huge textarea pastes (saves ~50ms+). */
  const LARGE_TEXTAREA_SELECTION_CHARS = 12000;

  function insertPlainIntoContentEditable(el, t) {
    if (!el || t == null || !el.isContentEditable) return false;
    el.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
    if (t.length <= LARGE_CE_CHARS) {
      try {
        const inserted = document.execCommand('insertText', false, t);
        if (!inserted) {
          el.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: t, bubbles: true, cancelable: true }));
        }
      } catch (_) {
        try {
          document.execCommand('insertText', false, t);
        } catch (_) {}
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: t }));
      return true;
    }
    try {
      const tn = document.createTextNode(t);
      range.insertNode(tn);
      const after = document.createRange();
      after.setStartAfter(tn);
      after.collapse(true);
      sel.removeAllRanges();
      sel.addRange(after);
      el.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: t, bubbles: true, cancelable: true }));
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: t }));
    } catch (_) {
      try {
        document.execCommand('insertText', false, t);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } catch (_) {
        return false;
      }
    }
    return true;
  }

  function findTarget() {
    const marked = document.querySelector('[data-prompt-lib-target="1"]');
    if (marked && isEditable(marked)) return marked;
    const active = document.activeElement;
    if (active && isEditable(active) && !inOurUi(active)) return active;
    let chatInput = document.querySelector('textarea[data-testid="chat-input"]');
    if (!chatInput) chatInput = querySelectorShadow('textarea[data-testid="chat-input"]');
    if (chatInput && isEditable(chatInput)) return chatInput;
    for (let i = 0; i < providerSelectors.length; i++) {
      const sel = providerSelectors[i];
      try {
        let el = document.querySelector(sel);
        if (!el) el = querySelectorShadow(sel);
        if (el && isEditable(el) && !inOurUi(el)) return el;
      } catch (_) {}
    }
    return null;
  }

  function setSelectionInContentEditable(el, startChar, endChar) {
    el.focus();
    const sel = window.getSelection();
    if (!sel) return false;
    sel.removeAllRanges();
    const range = document.createRange();
    const textWalker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let accumulated = 0;
    let node = null;
    let startNode = null;
    let startOffset = 0;
    let endNode = null;
    let endOffset = 0;
    while ((node = textWalker.nextNode())) {
      const tn = node.nodeValue || '';
      const len = tn.length;
      if (!startNode && startChar <= accumulated + len) {
        startNode = node;
        startOffset = Math.max(0, startChar - accumulated);
      }
      if (!endNode && endChar <= accumulated + len) {
        endNode = node;
        endOffset = Math.max(0, endChar - accumulated);
        break;
      }
      accumulated += len;
    }
    if (startNode) {
      range.setStart(startNode, startOffset);
      if (endNode) range.setEnd(endNode, endOffset);
      else range.setEnd(startNode, startNode.nodeValue.length);
      sel.addRange(range);
      return true;
    }
    range.selectNodeContents(el);
    range.collapse(false);
    sel.addRange(range);
    return true;
  }

  function pastePlain(el) {
    if (isTextLikeControl(el)) {
      const s = el.selectionStart ?? el.value.length;
      const e = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, s);
      const after = el.value.slice(e);
      el.focus();
      el.value = before + text + after;
      const endPos = s + text.length;
      if (typeof el.setSelectionRange === 'function') el.setSelectionRange(endPos, endPos);
      else {
        el.selectionStart = endPos;
        el.selectionEnd = endPos;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    if (el.isContentEditable) {
      return insertPlainIntoContentEditable(el, text);
    }
    return false;
  }

  function pasteWithSelection(el) {
    if (isTextLikeControl(el)) {
      const insertAt = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, insertAt);
      const after = el.value.slice(end);
      el.focus();
      el.value = before + text + after;
      const absStart = insertAt + relStart;
      const absEnd = insertAt + relEnd;
      function applyRange() {
        try {
          el.focus();
          if (typeof el.setSelectionRange === 'function') el.setSelectionRange(absStart, absEnd);
          else {
            el.selectionStart = absStart;
            el.selectionEnd = absEnd;
          }
        } catch (_) {}
      }
      applyRange();
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      applyRange();
      if (text.length <= LARGE_TEXTAREA_SELECTION_CHARS) {
        requestAnimationFrame(() => {
          applyRange();
          requestAnimationFrame(applyRange);
        });
        setTimeout(applyRange, 0);
        setTimeout(applyRange, 50);
      } else {
        requestAnimationFrame(applyRange);
      }
      return true;
    }
    if (el.isContentEditable) {
      const priorLen = (el.textContent || '').length;
      insertPlainIntoContentEditable(el, text);
      setSelectionInContentEditable(el, priorLen + relStart, priorLen + relEnd);
      return true;
    }
    return false;
  }

  const el = findTarget();
  if (!el) return false;
  if (el.hasAttribute && el.hasAttribute('data-prompt-lib-target')) el.removeAttribute('data-prompt-lib-target');
  if (useSelection) return pasteWithSelection(el);
  return pastePlain(el);
}

/**
 * @param {number} tabId
 * @param {{ text: string, relStart?: number, relEnd?: number, providerSelectors?: string[], scanAllFrames?: boolean }} payload
 * @returns {Promise<boolean>}
 */
async function runFloatingUseHerePaste(tabId, payload) {
  const scanAllFrames = payload.scanAllFrames !== false;
  if (scanAllFrames) {
    const frameId = lastEditableFrameByTab.get(tabId);
    if (frameId != null) {
      try {
        const results = await chrome.scripting.executeScript({
          target: { tabId, frameIds: [frameId] },
          func: floatingUseHerePasteInPage,
          args: [payload],
        });
        if (results && results.some((r) => r.result === true)) return true;
      } catch (_) {}
    }
  }
  try {
    const mainOnly = await chrome.scripting.executeScript({
      target: { tabId },
      func: floatingUseHerePasteInPage,
      args: [payload],
    });
    if (mainOnly && mainOnly.some((r) => r.result === true)) return true;
  } catch (_) {}
  if (!scanAllFrames) return false;
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: floatingUseHerePasteInPage,
      args: [payload],
    });
    if (results && results.some((r) => r.result === true)) return true;
  } catch (_) {}
  return false;
}

/**
 * Draw a bitmap to an OffscreenCanvas and return ImageData for the given size.
 * @param {ImageBitmap} bitmap
 * @param {number} size
 * @returns {ImageData}
 */
function bitmapToImageData(bitmap, size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size);
}

/** Sizes used by chrome.action.setIcon (toolbar 16/48, management 128). */
const ACTION_ICON_SIZES = [16, 48, 128];

/**
 * Load an image from URL (extension path or data URL), produce ImageData at 16, 48, 128 for chrome.action.setIcon.
 * @param {string} url - chrome.runtime.getURL(path) or data URL
 * @returns {Promise<{ 16: ImageData, 48: ImageData, 128: ImageData }>}
 */
async function loadIconImageData(url) {
  const response = await fetch(url);
  const blob = await response.blob();
  const bitmaps = await Promise.all(
    ACTION_ICON_SIZES.map((size) => createImageBitmap(blob, { resizeWidth: size, resizeHeight: size }))
  );
  const out = {};
  ACTION_ICON_SIZES.forEach((size, i) => {
    out[size] = bitmapToImageData(bitmaps[i], size);
    bitmaps[i].close();
  });
  return out;
}

/**
 * Apply the extension action (toolbar) icon from storage. When popup or context menu "use custom icon" is on
 * and a non-default preset or custom upload is set, sets the toolbar icon to that icon; otherwise restores default.
 * Context menu in Chrome uses the same extension icon as the toolbar.
 */
function applyActionIcon() {
  chrome.storage.local.get(
    [
      STORAGE_KEYS.POPUP_USE_CUSTOM_ICON,
      STORAGE_KEYS.CONTEXT_MENU_USE_CUSTOM_ICON,
      STORAGE_KEYS.FLOATING_MENU_ICON_PRESET,
      STORAGE_KEYS.FLOATING_MENU_FAB_ICON,
      STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK,
    ],
    async (result) => {
      const popupUse = result[STORAGE_KEYS.POPUP_USE_CUSTOM_ICON] === true;
      const contextUse = result[STORAGE_KEYS.CONTEXT_MENU_USE_CUSTOM_ICON] === true;
      if (!popupUse && !contextUse) {
        chrome.action.setIcon({ path: DEFAULT_ACTION_ICON });
        return;
      }
      const preset = result[STORAGE_KEYS.FLOATING_MENU_ICON_PRESET];
      const fabIcon = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON];
      const fabIconDark = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK];

      if (preset === 'preset2' || preset === 'preset3') {
        const paths = ACTION_ICON_PRESET_PATHS[preset];
        const svgPath = ACTION_ICON_PRESET_SVG[preset];
        try {
          if (paths) {
            chrome.action.setIcon({ path: paths });
          } else if (svgPath) {
            const url = chrome.runtime.getURL(svgPath);
            const imageData = await loadIconImageData(url);
            chrome.action.setIcon({ imageData });
          } else {
            chrome.action.setIcon({ path: DEFAULT_ACTION_ICON });
          }
        } catch (_) {
          if (svgPath) {
            try {
              const url = chrome.runtime.getURL(svgPath);
              const imageData = await loadIconImageData(url);
              chrome.action.setIcon({ imageData });
            } catch (__) {
              chrome.action.setIcon({ path: DEFAULT_ACTION_ICON });
            }
          } else {
            chrome.action.setIcon({ path: DEFAULT_ACTION_ICON });
          }
        }
        return;
      }
      if (preset === 'custom' && typeof fabIcon === 'string' && fabIcon.startsWith('data:')) {
        try {
          const imageData = await loadIconImageData(fabIcon);
          chrome.action.setIcon({ imageData });
        } catch (_) {
          chrome.action.setIcon({ path: DEFAULT_ACTION_ICON });
        }
        return;
      }
      chrome.action.setIcon({ path: DEFAULT_ACTION_ICON });
    }
  );
}

/**
 * Open the add/edit prompt form in the side panel.
 * sidePanel.open() must be called synchronously in the user gesture, so we set state and open immediately.
 * @param {{ prefill?: string, editId?: string, fromClipboard?: boolean }} state
 * @param {number} [windowId]
 */
function openPromptPanel(state, windowId) {
  const panelState = { ...(state || {}), hostWindowId: windowId ?? state?.hostWindowId ?? null };
  const payload = { [FORM_STATE_KEY]: panelState };
  chrome.storage.session.set(payload, () => {});

  function notifyPanel() {
    chrome.runtime.sendMessage({ type: 'PROMPT_PANEL_STATE_CHANGED', state: panelState }).catch(() => {});
  }

  if (windowId != null) {
    chrome.sidePanel.open({ windowId }).catch(() => {});
    notifyPanel();
    return;
  }
  // No windowId (e.g. options): resolve window then open (may lose user gesture in some cases)
  chrome.windows.getLastFocused({ windowTypes: ['normal'] }, (win) => {
    if (win?.id != null) {
      chrome.sidePanel.open({ windowId: win.id }).catch(() => {});
      notifyPanel();
    } else {
      chrome.windows.getAll({ windowTypes: ['normal'], populate: false }, (windows) => {
        if (windows && windows.length > 0) {
          chrome.sidePanel.open({ windowId: windows[0].id }).catch(() => {});
          notifyPanel();
        }
      });
    }
  });
}

function withTargetWindow(windowId, callback) {
  if (windowId != null) {
    callback(windowId);
    return;
  }
  chrome.windows.getLastFocused({ windowTypes: ['normal', 'popup'] }, (win) => {
    if (win?.id != null) callback(win.id);
  });
}

function closePromptPanel(windowId) {
  if (typeof chrome.sidePanel?.close !== 'function') return;
  withTargetWindow(windowId, (targetWindowId) => {
    chrome.sidePanel.close({ windowId: targetWindowId }).catch(() => {});
  });
}

function openExpandedPromptForm(state, windowId) {
  const panelState = { ...(state || {}), hostWindowId: windowId ?? state?.hostWindowId ?? null };
  chrome.storage.session.set({ [FORM_STATE_KEY]: panelState }, () => {
    chrome.windows.create({
      url: chrome.runtime.getURL('prompt-form.html?expanded=1'),
      type: 'popup',
      width: 1040,
      height: 860,
      focused: true,
    }, () => {});
    closePromptPanel(windowId);
  });
}

function normalizeFormBehavior(raw) {
  if (raw === 'modal' || raw === 'extended' || raw === 'sidepanel') return raw;
  return 'sidepanel';
}

function getBehaviorForPromptState(state) {
  return new Promise((resolve) => {
    const pref = state?.surfacePreference;
    if (pref === 'modal' || pref === 'sidepanel' || pref === 'extended') {
      resolve(pref);
      return;
    }
    chrome.storage.local.get(
      [STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR, STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, STORAGE_KEYS.DEFAULT_VIEW_BEHAVIOR],
      (result) => {
        const raw = state?.readOnly === true
          ? result[STORAGE_KEYS.DEFAULT_VIEW_BEHAVIOR]
          : state?.editId
            ? result[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]
            : result[STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR];
        resolve(normalizeFormBehavior(raw));
      }
    );
  });
}

function openInlineFormIntentFromState(state) {
  const payload = { ...(state || {}) };
  delete payload.surfacePreference;
  chrome.storage.session.set({ [STORAGE_KEYS.OPTIONS_INLINE_FORM_INTENT]: payload }, () => {
    chrome.runtime.openOptionsPage();
  });
}

function sessionPayloadForPromptForm(state) {
  const s = { ...(state || {}) };
  delete s.surfacePreference;
  const analyticsSource =
    s.analyticsSource === 'float-ui' ||
    s.analyticsSource === 'popup' ||
    s.analyticsSource === 'context-menu' ||
    s.analyticsSource === 'options'
      ? s.analyticsSource
      : undefined;
  return {
    editId: typeof s.editId === 'string' && s.editId ? s.editId : null,
    fromClipboard: s.fromClipboard === true,
    fromFloatUi: s.fromFloatUi === true,
    readOnly: s.readOnly === true,
    itemType: s.itemType === 'skill' ? 'skill' : 'prompt',
    chooseType: s.chooseType === true,
    hostWindowId: typeof s.hostWindowId === 'number' ? s.hostWindowId : null,
    title: typeof s.title === 'string' ? s.title : '',
    description: typeof s.description === 'string' ? s.description : '',
    content: typeof s.content === 'string' ? s.content : (typeof s.prefill === 'string' ? s.prefill : ''),
    tags: Array.isArray(s.tags) ? s.tags.filter(Boolean) : [],
    skillIds: Array.isArray(s.skillIds) ? s.skillIds.filter(Boolean) : [],
    ...(analyticsSource ? { analyticsSource } : {}),
  };
}

/**
 * Modal (inline) default: open prompt-form in a centered extension popup on the same browser window.
 * (Embedding extension pages in site iframes is blocked by most pages’ CSP / Chrome rules.)
 */
async function openInlineModalPopupWindow(panelState, windowId) {
  await chrome.storage.session.remove([INLINE_MODAL_WINDOW_KEY]);
  const payload = sessionPayloadForPromptForm({ ...panelState, hostWindowId: windowId ?? panelState?.hostWindowId ?? null });
  await chrome.storage.session.set({ [FORM_STATE_KEY]: payload });

  let targetWin = null;
  try {
    if (windowId != null) {
      targetWin = await chrome.windows.get(windowId);
    }
  } catch (_) {}
  if (!targetWin) {
    try {
      targetWin = await chrome.windows.getLastFocused({ populate: false, windowTypes: ['normal'] });
    } catch (_) {}
  }
  if (!targetWin || targetWin.state === 'minimized') {
    try {
      const all = await chrome.windows.getAll({ populate: false, windowTypes: ['normal'] });
      targetWin = all.find((w) => w.state !== 'minimized') || all[0];
    } catch (_) {}
  }
  if (!targetWin) {
    openInlineFormIntentFromState(panelState);
    return;
  }

  const outerW = typeof targetWin.width === 'number' ? targetWin.width : 1200;
  const outerH = typeof targetWin.height === 'number' ? targetWin.height : 800;
  const outerLeft = typeof targetWin.left === 'number' ? targetWin.left : 0;
  const outerTop = typeof targetWin.top === 'number' ? targetWin.top : 0;

  /* Match options inline modal footprint (~720px card + padding), not full extended window */
  const w = Math.min(784, Math.max(480, outerW - 48));
  const h = Math.min(720, Math.max(480, Math.round(outerH * 0.86)));
  const left = Math.round(outerLeft + (outerW - w) / 2);
  const top = Math.round(outerTop + (outerH - h) / 2);

  try {
    const created = await chrome.windows.create({
      url: chrome.runtime.getURL('prompt-form.html?embed=detached'),
      type: 'popup',
      width: w,
      height: h,
      left: Math.max(0, left),
      top: Math.max(0, top),
      focused: true,
    });
    if (created?.id != null) {
      await chrome.storage.session.set({ [INLINE_MODAL_WINDOW_KEY]: created.id });
    }
  } catch (_) {
    openInlineFormIntentFromState(panelState);
  }
}

async function openPromptSurface(state, windowId) {
  const panelState = { ...(state || {}), hostWindowId: windowId ?? state?.hostWindowId ?? null };
  const behavior = await getBehaviorForPromptState(panelState);
  if (behavior === 'extended') {
    openExpandedPromptForm(panelState, windowId);
    return;
  }
  if (behavior === 'modal') {
    await openInlineModalPopupWindow(panelState, windowId);
    return;
  }
  openPromptPanel(panelState, windowId);
}

function createAddPromptMenuItems(callback) {
  chrome.contextMenus.create({
    id: ADD_PROMPT_PARENT,
    title: '\u2795 Add new prompt',
    contexts: ['editable', 'selection', 'page'],
  }, () => {
    if (chrome.runtime.lastError) {
      callback();
      return;
    }
    let done = 0;
    const maybeDone = () => { done++; if (done === 2) callback(); };
    chrome.contextMenus.create({
      id: 'add-from-clipboard',
      parentId: ADD_PROMPT_PARENT,
      title: '\u{1F4CB} Add from clipboard',
      contexts: ['editable', 'selection', 'page'],
    }, () => { if (chrome.runtime.lastError) {}; maybeDone(); });
    chrome.contextMenus.create({
      id: 'add-from-selection',
      parentId: ADD_PROMPT_PARENT,
      title: '\u{1F4DD} Copy from selected',
      contexts: ['editable', 'selection', 'page'],
    }, () => { if (chrome.runtime.lastError) {}; maybeDone(); });
  });
}

function openOptionsForSkill(state) {
  chrome.storage.session.set({ [SKILL_FORM_STATE_KEY]: state || {} }, () => {});
  chrome.runtime.openOptionsPage().catch(() => {});
}

function createAddSkillMenuItems(callback) {
  chrome.contextMenus.create({
    id: ADD_SKILL_PARENT,
    title: '\u2795 Add new skill',
    contexts: ['editable', 'selection', 'page'],
  }, () => {
    if (chrome.runtime.lastError) {
      callback();
      return;
    }
    let done = 0;
    const maybeDone = () => { done++; if (done === 2) callback(); };
    chrome.contextMenus.create({
      id: 'add-skill-from-clipboard',
      parentId: ADD_SKILL_PARENT,
      title: '\u{1F4CB} Add from clipboard',
      contexts: ['editable', 'selection', 'page'],
    }, () => { if (chrome.runtime.lastError) {}; maybeDone(); });
    chrome.contextMenus.create({
      id: 'add-skill-from-selection',
      parentId: ADD_SKILL_PARENT,
      title: '\u{1F4DD} Copy from selected',
      contexts: ['editable', 'selection', 'page'],
    }, () => { if (chrome.runtime.lastError) {}; maybeDone(); });
  });
}

/** Create only the "Use prompt" parent and its prompt children, then call callback. */
function createUsePromptTreeOnly(prompts, callback) {
  chrome.contextMenus.create({
    id: USE_PROMPT_PARENT,
    title: '\u{1F4CB} Use prompt',
    contexts: ['editable', 'selection', 'page'],
  }, () => {
    if (chrome.runtime.lastError) {
      callback();
      return;
    }
    const titleMax = 50;
    if (prompts.length === 0) {
      callback();
      return;
    }
    let created = 0;
    const onDone = () => {
      created++;
      if (created === prompts.length) callback();
    };
    prompts.forEach((p) => {
      const title = (p.title || 'Untitled').trim();
      const label = title.length > titleMax ? title.slice(0, titleMax) + '…' : title;
      chrome.contextMenus.create({
        id: 'use-prompt-' + p.id,
        parentId: USE_PROMPT_PARENT,
        title: label,
        contexts: ['editable', 'selection', 'page'],
      }, () => { if (chrome.runtime.lastError) {}; onDone(); });
    });
  });
}

function createUseSkillTreeOnly(skills, callback) {
  chrome.contextMenus.create({
    id: USE_SKILL_PARENT,
    title: '\u{1F4C4} Use skill',
    contexts: ['editable', 'selection', 'page'],
  }, () => {
    if (chrome.runtime.lastError) {
      callback();
      return;
    }
    const titleMax = 50;
    if (skills.length === 0) {
      callback();
      return;
    }
    let created = 0;
    const onDone = () => {
      created++;
      if (created === skills.length) callback();
    };
    skills.forEach((skill) => {
      const title = (skill.title || 'Untitled skill').trim();
      const label = title.length > titleMax ? title.slice(0, titleMax) + '…' : title;
      chrome.contextMenus.create({
        id: 'use-skill-' + skill.id,
        parentId: USE_SKILL_PARENT,
        title: label,
        contexts: ['editable', 'selection', 'page'],
      }, () => { if (chrome.runtime.lastError) {}; onDone(); });
    });
  });
}

/** Copy prompt submenu: clipboard only, `copy` compose mode; emits `prompt_copied` after a successful clipboard write. */
function createCopyPromptTreeOnly(prompts, callback) {
  chrome.contextMenus.create({
    id: COPY_PROMPT_PARENT,
    title: '\u{1F4CB} Copy prompt',
    contexts: ['editable', 'selection', 'page'],
  }, () => {
    if (chrome.runtime.lastError) {
      callback();
      return;
    }
    const titleMax = 50;
    if (prompts.length === 0) {
      callback();
      return;
    }
    let created = 0;
    const onDone = () => {
      created++;
      if (created === prompts.length) callback();
    };
    prompts.forEach((p) => {
      const title = (p.title || 'Untitled').trim();
      const label = title.length > titleMax ? title.slice(0, titleMax) + '…' : title;
      chrome.contextMenus.create({
        id: 'copy-prompt-' + p.id,
        parentId: COPY_PROMPT_PARENT,
        title: label,
        contexts: ['editable', 'selection', 'page'],
      }, () => { if (chrome.runtime.lastError) {}; onDone(); });
    });
  });
}

/** Copy skill submenu: clipboard only; emits `skill_copied` after a successful clipboard write. */
function createCopySkillTreeOnly(skills, callback) {
  chrome.contextMenus.create({
    id: COPY_SKILL_PARENT,
    title: '\u{1F4CB} Copy skill',
    contexts: ['editable', 'selection', 'page'],
  }, () => {
    if (chrome.runtime.lastError) {
      callback();
      return;
    }
    const titleMax = 50;
    if (skills.length === 0) {
      callback();
      return;
    }
    let created = 0;
    const onDone = () => {
      created++;
      if (created === skills.length) callback();
    };
    skills.forEach((skill) => {
      const title = (skill.title || 'Untitled skill').trim();
      const label = title.length > titleMax ? title.slice(0, titleMax) + '…' : title;
      chrome.contextMenus.create({
        id: 'copy-skill-' + skill.id,
        parentId: COPY_SKILL_PARENT,
        title: label,
        contexts: ['editable', 'selection', 'page'],
      }, () => { if (chrome.runtime.lastError) {}; onDone(); });
    });
  });
}

let buildContextMenusTimer = null;
function buildContextMenus() {
  if (buildContextMenusTimer) clearTimeout(buildContextMenusTimer);
  buildContextMenusTimer = setTimeout(() => {
    buildContextMenusTimer = null;
    buildContextMenusImmediate();
  }, 100);
}

function buildContextMenusImmediate() {
  chrome.storage.local.get(
    [
      CONTEXT_MENU_ENABLED_KEY,
      CONTEXT_MENU_USE_PROMPT_KEY,
      CONTEXT_MENU_COPY_PROMPT_KEY,
      CONTEXT_MENU_ADD_PROMPT_KEY,
      CONTEXT_MENU_USE_SKILL_KEY,
      CONTEXT_MENU_COPY_SKILL_KEY,
      CONTEXT_MENU_ADD_SKILL_KEY,
    ],
    (result) => {
      const enabled = result[CONTEXT_MENU_ENABLED_KEY] !== false;
      const usePromptEnabled = result[CONTEXT_MENU_USE_PROMPT_KEY] !== false;
      const copyPromptEnabled = result[CONTEXT_MENU_COPY_PROMPT_KEY] !== false;
      const addPromptEnabled = result[CONTEXT_MENU_ADD_PROMPT_KEY] !== false;
      const useSkillEnabled = result[CONTEXT_MENU_USE_SKILL_KEY] !== false;
      const copySkillEnabled = result[CONTEXT_MENU_COPY_SKILL_KEY] !== false;
      const addSkillEnabled = result[CONTEXT_MENU_ADD_SKILL_KEY] !== false;
      if (!enabled) {
        chrome.contextMenus.removeAll(() => {});
        return;
      }
      Promise.all([getPrompts(), getSkills()]).then(([prompts, skills]) => {
        chrome.contextMenus.removeAll(() => {
          const tasks = [];
          if (usePromptEnabled) tasks.push((next) => createUsePromptTreeOnly(prompts, next));
          if (copyPromptEnabled) tasks.push((next) => createCopyPromptTreeOnly(prompts, next));
          if (addPromptEnabled) tasks.push((next) => createAddPromptMenuItems(next));
          if (useSkillEnabled) tasks.push((next) => createUseSkillTreeOnly(skills, next));
          if (copySkillEnabled) tasks.push((next) => createCopySkillTreeOnly(skills, next));
          if (addSkillEnabled) tasks.push((next) => createAddSkillMenuItems(next));
          if (tasks.length === 0) return;
          const run = (index) => {
            if (index >= tasks.length) return;
            tasks[index](() => run(index + 1));
          };
          run(0);
        });
      });
    }
  );
}

function updateContextMenus() {
  chrome.storage.local.get([CONTEXT_MENU_ENABLED_KEY], (result) => {
    const enabled = result[CONTEXT_MENU_ENABLED_KEY] !== false;
    if (enabled) {
      buildContextMenus();
    } else {
      chrome.contextMenus.removeAll(() => {});
    }
  });
}

/** Legacy internal provider ids removed from the public defaults. */
const REMOVED_CHAT_PROVIDER_IDS = new Set(['wpp-open', 'vml-map-open', 'vml-open']);

/**
 * Drop removed company providers from storage and refresh floating-menu URL patterns.
 * @returns {Promise<void>}
 */
function migrateProviders() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEYS.CHAT_PROVIDERS, STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS], (result) => {
      const storedProviders = result[STORAGE_KEYS.CHAT_PROVIDERS];
      const enabledProviderIds = result[STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS];

      if (!Array.isArray(storedProviders)) {
        resolve();
        return;
      }

      const updatedProviders = storedProviders.filter((p) => p && !REMOVED_CHAT_PROVIDER_IDS.has(p.id));
      const providersChanged = updatedProviders.length !== storedProviders.length;
      const nextEnabled = Array.isArray(enabledProviderIds)
        ? enabledProviderIds.filter((id) => !REMOVED_CHAT_PROVIDER_IDS.has(id))
        : enabledProviderIds;
      const enabledChanged =
        Array.isArray(enabledProviderIds) &&
        Array.isArray(nextEnabled) &&
        nextEnabled.length !== enabledProviderIds.length;

      if (!providersChanged && !enabledChanged) {
        resolve();
        return;
      }

      /** @type {Record<string, unknown>} */
      const patch = {};
      if (providersChanged) patch[STORAGE_KEYS.CHAT_PROVIDERS] = updatedProviders;
      if (enabledChanged) patch[STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS] = nextEnabled;

      if (Array.isArray(nextEnabled)) {
        const urlSet = new Set();
        const list = providersChanged ? updatedProviders : storedProviders;
        nextEnabled.forEach((id) => {
          const p = list.find((pr) => pr.id === id);
          if (p && Array.isArray(p.patterns)) {
            p.patterns.forEach((pat) => urlSet.add(pat));
          }
        });
        patch[STORAGE_KEYS.FLOATING_MENU_URLS] = Array.from(urlSet);
      }

      chrome.storage.local.set(patch, () => resolve());
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['listUrls'], (result) => {
    if (result.listUrls === undefined) {
      chrome.storage.local.set({ listUrls: [] });
    }
  });
  migrateProviders().then(() => {
    updateContextMenus();
    applyActionIcon();
    syncDynamicProviderContentScripts();
  });
});

chrome.runtime.onStartup.addListener(() => {
  syncDynamicProviderContentScripts();
});

chrome.permissions.onAdded.addListener(() => {
  syncDynamicProviderContentScripts();
});

const ACTION_ICON_KEYS = [
  STORAGE_KEYS.POPUP_USE_CUSTOM_ICON,
  STORAGE_KEYS.CONTEXT_MENU_USE_CUSTOM_ICON,
  STORAGE_KEYS.FLOATING_MENU_ICON_PRESET,
  STORAGE_KEYS.FLOATING_MENU_FAB_ICON,
  STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK,
];

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes[PROMPTS_KEY]) {
    chrome.storage.local.get([CONTEXT_MENU_ENABLED_KEY], (r) => {
      if (r[CONTEXT_MENU_ENABLED_KEY] !== false) buildContextMenus();
    });
  } else if (
    changes[CONTEXT_MENU_ENABLED_KEY] ||
    changes[CONTEXT_MENU_USE_PROMPT_KEY] ||
    changes[CONTEXT_MENU_COPY_PROMPT_KEY] ||
    changes[CONTEXT_MENU_ADD_PROMPT_KEY] ||
    changes[CONTEXT_MENU_USE_SKILL_KEY] ||
    changes[CONTEXT_MENU_COPY_SKILL_KEY] ||
    changes[CONTEXT_MENU_ADD_SKILL_KEY] ||
    changes[STORAGE_KEYS.SKILLS]
  ) {
    updateContextMenus();
  }
  if (ACTION_ICON_KEYS.some((k) => changes[k])) applyActionIcon();
  if (
    changes[STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS] ||
    changes[STORAGE_KEYS.CHAT_PROVIDERS] ||
    changes[STORAGE_KEYS.CONTEXT_MENU_BROAD_SITE_ACCESS]
  ) {
    syncDynamicProviderContentScripts();
  }
});

/**
 * Injected into the page for context menu **Use prompt** / **Use skill**: paste at marked target, copy to clipboard, brief toast.
 * Toast priority: insert success → “inserted”; else clipboard success → “could not insert in page, … copied”; else copy failure.
 * Empty/whitespace text shows a dedicated message and skips insert/copy.
 * Must stay self-contained for executeScript (no outer scope).
 * @param {string} text
 * @param {'prompt'|'skill'} kind
 */
function contextMenuInsertPromptOrSkillWithFeedback(text, kind) {
  const TOAST_ID = 'plc-context-menu-toast';
  const insertedMsg = kind === 'skill' ? 'Skill inserted' : 'Prompt inserted';
  const kindLabel = kind === 'skill' ? 'Skill' : 'Prompt';

  function execCommandCopy(str) {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      const root = document.body || document.documentElement;
      if (!root) return false;
      root.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, str.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function copyToClipboard(str) {
    return new Promise((resolve) => {
      if (typeof str !== 'string' || str.length === 0) {
        resolve(false);
        return;
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(str).then(
          () => resolve(true),
          () => resolve(execCommandCopy(str)),
        );
        return;
      }
      resolve(execCommandCopy(str));
    });
  }

  function showToast(msg) {
    try {
      let n = document.getElementById(TOAST_ID);
      if (!n) {
        n = document.createElement('div');
        n.id = TOAST_ID;
        n.setAttribute('data-plc-internal-ui', '1');
        n.style.cssText = [
          'position:fixed',
          'z-index:2147483647',
          'bottom:24px',
          'left:50%',
          'transform:translateX(-50%)',
          'padding:10px 18px',
          'background:rgba(32,33,36,.92)',
          'color:#fff',
          'font:14px/1.4 system-ui,-apple-system,BlinkMacSystemFont,sans-serif',
          'border-radius:8px',
          'box-shadow:0 4px 16px rgba(0,0,0,.25)',
          'pointer-events:none',
          'max-width:min(90vw,360px)',
          'text-align:center',
          'word-break:break-word',
        ].join(';');
        const root = document.body || document.documentElement;
        if (root) root.appendChild(n);
        else return;
      }
      n.textContent = msg;
      n.style.display = 'block';
      n.style.opacity = '1';
      const g = typeof globalThis !== 'undefined' ? globalThis : window;
      if (g.__plcContextMenuToastTimer) clearTimeout(g.__plcContextMenuToastTimer);
      g.__plcContextMenuToastTimer = setTimeout(() => {
        try {
          n.style.opacity = '0';
          g.__plcContextMenuToastTimer = setTimeout(() => {
            n.style.display = 'none';
          }, 220);
        } catch (_) {}
      }, 2600);
    } catch (_) {}
  }

  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) {
    showToast(`No ${kindLabel.toLowerCase()} text to use.`);
    return;
  }

  let pasted = false;
  const el = document.querySelector('[data-prompt-lib-target="1"]');
  if (el) {
    el.removeAttribute('data-prompt-lib-target');
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    try {
      if (tag === 'textarea' || tag === 'input') {
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const before = el.value.slice(0, start);
        const after = el.value.slice(end);
        el.value = before + trimmed + after;
        el.selectionStart = el.selectionEnd = start + trimmed.length;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        pasted = true;
      } else if (el.isContentEditable) {
        el.focus();
        document.execCommand('insertText', false, trimmed);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        pasted = true;
      }
    } catch (_) {}
  }

  if (!pasted) {
    const ae = document.activeElement;
    if (ae && ae !== document.body && ae !== document.documentElement) {
      const tag = ae.tagName ? ae.tagName.toLowerCase() : '';
      try {
        if (tag === 'textarea' || tag === 'input') {
          const t = (ae.type && ae.type.toLowerCase()) || 'text';
          if (['text', 'search', 'email', 'url', 'tel', 'password', ''].includes(t)) {
            const start = ae.selectionStart ?? ae.value.length;
            const end = ae.selectionEnd ?? ae.value.length;
            const before = ae.value.slice(0, start);
            const after = ae.value.slice(end);
            ae.value = before + trimmed + after;
            ae.selectionStart = ae.selectionEnd = start + trimmed.length;
            ae.dispatchEvent(new Event('input', { bubbles: true }));
            pasted = true;
          }
        } else if (ae.isContentEditable) {
          ae.focus();
          document.execCommand('insertText', false, trimmed);
          ae.dispatchEvent(new Event('input', { bubbles: true }));
          pasted = true;
        }
      } catch (_) {}
    }
  }

  copyToClipboard(trimmed).then((copied) => {
    if (pasted) {
      showToast(insertedMsg);
      return;
    }
    if (copied) {
      showToast(`Could not insert in page, ${kindLabel} copied to clipboard`);
      return;
    }
    showToast(`Could not copy ${kindLabel} to clipboard`);
  });
}

/**
 * Injected for context menu **Copy prompt** / **Copy skill**: clipboard only (no field insert).
 * Must stay self-contained for executeScript (no outer scope).
 * @param {string} text
 */
function contextMenuClipboardOnlyCopyFeedback(text) {
  const TOAST_ID = 'plc-context-menu-toast';

  function execCommandCopy(str) {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      const root = document.body || document.documentElement;
      if (!root) return false;
      root.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, str.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function copyToClipboard(str) {
    return new Promise((resolve) => {
      if (typeof str !== 'string' || str.length === 0) {
        resolve(false);
        return;
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(str).then(
          () => resolve(true),
          () => resolve(execCommandCopy(str)),
        );
        return;
      }
      resolve(execCommandCopy(str));
    });
  }

  function showToast(msg) {
    try {
      let n = document.getElementById(TOAST_ID);
      if (!n) {
        n = document.createElement('div');
        n.id = TOAST_ID;
        n.setAttribute('data-plc-internal-ui', '1');
        n.style.cssText = [
          'position:fixed',
          'z-index:2147483647',
          'bottom:24px',
          'left:50%',
          'transform:translateX(-50%)',
          'padding:10px 18px',
          'background:rgba(32,33,36,.92)',
          'color:#fff',
          'font:14px/1.4 system-ui,-apple-system,BlinkMacSystemFont,sans-serif',
          'border-radius:8px',
          'box-shadow:0 4px 16px rgba(0,0,0,.25)',
          'pointer-events:none',
          'max-width:min(90vw,360px)',
          'text-align:center',
          'word-break:break-word',
        ].join(';');
        const root = document.body || document.documentElement;
        if (root) root.appendChild(n);
        else return;
      }
      n.textContent = msg;
      n.style.display = 'block';
      n.style.opacity = '1';
      const g = typeof globalThis !== 'undefined' ? globalThis : window;
      if (g.__plcContextMenuToastTimer) clearTimeout(g.__plcContextMenuToastTimer);
      g.__plcContextMenuToastTimer = setTimeout(() => {
        try {
          n.style.opacity = '0';
          g.__plcContextMenuToastTimer = setTimeout(() => {
            n.style.display = 'none';
          }, 220);
        } catch (_) {}
      }, 2600);
    } catch (_) {}
  }

  return copyToClipboard(typeof text === 'string' ? text : '').then((copied) => {
    showToast(copied ? 'Copied to clipboard' : 'Could not copy to clipboard');
    return copied;
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const id = info.menuItemId;

  if (id === 'add-from-clipboard') {
    openPromptSurface({ fromClipboard: true, analyticsSource: 'context-menu' }, tab?.windowId);
    if (tab?.id != null) {
      chrome.scripting.executeScript({
        target: contextMenuScriptTarget(tab.id, info.frameId),
        func: () => navigator.clipboard.readText(),
      }).then((results) => {
        const text = (results && results[0] && results[0].result != null) ? results[0].result : '';
        if (text) {
          const panelState = {
            prefill: text,
            fromClipboard: true,
            hostWindowId: tab?.windowId ?? null,
            analyticsSource: 'context-menu',
          };
          chrome.storage.session.set({ [FORM_STATE_KEY]: panelState }, () => {});
          chrome.runtime.sendMessage({ type: 'PROMPT_PANEL_STATE_CHANGED', state: panelState }).catch(() => {});
        }
      }).catch(() => {});
    }
    return;
  }

  if (id === 'add-from-selection') {
    // Open panel immediately (user gesture) with empty state; then get selection and push prefill via message
    openPromptSurface({ prefill: '', analyticsSource: 'context-menu' }, tab?.windowId);
    if (tab?.id == null) return;
    chrome.scripting.executeScript({
      target: contextMenuScriptTarget(tab.id, info.frameId),
      func: () => {
        const stored = document.body.getAttribute('data-prompt-lib-selection');
        if (stored != null && stored.length > 0) return stored;
        const sel = document.getSelection();
        return (sel && sel.toString()) ? sel.toString().trim() : '';
      },
    }).then((results) => {
      const text = (results && results[0] && results[0].result != null) ? results[0].result : '';
      if (!text) return;
      const panelState = { prefill: text, hostWindowId: tab?.windowId ?? null, analyticsSource: 'context-menu' };
      chrome.storage.session.set({ [FORM_STATE_KEY]: panelState }, () => {});
      chrome.runtime.sendMessage({ type: 'PROMPT_PANEL_STATE_CHANGED', state: panelState }).catch(() => {});
    }).catch(() => {});
    return;
  }

  if (id === 'add-skill-from-clipboard') {
    if (tab?.id != null) {
      chrome.scripting.executeScript({
        target: contextMenuScriptTarget(tab.id, info.frameId),
        func: () => navigator.clipboard.readText(),
      }).then((results) => {
        const text = (results && results[0] && results[0].result != null) ? results[0].result : '';
        openOptionsForSkill({ prefill: text || '', source: 'clipboard', analyticsSource: 'context-menu' });
      }).catch(() => {
        openOptionsForSkill({ prefill: '', source: 'clipboard', analyticsSource: 'context-menu' });
      });
    } else {
      openOptionsForSkill({ prefill: '', source: 'clipboard', analyticsSource: 'context-menu' });
    }
    return;
  }

  if (id === 'add-skill-from-selection') {
    openOptionsForSkill({ prefill: info.selectionText || '', source: 'selection', analyticsSource: 'context-menu' });
    return;
  }

  if (String(id).startsWith('copy-prompt-') && id !== COPY_PROMPT_PARENT) {
    const promptId = String(id).replace(/^copy-prompt-/, '');
    getPrompts().then((prompts) => {
      const p = prompts.find((x) => x.id === promptId);
      if (!p || !tab?.id) return;
      getSkills().then((skills) => {
        const attachedSkills = skills.filter((skill) => Array.isArray(p.skillIds) && p.skillIds.includes(skill.id));
        const content = composePromptOutput(p, attachedSkills, 'copy');
        chrome.scripting
          .executeScript({
            target: contextMenuScriptTarget(tab.id, info.frameId),
            func: contextMenuClipboardOnlyCopyFeedback,
            args: [content],
          })
          .then((results) => {
            const ok = results?.[0]?.result === true;
            if (ok) trackEvent(ANALYTICS_EVENTS.PROMPT_COPIED, { source: 'context-menu' });
          })
          .catch(() => {});
      });
    });
    return;
  }

  if (String(id).startsWith('copy-skill-') && id !== COPY_SKILL_PARENT) {
    const skillId = String(id).replace(/^copy-skill-/, '');
    getSkills().then((skills) => {
      const skill = skills.find((x) => x.id === skillId);
      if (!skill || !tab?.id) return;
      const content = composePromptOutput({ content: '' }, [skill], 'copy');
      chrome.scripting
        .executeScript({
          target: contextMenuScriptTarget(tab.id, info.frameId),
          func: contextMenuClipboardOnlyCopyFeedback,
          args: [content],
        })
        .then((results) => {
          const ok = results?.[0]?.result === true;
          if (ok) trackEvent(ANALYTICS_EVENTS.SKILL_COPIED, { source: 'context-menu' });
        })
        .catch(() => {});
    });
    return;
  }

  if (String(id).startsWith('use-prompt-') && id !== USE_PROMPT_PARENT) {
    const promptId = String(id).replace(/^use-prompt-/, '');
    getPrompts().then((prompts) => {
      const p = prompts.find((x) => x.id === promptId);
      if (!p || !tab?.id) return;
      getSkills().then((skills) => {
        trackEvent(ANALYTICS_EVENTS.PROMPT_USED, { source: 'context-menu' });
        const attachedSkills = skills.filter((skill) => Array.isArray(p.skillIds) && p.skillIds.includes(skill.id));
        const content = composePromptOutput(p, attachedSkills, 'use');
        chrome.scripting
          .executeScript({
            target: contextMenuScriptTarget(tab.id, info.frameId),
            func: contextMenuInsertPromptOrSkillWithFeedback,
            args: [content, 'prompt'],
          })
          .catch(() => {});
      });
    });
    return;
  }

  if (String(id).startsWith('use-skill-') && id !== USE_SKILL_PARENT) {
    const skillId = String(id).replace(/^use-skill-/, '');
    getSkills().then((skills) => {
      const skill = skills.find((x) => x.id === skillId);
      if (!skill || !tab?.id) return;
      const content = composePromptOutput({ content: '' }, [skill], 'use');
      trackEvent(ANALYTICS_EVENTS.SKILL_USED, { source: 'context-menu' });
      chrome.scripting
        .executeScript({
          target: contextMenuScriptTarget(tab.id, info.frameId),
          func: contextMenuInsertPromptOrSkillWithFeedback,
          args: [content, 'skill'],
        })
        .catch(() => {});
    });
    return;
  }
});

chrome.commands?.onCommand?.addListener((command) => {
  if (command === 'open-prompt-list' || command === 'quick-search') {
    chrome.action.openPopup().catch(() => {});
    return;
  }
  if (command === 'insert-preset-1' || command === 'insert-preset-2' || command === 'insert-preset-3' || command === 'insert-preset-4') {
    const slot = command.slice(-1);
    const slotNum = Number(slot);
    const shortcutEventData =
      slotNum >= 1 && slotNum <= 4 ? { source: 'shortcut', slot: slotNum } : { source: 'shortcut' };
    getShortcutSlots().then((slots) => {
      const id = slots[`slot${slot}`];
      if (!id) return;
      getPrompts().then((prompts) => {
        const p = prompts.find((x) => x.id === id);
        if (p && p.content != null) {
          getSkills().then((skills) => {
            trackEvent(ANALYTICS_EVENTS.PROMPT_USED, shortcutEventData);
            trackEvent(ANALYTICS_EVENTS.PROMPT_COPIED, shortcutEventData);
            const attachedSkills = skills.filter((skill) => Array.isArray(p.skillIds) && p.skillIds.includes(skill.id));
            const content = composePromptOutput(p, attachedSkills, 'use');
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
              if (!tabs || !tabs[0] || tabs[0].id == null) return;
              chrome.tabs.sendMessage(tabs[0].id, { type: 'INSERT_PROMPT', content }).catch(() => {});
            });
          });
          return;
        }
        getSkills().then((skills) => {
          const skill = skills.find((x) => x.id === id);
          if (!skill) return;
          trackEvent(ANALYTICS_EVENTS.SKILL_USED, shortcutEventData);
          trackEvent(ANALYTICS_EVENTS.SKILL_COPIED, shortcutEventData);
          const content = composePromptOutput({ content: '' }, [skill], 'use');
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs || !tabs[0] || tabs[0].id == null) return;
            chrome.tabs.sendMessage(tabs[0].id, { type: 'INSERT_PROMPT', content }).catch(() => {});
          });
        });
      });
    });
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'OPEN_PROMPT_PANEL') {
    const windowId = sender.tab?.windowId ?? msg.windowId;
    const state = { ...(msg.state || {}), hostWindowId: windowId ?? msg.state?.hostWindowId ?? null };
    if (state.surfacePreference === 'sidepanel') {
      openPromptPanel(state, windowId);
      sendResponse({ ok: true });
      return true;
    }
    if (state.surfacePreference === 'extended') {
      openExpandedPromptForm(state, windowId);
      sendResponse({ ok: true });
      return true;
    }
    if (state.surfacePreference === 'modal') {
      openInlineModalPopupWindow(state, windowId)
        .then(() => sendResponse({ ok: true }))
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    openPromptSurface(state, windowId).then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === 'CLOSE_PROMPT_PANEL') {
    const windowId = sender.tab?.windowId ?? msg.windowId;
    closePromptPanel(windowId);
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === 'OPEN_EXPANDED_PROMPT_FORM') {
    const windowId = sender.tab?.windowId ?? msg.windowId;
    openExpandedPromptForm({ ...(msg.state || {}), hostWindowId: windowId ?? msg.state?.hostWindowId ?? null }, windowId);
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === 'OPEN_OPTIONS_PAGE') {
    chrome.runtime.openOptionsPage().then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === 'OPEN_SKILL_PANEL') {
    openOptionsForSkill(msg.state || {});
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === 'EDITABLE_FRAME_HINT') {
    if (sender.tab?.id != null && sender.frameId != null) {
      lastEditableFrameByTab.set(sender.tab.id, sender.frameId);
    }
    sendResponse({ ok: true });
    return false;
  }
  if (msg.type === 'FLOATING_USE_HERE_PASTE') {
    const tabId = sender.tab?.id;
    if (tabId == null) {
      sendResponse({ ok: false });
      return false;
    }
    const rawPs = msg.providerSelectors;
    const providerSelectors = Array.isArray(rawPs)
      ? rawPs.filter((s) => typeof s === 'string' && s.length > 0 && s.length < 5000).slice(0, 50)
      : [];
    const payload = {
      text: typeof msg.text === 'string' ? msg.text : '',
      relStart: typeof msg.relStart === 'number' ? msg.relStart : undefined,
      relEnd: typeof msg.relEnd === 'number' ? msg.relEnd : undefined,
      providerSelectors,
      scanAllFrames: msg.scanAllFrames !== false,
    };
    runFloatingUseHerePaste(tabId, payload)
      .then((ok) => sendResponse({ ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === 'TRACK_EVENT') {
    const name = msg.name;
    const data = msg.data && typeof msg.data === 'object' ? msg.data : {};
    if (typeof name === 'string' && name.length > 0) trackEvent(name, data);
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === 'REFRESH_ACTION_ICON') {
    applyActionIcon();
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === 'SYNC_DYNAMIC_CONTENT_SCRIPTS') {
    syncDynamicProviderContentScripts()
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  return true;
});

// Apply toolbar/context menu icon on service worker load (e.g. after browser restart)
applyActionIcon();
syncDynamicProviderContentScripts();
