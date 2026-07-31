/**
 * Floating prompt menu on configurable URLs. Runs on all pages; mounts UI only when URL matches stored patterns.
 * Uses app theme variables and provides: list prompts, search, tag filter, Copy, Use here, Add.
 */
(function () {
  const ROOT_ID = 'plc-floating-root';
  const ICON_PRESET_PATHS = { preset2: { light: 'icons/preset2-light.svg', dark: 'icons/preset2-dark.svg' }, preset3: { light: 'icons/preset3-light.svg', dark: 'icons/preset3-dark.svg' } };
  const STORAGE_KEYS = { PROMPTS: 'prompts', SKILLS: 'skills', TAG_COLORS: 'tagColors', THEME: 'theme', THEME_PRESET: 'themePreset', CUSTOM_THEME_LIGHT: 'customThemeLight', CUSTOM_THEME_DARK: 'customThemeDark', CUSTOM_HEADER_ENABLED: 'customHeaderEnabled', CUSTOM_HEADER_PREFIX: 'customHeaderPrefix', CUSTOM_HEADER_STYLE: 'customHeaderStyle', FLOATING_MENU_ICON_PRESET: 'floatingMenuIconPreset', FLOATING_MENU_URLS: 'floatingMenuUrls', FLOATING_MENU_ENABLED: 'floatingMenuEnabled', FLOATING_MENU_POSITION: 'floatingMenuPosition', FLOATING_MENU_PAGE_SIZE: 'floatingMenuPageSize', FLOATING_MENU_VIEW_MODE: 'floatingMenuViewMode', FLOATING_MENU_TOOLBAR_ENABLED: 'floatingMenuToolbarEnabled', FLOATING_MENU_TOOLBAR_ADD: 'floatingMenuToolbarAdd', FLOATING_MENU_TOOLBAR_SEARCH: 'floatingMenuToolbarSearch', FLOATING_MENU_TOOLBAR_SETTINGS: 'floatingMenuToolbarSettings', FLOATING_MENU_FAB_ICON_ENABLED: 'floatingMenuFabIconEnabled', FLOATING_MENU_USE_PROVIDER_ICON: 'floatingMenuUseProviderIcon', FLOATING_MENU_DISPLAY_SYNC: 'floatingMenuDisplaySync', FLOATING_MENU_FAB_ICON: 'floatingMenuFabIcon', FLOATING_MENU_FAB_ICON_DARK: 'floatingMenuFabIconDark', FLOATING_MENU_DEFAULT_VIEW: 'floatingMenuDefaultView', PROMPT_FAVOURITES: 'promptFavourites', SKILL_FAVOURITES: 'skillFavourites', CHAT_PROVIDERS: 'chatProviders', DEFAULT_ADD_BEHAVIOR: 'defaultAddBehavior', DEFAULT_EDIT_BEHAVIOR: 'defaultEditBehavior' };
  function formBehaviorToSurfacePreference(b) {
    if (b === 'modal') return 'modal';
    if (b === 'extended') return 'extended';
    return 'sidepanel';
  }
  const VARIABLE_USAGE_KEY = 'variableUsage';
  STORAGE_KEYS.SKILL_FAVOURITES = 'skillFavourites';
  const ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
  const VARIABLE_PLACEHOLDER_MODE_KEY = 'variablePlaceholderMode';
  const VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY = 'variablePlaceholderCustomText';
  const THEME_PRESET_OPTIONS = ['default', 'ocean', 'forest', 'sage', 'custom'];
  const DEFAULT_THEME_PRESET = 'default';
  /** Preset vars for floating menu (--bg-alt = surface). */
  const PRESET_VARS = {
    ocean: { light: '--bg: #f0f7ff; --bg-alt: #fff; --border: #b3d4fe; --text: #0c2d4a; --text-muted: #4a6fa3; --primary: #0284c7; --primary-hover: #0369a1; --radius: 6px; --shadow: 0 2px 8px rgba(2,132,199,0.12);', dark: '--bg: #0c1929; --bg-alt: #132f4c; --border: #1e4976; --text: #e0f2fe; --text-muted: #7dd3fc; --primary: #38bdf8; --primary-hover: #7dd3fc; --shadow: 0 2px 12px rgba(0,0,0,0.5);' },
    forest: { light: '--bg: #f0fdf4; --bg-alt: #fff; --border: #bbf7d0; --text: #052e16; --text-muted: #166534; --primary: #15803d; --primary-hover: #166534; --radius: 6px; --shadow: 0 2px 8px rgba(21,128,61,0.1);', dark: '--bg: #0f172a; --bg-alt: #14532d; --border: #166534; --text: #dcfce7; --text-muted: #86efac; --primary: #4ade80; --primary-hover: #86efac; --shadow: 0 2px 12px rgba(0,0,0,0.4);' },
    sage: { light: '--bg: #f8faf8; --bg-alt: #fff; --border: #c5d9c5; --text: #1a2e1a; --text-muted: #4a6b4a; --primary: #2d5a2d; --primary-hover: #234723; --radius: 6px; --shadow: 0 2px 8px rgba(45,90,45,0.08);', dark: '--bg: #1a1f1a; --bg-alt: #252d25; --border: #3d4d3d; --text: #e2ebe2; --text-muted: #9cb59c; --primary: #7cb87c; --primary-hover: #9cb59c; --shadow: 0 2px 12px rgba(0,0,0,0.35);' },
  };
  const DEFAULT_POS = { right: 10, bottom: 10 };
  const FAB_SIZE = 38;
  const PANEL_GAP = 24;
  /** Extra offset when toolbar is visible (margin-top + toolbar height) so panel clears FAB + toolbar. */
  const TOOLBAR_OFFSET = 42;
  /** Reference to the floating panel DOM element, set when UI is mounted (used by pasteWithVariables). */
  let panelRef = null;
  /** Reference to syncPanelOpenState, set when UI is mounted (used by pasteWithVariables). */
  let syncPanelOpenStateRef = null;
  /** Reference to the loadData function, set when UI is mounted (used by storage change listener). */
  let loadDataRef = null;
  let documentClickHandlerRef = null;
  let documentKeydownHandlerRef = null;
  const providerIconCache = new Map();
  const DEFAULT_PAGE_SIZE = 8;
  const DEFAULT_VIEW_MODE = 'card';
  const PAGE_SIZE_OPTIONS = [4, 8, 10];
  let variableUsageMode = 'modal'; // 'modal' | 'autoFocus'
  let variablePlaceholderMode = 'varName'; // 'varName' | 'custom'
  let variablePlaceholderCustomText = '';

  /** Local copy of analytics event names. Keep in sync with src/analytics-events.js. */
  const ANALYTICS_EVENTS = Object.freeze({
    PROMPT_COPIED: 'prompt_copied',
    PROMPT_USED: 'prompt_used',
    SKILL_COPIED: 'skill_copied',
    SKILL_USED: 'skill_used',
  });

  /** Run a chrome API callback only if extension context is still valid; avoids "Extension context invalidated" in console. */
  function safeExtension(fn) {
    try {
      if (typeof chrome === 'undefined' || !chrome.runtime?.id) return;
      fn();
    } catch (_) {
      /* context invalidated */
    }
  }

  function urlMatchesPattern(url, pattern) {
    try {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      return new RegExp('^' + escaped + '$', 'i').test(url);
    } catch {
      return false;
    }
  }

  /**
   * Recursively find an element matching the selector, traversing through open shadow roots.
   * Only used as a fallback for specific providers to minimize performance impact.
   * @param {string} selector
   * @param {Element|Document|ShadowRoot} root
   * @returns {Element|null}
   */
  function querySelectorShadow(selector, root = document) {
    const el = root.querySelector(selector);
    if (el) return el;
    const all = root.querySelectorAll('*');
    for (const node of all) {
      if (node.shadowRoot) {
        const found = querySelectorShadow(selector, node.shadowRoot);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * Known chat input selectors per URL pattern.
   * Used so "Use here" can find the chat box on ChatGPT, Claude, Gemini, Perplexity, etc.
   * Keep in sync with `src/config/default-providers.js` (FAB icon fallback when storage providers omit `iconUrl`).
   */
  const CHAT_INPUT_PROVIDERS = [
    { name: 'ChatGPT', pattern: '*://chat.openai.com/*', element_selector: '#prompt-textarea' },
    { name: 'ChatGPT', pattern: '*://chatgpt.com/*', element_selector: '#prompt-textarea', iconUrl: 'https://chatgpt.com/favicon.ico' },
    { name: 'NotebookLM', pattern: '*://notebooklm.google.com/*', element_selector: 'textarea', iconUrl: 'https://notebooklm.google.com/favicon.ico' },
    { name: 'Claude', pattern: '*://claude.ai/*', element_selector: 'div[contenteditable="true"]', iconUrl: 'https://claude.ai/favicon.ico' },
    { name: 'Anthropic', pattern: '*://*.anthropic.com/*', element_selector: 'textarea[data-testid="chat-input"]', iconUrl: 'https://claude.ai/favicon.ico' },
    { name: 'Poe', pattern: '*://poe.com/*', element_selector: 'textarea[class^="GrowingTextArea_textArea__"]', iconUrl: 'https://poe.com/favicon.ico' },
    { name: 'Gemini', pattern: '*://gemini.google.com/*', element_selector: 'div.ql-editor[contenteditable="true"]', iconUrl: 'https://www.gstatic.com/lamda/images/favicon_v1_150160d13ffabc72b4d30.png' },
    { name: 'DeepSeek', pattern: '*://chat.deepseek.com/*', element_selector: 'textarea[placeholder="Message DeepSeek"]', iconUrl: 'https://chat.deepseek.com/favicon.ico' },
    { name: 'Grok', pattern: '*://grok.com/*', element_selector: 'div.ProseMirror[contenteditable="true"]' },
    { name: 'Microsoft Copilot', pattern: '*://copilot.microsoft.com/*', element_selector: '#userInput' },
    { name: 'GitHub Copilot', pattern: '*://github.com/copilot/*', element_selector: '#copilot-chat-textarea, textarea#copilot-chat-textarea, textarea[aria-label="Ask anything"], textarea[placeholder="Ask anything"], [placeholder="Ask Copilot"]' },
    { name: 'Kimi', pattern: '*://www.kimi.com/*', element_selector: 'div.chat-input-editor[contenteditable="true"]' },
    { name: 'Mistral Le Chat', pattern: '*://chat.mistral.ai/*', element_selector: '[data-placeholder="Ask Le Chat anything"]' },
    { name: 'OpenAI Playground', pattern: '*://platform.openai.com/*', element_selector: '#root textarea' },
    { name: 'OpenRouter', pattern: '*://openrouter.ai/*', element_selector: 'input[type="text"][placeholder="Start a message..."]' },
    { name: 'Abacus ChatLLM', pattern: '*://apps.abacus.ai/chatllm/*', element_selector: 'textarea[placeholder="Write something..."]' },
    { name: 'Google AI Studio', pattern: '*://aistudio.google.com/*', element_selector: 'textarea[aria-label="Type something or tab to choose an example prompt"]' },
    { name: 'Perplexity', pattern: '*://www.perplexity.ai/*', element_selector: '#ask-input' },
    { name: 'LMArena', pattern: '*://lmarena.ai/*', element_selector: 'textarea[name="message"]' },
    { name: 'Qwen', pattern: '*://chat.qwen.ai/*', element_selector: '#chat-input' },
  ];

  /** Effective list for getChatInputFromProviders: either from storage (when loaded) or built-in. */
  let effectiveProviderList = CHAT_INPUT_PROVIDERS;

  /** URL patterns for embedded composer frames where the floating menu is hidden (configured per prompt provider). */
  let iframeComposerSuppressPatterns = [];

  function rebuildIframeComposerSuppressPatterns(rawProviders) {
    if (!Array.isArray(rawProviders) || rawProviders.length === 0) {
      iframeComposerSuppressPatterns = [];
      return;
    }
    const set = new Set();
    for (const pr of rawProviders) {
      if (!pr || typeof pr.element_selector !== 'string') continue;
      if (pr.iframe_embed_support !== true) continue;
      const pats = Array.isArray(pr.iframe_url_patterns)
        ? pr.iframe_url_patterns.map((s) => String(s).trim()).filter(Boolean)
        : [];
      pats.forEach((s) => set.add(s));
    }
    iframeComposerSuppressPatterns = set.size > 0 ? Array.from(set) : [];
  }

  function urlMatchesIframeSuppressPattern(url) {
    const u = typeof url === 'string' ? url : '';
    return iframeComposerSuppressPatterns.some((pat) => urlMatchesPattern(u, String(pat).trim()));
  }

  function shouldHideFloatingInEmbeddedComposer() {
    if (window.self === window.top) return false;
    return urlMatchesIframeSuppressPattern(window.location.href);
  }

  function flattenStoredProviders(stored) {
    if (!Array.isArray(stored) || stored.length === 0) return null;
    const out = [];
    stored.forEach((pr) => {
      if (!pr || typeof pr.name !== 'string' || !pr.element_selector) return;
      const patterns = Array.isArray(pr.patterns) ? pr.patterns.filter((s) => typeof s === 'string' && s.trim()) : [];
      const iframe_embed_support = pr.iframe_embed_support === true;
      const iframe_url_patterns = Array.isArray(pr.iframe_url_patterns)
        ? pr.iframe_url_patterns.map((s) => String(s).trim()).filter(Boolean)
        : [];
      patterns.forEach((pattern) =>
        out.push({
          name: pr.name,
          pattern: pattern.trim(),
          element_selector: String(pr.element_selector),
          iframe_embed_support,
          iframe_url_patterns,
        }),
      );
    });
    return out.length ? out : null;
  }

  function resetUiRefs() {
    panelRef = null;
    syncPanelOpenStateRef = null;
    loadDataRef = null;
  }

  function readBlobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function resolveIconUrl(url) {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed) return null;
    if (/^(data:|chrome-extension:|blob:)/i.test(trimmed)) return trimmed;
    if (providerIconCache.has(trimmed)) return providerIconCache.get(trimmed);
    try {
      const response = await fetch(trimmed, { cache: 'force-cache' });
      if (!response.ok) throw new Error(String(response.status));
      const dataUrl = await readBlobAsDataUrl(await response.blob());
      providerIconCache.set(trimmed, dataUrl || trimmed);
      return dataUrl || trimmed;
    } catch (_) {
      providerIconCache.set(trimmed, trimmed);
      return trimmed;
    }
  }

  /**
   * FAB <img src>: resolve via `resolveIconUrl` for http(s) when possible so we can use a data URL (many sites’
   * `img-src` allow `data:` but block arbitrary https icon hosts). Falls back to the raw URL if
   * fetch fails. data:/extension:/blob: pass through unchanged.
   */
  async function resolveFabIconSrc(url) {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed) return null;
    if (/^(data:|chrome-extension:|blob:)/i.test(trimmed)) return trimmed;
    return resolveIconUrl(trimmed);
  }

  /**
   * @param {string} [iconUrl]
   * @param {string} [iconUrlDark]
   * @returns {{ light: string, dark: string }|null}
   */
  function providerIconPairFromEntry(iconUrl, iconUrlDark) {
    const light = typeof iconUrl === 'string' ? iconUrl.trim() : '';
    const darkRaw = typeof iconUrlDark === 'string' ? iconUrlDark.trim() : '';
    let L = light;
    let D = darkRaw || light;
    if (!L && darkRaw) {
      L = darkRaw;
      D = darkRaw;
    }
    return L ? { light: L, dark: D } : null;
  }

  /** @returns {{ light: string, dark: string }|null} */
  function findProviderIconUrls(href, storedProviders) {
    const providers = Array.isArray(storedProviders) ? storedProviders : [];
    for (const pr of providers) {
      let patterns = Array.isArray(pr.patterns)
        ? pr.patterns.filter((p) => typeof p === 'string' && p.trim()).map((p) => p.trim())
        : [];
      if (patterns.length === 0 && typeof pr.pattern === 'string' && pr.pattern.trim()) {
        patterns = [pr.pattern.trim()];
      }
      const pair = providerIconPairFromEntry(pr.iconUrl, pr.iconUrlDark);
      if (pair && patterns.some((pat) => urlMatchesPattern(href, pat))) {
        return pair;
      }
    }
    for (const p of CHAT_INPUT_PROVIDERS) {
      const pair = providerIconPairFromEntry(p.iconUrl, p.iconUrlDark);
      if (pair && urlMatchesPattern(href, p.pattern)) {
        return pair;
      }
    }
    return null;
  }

  function buildSkillsAttachment(skills) {
    if (!Array.isArray(skills) || skills.length === 0) return '';
    const sections = skills.map((skill) => {
      const lines = [`## ${skill.title || 'Untitled skill'}`];
      if (skill.description) lines.push(`- Description: ${skill.description}`);
      if (Array.isArray(skill.tags) && skill.tags.length > 0) lines.push(`- Tags: ${skill.tags.join(', ')}`);
      lines.push(`- Source: ${skill.source === 'markdown-file' ? 'Markdown file' : 'Manual entry'}`);
      if (skill.metadata && typeof skill.metadata === 'object') {
        Object.entries(skill.metadata).forEach(([key, value]) => {
          if (typeof value === 'string' && value.trim()) lines.push(`- ${key}: ${value}`);
        });
      }
      lines.push('');
      lines.push('### PromptText');
      lines.push(skill.content || '');
      return lines.join('\n').trim();
    });
    return ['# skills.md', '', ...sections].join('\n\n').trim();
  }

  function composePromptOutput(prompt, skills, mode) {
    const base = typeof prompt?.content === 'string' ? prompt.content.trim() : '';
    const attachment = buildSkillsAttachment(skills);
    if (!attachment) return base;
    if (mode === 'use') {
      return [base, '', 'Reference the attached `skills.md` for the supporting skills included with this prompt.', '', attachment].join('\n').trim();
    }
    return [base, '', attachment].join('\n').trim();
  }

  function getAttachedSkillsForPrompt(prompt, allSkills) {
    if (!prompt || !Array.isArray(prompt.skillIds) || !Array.isArray(allSkills)) return [];
    return allSkills.filter((skill) => prompt.skillIds.includes(skill.id));
  }

  function getVisibilityState(callback) {
    safeExtension(() => {
      chrome.storage.local.get([STORAGE_KEYS.FLOATING_MENU_URLS, STORAGE_KEYS.FLOATING_MENU_ENABLED], (result) => {
        const list = Array.isArray(result[STORAGE_KEYS.FLOATING_MENU_URLS]) ? result[STORAGE_KEYS.FLOATING_MENU_URLS].filter((p) => typeof p === 'string' && p.trim()) : [];
        const enabled = result[STORAGE_KEYS.FLOATING_MENU_ENABLED] !== false;
        callback(list, enabled);
      });
    });
  }

  // Initial load is handled via loadData() later in the script

  /** Resolve chat input element and provider name for current page from known provider selectors. Returns { element, providerName } or null. */
  function getChatInputFromProviders() {
    const href = window.location.href;

    for (let i = 0; i < effectiveProviderList.length; i++) {
      const p = effectiveProviderList[i];
      if (urlMatchesPattern(href, p.pattern) && p.element_selector) {
        let el = document.querySelector(p.element_selector);
        if (!el) el = querySelectorShadow(p.element_selector);
        if (el && isEditable(el)) return { element: el, providerName: p.name || null };
      }
    }
    return null;
  }

  /** Selectors for providers matching this page (for background paste); deduped, same order as effectiveProviderList. */
  function getProviderSelectorsForHref(href) {
    const selectors = [];
    const seen = new Set();
    for (let i = 0; i < effectiveProviderList.length; i++) {
      const p = effectiveProviderList[i];
      if (!p || !p.element_selector) continue;
      if (!urlMatchesPattern(href, p.pattern)) continue;
      const sel = String(p.element_selector);
      if (seen.has(sel)) continue;
      seen.add(sel);
      selectors.push(sel);
    }
    return selectors;
  }

  /**
   * When false, background paste uses the main frame only (one executeScript) — matches typical ChatGPT-style pages.
   * When true, also try last-focused subframe + allFrames (shell pages with an embedded composer).
   */
  function hrefNeedsCrossFramePasteScan(href) {
    const h = typeof href === 'string' ? href : '';
    let matched = false;
    for (let i = 0; i < effectiveProviderList.length; i++) {
      const p = effectiveProviderList[i];
      if (!p || !urlMatchesPattern(h, p.pattern)) continue;
      matched = true;
      const iup = Array.isArray(p.iframe_url_patterns) ? p.iframe_url_patterns : [];
      if (p.iframe_embed_support === true && iup.length > 0) return true;
    }
    if (!matched) return true;
    return false;
  }

  function isInsideFloatingRoot(el) {
    try {
      return !!(el && el.closest && el.closest('#' + ROOT_ID));
    } catch (_) {
      return false;
    }
  }

  /**
   * Provider display name from URL patterns only (analytics when chat is in another frame / no DOM match).
   * Same list order and pattern rules as getChatInputFromProviders.
   * @param {string} href
   * @returns {string|null}
   */
  function inferProviderNameFromHref(href) {
    const h = typeof href === 'string' ? href : '';
    for (let i = 0; i < effectiveProviderList.length; i++) {
      const p = effectiveProviderList[i];
      if (p.element_selector && p.name && urlMatchesPattern(h, p.pattern)) {
        return p.name;
      }
    }
    return null;
  }

  /** @param {{ target?: Element, provider?: string|null }|null} resolved */
  function buildFloatUiUseHereEventData(resolved) {
    const eventData = { source: 'float-ui' };
    if (resolved && resolved.provider) {
      eventData.provider = resolved.provider;
    } else {
      const inferred = inferProviderNameFromHref(window.location.href);
      if (inferred) eventData.provider = inferred;
    }
    return eventData;
  }

  function isEditable(el) {
    if (!el || !el.tagName) return false;
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return true;
    return el.isContentEditable === true;
  }

  /** Same paste logic as context-menu-content: supports input, textarea, contentEditable. For contentEditable, focus and place caret at end, then insert (with beforeinput fallback for Lexical/ProseMirror-style editors). */
  function pasteIntoElement(el, text) {
    if (!el || text == null) return false;
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, start);
      const after = el.value.slice(end);
      el.value = before + text + after;
      el.selectionStart = el.selectionEnd = start + text.length;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    if (el.isContentEditable) {
      if (typeof globalThis.plcInsertPlainIntoContentEditable === 'function') {
        return globalThis.plcInsertPlainIntoContentEditable(el, text);
      }
      el.focus();
      try {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
        const inserted = document.execCommand('insertText', false, text);
        if (!inserted) {
          el.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: text, bubbles: true, cancelable: true }));
          el.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } catch (_) {
        document.execCommand('insertText', false, text);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return true;
    }
    return false;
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
    let startNode = null, startOffset = 0;
    let endNode = null, endOffset = 0;

    while ((node = textWalker.nextNode())) {
      const text = node.nodeValue || '';
      const len = text.length;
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
      if (endNode) {
        range.setEnd(endNode, endOffset);
      } else {
        range.setEnd(startNode, startNode.nodeValue.length);
      }
      sel.addRange(range);
      return true;
    }

    range.selectNodeContents(el);
    range.collapse(false);
    sel.addRange(range);
    return true;
  }

  function pasteIntoElementWithSelection(el, text, relStart, relEnd) {
    if (!el || text == null) return false;

    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, start);
      const after = el.value.slice(end);
      el.value = before + text + after;
      el.selectionStart = start + relStart;
      el.selectionEnd = start + relEnd;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    if (el.isContentEditable) {
      const priorLen = (el.textContent || '').length;
      if (typeof globalThis.plcInsertPlainIntoContentEditable === 'function') {
        globalThis.plcInsertPlainIntoContentEditable(el, text);
      } else {
        el.focus();
        try {
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('insertText', false, text);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        } catch (_) {
          document.execCommand('insertText', false, text);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      setSelectionInContentEditable(el, priorLen + relStart, priorLen + relEnd);
      return true;
    }
    return false;
  }

  /** Extract {{variableName}} placeholders; return unique names in order of first appearance. */
  function extractVariables(content) {
    const re = /\{\{([^}]+)\}\}/g;
    const seen = new Set();
    const list = [];
    let m;
    while ((m = re.exec(content)) !== null) {
      const name = m[1].trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }
    return list;
  }

  /** Replace {{name}} with values[name] in content. */
  function replaceVariables(content, values) {
    return content.replace(/\{\{([^}]+)\}\}/g, (_, name) => {
      const key = name.trim();
      return key in values ? String(values[key]) : '{{' + name + '}}';
    });
  }

  function getVariablePlaceholderText(variableName) {
    if (variablePlaceholderMode === 'custom') {
      const t = (variablePlaceholderCustomText || '').trim();
      if (!t) return variableName;
      return t.replace(/\{\{var\}\}/gi, variableName);
    }
    return variableName;
  }

  function prepareAutoFocusInsertion(content) {
    const re = /\{\{([^}]+)\}\}/g;
    let match;
    let output = '';
    let lastIndex = 0;
    let firstStart = -1;
    let firstEnd = -1;

    while ((match = re.exec(content)) !== null) {
      output += content.slice(lastIndex, match.index);
      const varName = match[1].trim();
      const placeholder = '{{' + getVariablePlaceholderText(varName) + '}}';
      if (firstStart === -1) {
        firstStart = output.length;
        firstEnd = firstStart + placeholder.length;
      }
      output += placeholder;
      lastIndex = re.lastIndex;
    }
    output += content.slice(lastIndex);
    if (firstStart === -1) {
      firstStart = output.length;
      firstEnd = output.length;
    }
    return { text: output, relStart: firstStart, relEnd: firstEnd };
  }

  /** Show modal to collect variable values, then call onDone(values). */
  function showVariableModal(variables, onDone) {
    const overlay = document.createElement('div');
    overlay.setAttribute('data-plc-internal-ui', '1');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:2147483647;font-family:system-ui,sans-serif;';
    const box = document.createElement('div');
    box.style.cssText = 'background:#fff;border-radius:8px;padding:20px;max-width:400px;width:90%;box-shadow:0 4px 20px rgba(0,0,0,0.2);';
    box.innerHTML = '<p style="margin:0 0 16px 0;font-size:14px;">Fill in the values for this prompt:</p>';
    const form = document.createElement('form');
    form.style.cssText = 'display:flex;flex-direction:column;gap:12px;';
    const inputs = {};
    variables.forEach((v) => {
      const label = document.createElement('label');
      label.textContent = v.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
      label.style.cssText = 'font-size:13px;font-weight:600;';
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = getVariablePlaceholderText(v);
      input.style.cssText = 'padding:8px 10px;border:1px solid #ccc;border-radius:6px;font-size:14px;';
      inputs[v] = input;
      form.appendChild(label);
      form.appendChild(input);
    });
    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:8px;';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.style.cssText = 'padding:8px 16px;border:1px solid #ccc;background:#f5f5f5;border-radius:6px;cursor:pointer;font-size:14px;';
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = 'Insert';
    submit.style.cssText = 'padding:8px 16px;border:none;background:#1976d2;color:#fff;border-radius:6px;cursor:pointer;font-size:14px;';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const values = {};
      variables.forEach((v) => { values[v] = (inputs[v].value || '').trim(); });
      overlay.remove();
      onDone(values);
    });
    cancel.addEventListener('click', () => overlay.remove());
    btnRow.appendChild(cancel);
    btnRow.appendChild(submit);
    form.appendChild(btnRow);
    box.appendChild(form);
    overlay.appendChild(box);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    if (variables.length > 0 && inputs[variables[0]]) inputs[variables[0]].focus();
  }

  /**
   * Paste content into target, or when target is null inject via background into the correct frame (iframes).
   * If content has {{vars}}, show variable modal first.
   * @param {HTMLElement|null} target
   */
  function pasteWithVariables(target, content, onSuccess) {
    const raw = content || '';
    const vars = extractVariables(raw);

    function closeAfter() {
      if (panelRef) panelRef.classList.add('hidden');
      if (syncPanelOpenStateRef) syncPanelOpenStateRef();
      if (onSuccess) onSuccess();
    }

    function maybeStripTargetAttr(el) {
      if (el && el.hasAttribute && el.hasAttribute('data-prompt-lib-target')) el.removeAttribute('data-prompt-lib-target');
    }

    function pasteCrossFrame(finalText, prep) {
      safeExtension(() => {
        if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
          navigator.clipboard.writeText(prep != null ? prep.text : finalText).catch(() => {});
          closeAfter();
          return;
        }
        chrome.runtime.sendMessage(
          {
            type: 'FLOATING_USE_HERE_PASTE',
            text: prep != null ? prep.text : finalText,
            relStart: prep != null ? prep.relStart : undefined,
            relEnd: prep != null ? prep.relEnd : undefined,
            providerSelectors: getProviderSelectorsForHref(window.location.href),
            scanAllFrames: hrefNeedsCrossFramePasteScan(window.location.href),
          },
          (resp) => {
            const le = chrome.runtime.lastError;
            if (le || !resp?.ok) {
              navigator.clipboard.writeText(prep != null ? prep.text : finalText).catch(() => {});
            }
            closeAfter();
          },
        );
      });
    }

    if (vars.length > 0) {
      if (variableUsageMode === 'modal') {
        showVariableModal(vars, (values) => {
          const text = replaceVariables(raw, values);
          if (target) {
            if (pasteIntoElement(target, text)) {
              maybeStripTargetAttr(target);
              closeAfter();
            } else {
              navigator.clipboard.writeText(text).catch(() => {});
              closeAfter();
            }
          } else {
            pasteCrossFrame(text, null);
          }
        });
      } else {
        const prep = prepareAutoFocusInsertion(raw);
        if (target) {
          if (pasteIntoElementWithSelection(target, prep.text, prep.relStart, prep.relEnd)) {
            maybeStripTargetAttr(target);
            closeAfter();
          } else {
            navigator.clipboard.writeText(prep.text).catch(() => {});
            closeAfter();
          }
        } else {
          pasteCrossFrame(prep.text, prep);
        }
      }
    } else if (target) {
      if (pasteIntoElement(target, raw)) {
        maybeStripTargetAttr(target);
        closeAfter();
      } else {
        navigator.clipboard.writeText(raw).catch(() => {});
        closeAfter();
      }
    } else {
      pasteCrossFrame(raw, null);
    }
  }

  /** Target for "Use here": prefer focused editable, then right-clicked target, then known provider chat input selectors. Returns { target, provider } (provider is null when not from a known provider). */
  function getPasteTarget() {
    const active = document.activeElement;
    if (active && isEditable(active) && !isInsideFloatingRoot(active)) return { target: active, provider: null };
    const withTarget = document.querySelector('[data-prompt-lib-target]');
    if (withTarget && isEditable(withTarget) && !isInsideFloatingRoot(withTarget)) return { target: withTarget, provider: null };
    const fromProvider = getChatInputFromProviders();
    if (fromProvider) return { target: fromProvider.element, provider: fromProvider.providerName };
    return null;
  }

  const HOVER_PREVIEW_MAX = 200;
  function buildHoverTitle(p) {
    const lines = [];
    lines.push((p.title || 'Untitled').trim());
    const desc = (p.description || '').trim();
    if (desc) lines.push('Description: ' + (desc.length > HOVER_PREVIEW_MAX ? desc.slice(0, HOVER_PREVIEW_MAX) + '…' : desc));
    const tags = Array.isArray(p.tags) ? p.tags.filter(Boolean) : [];
    if (tags.length) lines.push('Tags: ' + tags.join(', '));
    const content = (p.content || '').trim().replace(/\s+/g, ' ');
    if (content) lines.push('Prompt: ' + (content.length > HOVER_PREVIEW_MAX ? content.slice(0, HOVER_PREVIEW_MAX) + '…' : content));
    return lines.join('\n');
  }

  function buildSkillHoverTitle(skill) {
    const lines = [];
    lines.push((skill.title || 'Untitled').trim());
    const desc = (skill.description || '').trim();
    if (desc) lines.push('Description: ' + (desc.length > HOVER_PREVIEW_MAX ? desc.slice(0, HOVER_PREVIEW_MAX) + '…' : desc));
    const tags = Array.isArray(skill.tags) ? skill.tags.filter(Boolean) : [];
    if (tags.length) lines.push('Tags: ' + tags.join(', '));
    const content = (skill.content || '').trim().replace(/\s+/g, ' ');
    if (content) lines.push('Skill: ' + (content.length > HOVER_PREVIEW_MAX ? content.slice(0, HOVER_PREVIEW_MAX) + '…' : content));
    return lines.join('\n');
  }

  function getThemeResolved(theme) {
    if (theme === 'dark' || theme === 'light') return theme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function injectPresetBlocks() {
    let blocks = '';
    for (const [preset, vars] of Object.entries(PRESET_VARS)) {
      blocks += `#${ROOT_ID}[data-theme-preset="${preset}"] { ${vars.light} font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; box-sizing: border-box; }`;
      blocks += `#${ROOT_ID}[data-theme-preset="${preset}"][data-theme="dark"] { ${vars.dark} }`;
    }
    return blocks;
  }

  function injectCustomThemeStyle(customLight, customDark) {
    const toCss = (v) => Object.entries(v).map(([k, val]) => k === '--surface' ? `--bg-alt: ${val};` : `${k}: ${val};`).join(' ');
    const lightVars = { '--bg': '#fff', '--bg-alt': '#f5f5f5', '--border': '#e0e0e0', '--text': '#1a1a1a', '--text-muted': '#666', '--primary': '#1976d2', '--primary-hover': '#1565c0', '--radius': '6px', '--shadow': '0 2px 8px rgba(0,0,0,0.12)', ...customLight };
    const darkVars = { '--bg': '#1e1e1e', '--bg-alt': '#2d2d2d', '--border': '#404040', '--text': '#e8e8e8', '--text-muted': '#a0a0a0', '--primary': '#42a5f5', '--primary-hover': '#64b5f6', '--shadow': '0 2px 12px rgba(0,0,0,0.4)', ...customDark };
    let el = document.getElementById('plc-floating-custom-theme');
    if (!el) { el = document.createElement('style'); el.id = 'plc-floating-custom-theme'; document.head.appendChild(el); }
    el.textContent = `#${ROOT_ID}[data-theme-preset="custom"] { ${toCss(lightVars)} } #${ROOT_ID}[data-theme-preset="custom"][data-theme="dark"] { ${toCss(darkVars)} }`;
  }

  function removeCustomThemeStyle() {
    const el = document.getElementById('plc-floating-custom-theme');
    if (el) el.remove();
  }

  function injectStyles(theme) {
    if (document.getElementById('plc-floating-styles')) return;
    const style = document.createElement('style');
    style.id = 'plc-floating-styles';
    style.textContent = `
      #${ROOT_ID} { --bg: #fff; --bg-alt: #f5f5f5; --border: #e0e0e0; --text: #1a1a1a; --text-muted: #666; --primary: #1976d2; --primary-hover: #1565c0; --radius: 6px; --shadow: 0 2px 8px rgba(0,0,0,0.12); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; box-sizing: border-box; }
      #${ROOT_ID}[data-theme="dark"] { --bg: #1e1e1e; --bg-alt: #2d2d2d; --border: #404040; --text: #e8e8e8; --text-muted: #a0a0a0; --primary: #42a5f5; --primary-hover: #64b5f6; --shadow: 0 2px 12px rgba(0,0,0,0.4); }
      ${injectPresetBlocks()}
      #${ROOT_ID} * { box-sizing: border-box; }
      #${ROOT_ID} .plc-fab-wrap { position: fixed; z-index: 2147483646; display: flex; flex-direction: column; align-items: center; }
      #${ROOT_ID} .plc-fab-toolbar { display: flex; align-items: center; gap: 4px; margin-top: 6px; padding: 4px 6px; background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow); opacity: 0; pointer-events: none; transition: opacity 0.15s ease; }
      #${ROOT_ID} .plc-fab-wrap:hover .plc-fab-toolbar { opacity: 1; pointer-events: auto; }
      #${ROOT_ID}.plc-panel-open .plc-fab-toolbar { opacity: 0; pointer-events: none; }
      #${ROOT_ID}.plc-panel-open .plc-fab-wrap:hover .plc-fab-toolbar { opacity: 0; pointer-events: none; }
      #${ROOT_ID} .plc-fab-wrap.plc-toolbar-hidden .plc-fab-toolbar { display: none !important; }
      #${ROOT_ID} .plc-fab-toolbar .plc-toolbar-btn-hidden { display: none !important; }
      #${ROOT_ID} .plc-fab-toolbar-btn { width: 28px; height: 28px; padding: 0; border: none; border-radius: 50%; background: transparent; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: color 0.15s, background 0.15s; }
      #${ROOT_ID} .plc-fab-toolbar-btn:hover { color: var(--primary); background: var(--bg-alt); }
      #${ROOT_ID} .plc-fab-toolbar-btn svg { width: 16px; height: 16px; display: block; }
      #${ROOT_ID} .plc-fab { width: 36px; height: 36px; border-radius: 50%; border: none; padding: 0; background: var(--bg); cursor: grab; box-shadow: 0 2px 12px rgba(0,0,0,0.15); display: flex; align-items: center; justify-content: center; transition: transform 0.2s, box-shadow 0.2s; overflow: hidden; }
      #${ROOT_ID} .plc-fab:active { cursor: grabbing; }
      #${ROOT_ID} .plc-fab-wrap:hover .plc-fab { transform: scale(1.05); box-shadow: 0 4px 16px rgba(0,0,0,0.2); }
      #${ROOT_ID}[data-theme="dark"] .plc-fab { background: var(--bg); box-shadow: 0 2px 12px rgba(0,0,0,0.4); }
      #${ROOT_ID}[data-theme="dark"] .plc-fab-wrap:hover .plc-fab { box-shadow: 0 4px 16px rgba(0,0,0,0.5); }
      #${ROOT_ID} .plc-fab img { width: 34px; height: 34px; display: block; pointer-events: none; border-radius: 50%; object-fit: cover; }
      #${ROOT_ID} .plc-fab .plc-fab-icon-dark { display: none; }
      #${ROOT_ID}[data-theme="dark"] .plc-fab .plc-fab-icon-light { display: none; }
      #${ROOT_ID}[data-theme="dark"] .plc-fab .plc-fab-icon-dark { display: block; }
      #${ROOT_ID} .plc-panel { position: fixed; width: 380px; max-height: 70vh; background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow); z-index: 2147483645; display: flex; flex-direction: column; overflow: hidden; }
      #${ROOT_ID} .plc-panel.hidden { display: none; }
      #${ROOT_ID} .plc-panel-header { padding: 10px 12px; border-bottom: 1px solid var(--border); font-weight: 600; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      #${ROOT_ID} .plc-panel-header-title { flex: 1; min-width: 0; }
      #${ROOT_ID} .plc-panel-settings-btn { padding: 4px; border: none; background: transparent; color: var(--text-muted); cursor: pointer; border-radius: 4px; display: flex; align-items: center; justify-content: center; }
      #${ROOT_ID} .plc-panel-settings-btn:hover { color: var(--text); background: var(--bg-alt); }
      #${ROOT_ID} .plc-panel-settings-btn svg { width: 18px; height: 18px; display: block; }
      #${ROOT_ID} .plc-panel-favourites-btn { padding: 4px; border: none; background: transparent; color: var(--text-muted); cursor: pointer; border-radius: 4px; display: flex; align-items: center; justify-content: center; }
      #${ROOT_ID} .plc-panel-favourites-btn:hover { color: var(--text); background: var(--bg-alt); }
      #${ROOT_ID} .plc-panel-favourites-btn.active { color: var(--primary); }
      #${ROOT_ID} .plc-panel-favourites-btn svg { width: 18px; height: 18px; display: block; }
      #${ROOT_ID} .plc-panel-star-btn { padding: 4px; min-width: 28px; display: inline-flex; align-items: center; justify-content: center; color: var(--text-muted); }
      #${ROOT_ID} .plc-panel-star-btn svg { width: 16px; height: 16px; }
      #${ROOT_ID} .plc-panel-star-btn:hover { color: var(--primary); }
      #${ROOT_ID} .plc-panel-star-btn.is-favourite { color: #f59e0b; }
      #${ROOT_ID} .plc-panel-search { margin: 8px 12px; padding: 8px 10px; border: 1px solid var(--border); border-radius: 4px; background: var(--bg-alt); color: var(--text); width: calc(100% - 24px); font-size: 13px; }
      #${ROOT_ID} .plc-panel-tag-filter { margin: 0 12px 8px; padding: 6px 8px; border: 1px solid var(--border); border-radius: 4px; background: var(--bg-alt); color: var(--text); font-size: 12px; width: calc(100% - 24px); }
      #${ROOT_ID} .plc-panel-list { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 0 8px 8px; min-height: 120px; display: flex; flex-direction: column; gap: 4px; }
      #${ROOT_ID} .plc-panel-list.view-card { gap: 8px; }
      #${ROOT_ID} .plc-panel-list.view-card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-content: start; min-width: 0; }
      #${ROOT_ID} .plc-panel-list.view-card-grid .plc-panel-item { min-width: 0; overflow: visible; }
      #${ROOT_ID} .plc-panel-list.view-card .plc-panel-item, #${ROOT_ID} .plc-panel-list.view-card-grid .plc-panel-item { flex-direction: column; align-items: stretch; padding: 10px 12px; }
      #${ROOT_ID} .plc-panel-list.view-card .plc-panel-item-actions, #${ROOT_ID} .plc-panel-list.view-card-grid .plc-panel-item-actions { justify-content: flex-end; }
      #${ROOT_ID} .plc-panel-show-more-wrap { padding: 8px 0; text-align: center; grid-column: 1 / -1; }
      #${ROOT_ID} .plc-panel-show-more { background: none; border: none; color: var(--primary); cursor: pointer; font-size: 12px; text-decoration: underline; padding: 0; }
      #${ROOT_ID} .plc-panel-show-more:hover { color: var(--primary-hover); }
      #${ROOT_ID} .plc-panel-list-wrap { display: flex; flex-direction: column; flex: 1; min-height: 0; }
      #${ROOT_ID} .plc-panel-list-wrap[hidden] { display: none !important; }
      #${ROOT_ID} .plc-panel-detail { display: flex; flex-direction: column; flex: 1; min-height: 0; padding: 10px 12px 0; }
      #${ROOT_ID} .plc-panel-detail[hidden] { display: none !important; }
      #${ROOT_ID} .plc-panel-detail-back { align-self: flex-start; margin-bottom: 8px; flex-shrink: 0; }
      #${ROOT_ID} .plc-panel-detail-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; padding-bottom: 10px; }
      #${ROOT_ID} .plc-panel-detail-title { margin: 0 0 8px 0; font-size: 14px; font-weight: 600; color: var(--text); }
      #${ROOT_ID} .plc-panel-detail-meta { margin-bottom: 8px; }
      #${ROOT_ID} .plc-panel-detail-field { margin-bottom: 8px; }
      #${ROOT_ID} .plc-panel-detail-field-label { display: block; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.02em; color: var(--text-muted); margin-bottom: 2px; }
      #${ROOT_ID} .plc-panel-detail-field-value { margin: 0; font-size: 12px; line-height: 1.4; color: var(--text); }
      #${ROOT_ID} .plc-panel-detail-tags { display: flex; flex-wrap: wrap; gap: 4px; }
      #${ROOT_ID} .plc-panel-detail-content { padding: 10px; background: var(--bg-alt); border: 1px solid var(--border); border-radius: 4px; font-size: 12px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; color: var(--text); margin-bottom: 10px; min-height: 60px; }
      #${ROOT_ID} .plc-panel-detail-actions { flex-shrink: 0; display: flex; gap: 8px; justify-content: flex-end; }
      #${ROOT_ID} .plc-panel-item { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 4px; margin-bottom: 0; background: var(--bg-alt); border: 1px solid transparent; cursor: pointer; }
      #${ROOT_ID} .plc-panel-item:hover { border-color: var(--primary); }
      #${ROOT_ID} .plc-panel-item-main { display: flex; flex-direction: column; flex: 1; min-width: 0; gap: 2px; }
      #${ROOT_ID} .plc-panel-list.view-card .plc-panel-item-main { flex-direction: row; align-items: center; gap: 6px; }
      #${ROOT_ID} .plc-panel-item-title-row { display: flex; align-items: center; flex: 1; min-width: 0; }
      #${ROOT_ID} .plc-panel-item-tags-row { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
      #${ROOT_ID} .plc-panel-item-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: normal; font-size: 13px; line-height: 1.3; display: block; }
      #${ROOT_ID} .plc-panel-item-actions { display: flex; gap: 4px; flex-shrink: 0; }
      #${ROOT_ID} .plc-btn { padding: 3px 8px; border-radius: 4px; border: 1px solid var(--border); background: var(--bg); color: var(--text); cursor: pointer; font-size: 11px; }
      #${ROOT_ID} .plc-panel-item-actions .plc-btn { padding: 2px 6px; font-size: 11px; }
      #${ROOT_ID} .plc-btn-icon { padding: 0; width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
      #${ROOT_ID} .plc-btn-icon svg { width: 13px; height: 13px; pointer-events: none; }
      #${ROOT_ID} .plc-btn:hover { background: var(--border); color: var(--text); }
      #${ROOT_ID} .plc-btn:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
      #${ROOT_ID} .plc-btn-primary { background: var(--primary); color: #fff; border-color: var(--primary); }
      #${ROOT_ID} .plc-btn-primary:hover { background: var(--primary-hover); color: #fff; }
      #${ROOT_ID} .plc-btn-primary:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; color: #fff; }
      #${ROOT_ID} .plc-btn-primary:active { background: var(--primary-hover); color: #fff; }
      #${ROOT_ID} .plc-panel-footer { padding: 8px 12px; border-top: 1px solid var(--border); flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
      #${ROOT_ID} .plc-panel-footer-actions { width: 100%; display: flex; justify-content: flex-start; }
      #${ROOT_ID} .plc-panel-view-dots { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; }
      #${ROOT_ID} .plc-panel-view-dot { width: 8px; height: 8px; border: none; border-radius: 999px; padding: 0; background: var(--border); cursor: pointer; transition: background 0.15s ease, transform 0.15s ease; }
      #${ROOT_ID} .plc-panel-view-dot:hover { background: var(--text-muted); }
      #${ROOT_ID} .plc-panel-view-dot.is-active { background: var(--primary); transform: scale(1.15); }
      #${ROOT_ID} .plc-tag-pill { display: inline-block; padding: 2px 6px; border-radius: 999px; font-size: 10px; margin-left: 4px; }
      #${ROOT_ID} .plc-panel-item .plc-tag-pill { padding: 1px 5px; font-size: 9px; }
      #${ROOT_ID} .plc-empty { padding: 20px; text-align: center; color: var(--text-muted); font-size: 12px; }
      body.plc-fab-dragging { user-select: none; -webkit-user-select: none; cursor: grabbing; }
    `;
    document.head.appendChild(style);
  }

  function buildUI() {
    let root = document.getElementById(ROOT_ID);
    if (root) return root;

    root = document.createElement('div');
    root.id = ROOT_ID;
    root.setAttribute('data-theme-preset', DEFAULT_THEME_PRESET);
    root.setAttribute('data-theme', getThemeResolved(null));

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'plc-fab';
    fab.setAttribute('aria-label', 'Open prompt library');
    fab.title = 'Open prompt library';
    const iconLight = document.createElement('img');
    safeExtension(() => { iconLight.src = chrome.runtime.getURL('icons/icon32.png'); });
    iconLight.alt = '';
    iconLight.className = 'plc-fab-icon-light';
    iconLight.width = 32;
    iconLight.height = 32;
    const iconDark = document.createElement('img');
    safeExtension(() => { iconDark.src = chrome.runtime.getURL('icons/icon32_dm.png'); });
    iconDark.alt = '';
    iconDark.className = 'plc-fab-icon-dark';
    iconDark.width = 32;
    iconDark.height = 32;
    fab.appendChild(iconLight);
    fab.appendChild(iconDark);

    function applyFabIcon(customLight, customDark) {
      const lightUrl = typeof customLight === 'string' && customLight.trim() ? customLight.trim() : null;
      const darkUrl = typeof customDark === 'string' && customDark.trim() ? customDark.trim() : null;
      if (lightUrl) {
        iconLight.src = lightUrl;
        iconLight.onerror = () => { safeExtension(() => { iconLight.src = chrome.runtime.getURL('icons/icon32.png'); }); };
      } else {
        safeExtension(() => { iconLight.src = chrome.runtime.getURL('icons/icon32.png'); });
        iconLight.onerror = null;
      }
      if (darkUrl) {
        iconDark.src = darkUrl;
        iconDark.onerror = () => { safeExtension(() => { iconDark.src = chrome.runtime.getURL('icons/icon32_dm.png'); }); };
      } else {
        safeExtension(() => { iconDark.src = chrome.runtime.getURL('icons/icon32_dm.png'); });
        iconDark.onerror = null;
      }
    }

    const fabWrap = document.createElement('div');
    fabWrap.className = 'plc-fab-wrap';
    const toolbar = document.createElement('div');
    toolbar.className = 'plc-fab-toolbar';
    toolbar.setAttribute('aria-label', 'Quick actions');
    const addToolbarBtn = document.createElement('button');
    addToolbarBtn.type = 'button';
    addToolbarBtn.className = 'plc-fab-toolbar-btn';
    addToolbarBtn.setAttribute('aria-label', 'Add');
    addToolbarBtn.title = 'Add';
    addToolbarBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    const searchToolbarBtn = document.createElement('button');
    searchToolbarBtn.type = 'button';
    searchToolbarBtn.className = 'plc-fab-toolbar-btn';
    searchToolbarBtn.setAttribute('aria-label', 'Search prompts');
    searchToolbarBtn.title = 'Search';
    searchToolbarBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
    const settingsToolbarBtn = document.createElement('button');
    settingsToolbarBtn.type = 'button';
    settingsToolbarBtn.className = 'plc-fab-toolbar-btn';
    settingsToolbarBtn.setAttribute('aria-label', 'Open settings');
    settingsToolbarBtn.title = 'Settings';
    settingsToolbarBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51 2 2 0 0 1 4 0 1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
    toolbar.appendChild(addToolbarBtn);
    toolbar.appendChild(searchToolbarBtn);
    toolbar.appendChild(settingsToolbarBtn);
    fabWrap.appendChild(fab);
    fabWrap.appendChild(toolbar);

    const panel = document.createElement('div');
    panel.className = 'plc-panel hidden';
    panelRef = panel;

    const header = document.createElement('div');
    header.className = 'plc-panel-header';
    const headerTitle = document.createElement('span');
    headerTitle.className = 'plc-panel-header-title';
    headerTitle.textContent = 'AI Codex';
    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = 'plc-panel-settings-btn';
    settingsBtn.setAttribute('aria-label', 'Open settings');
    settingsBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51 2 2 0 0 1 4 0 1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
    const favouritesBtn = document.createElement('button');
    favouritesBtn.type = 'button';
    favouritesBtn.className = 'plc-panel-favourites-btn';
    favouritesBtn.setAttribute('aria-label', 'Show favourites');
    favouritesBtn.title = 'Favourites';
    favouritesBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
    header.appendChild(headerTitle);
    header.appendChild(favouritesBtn);
    header.appendChild(settingsBtn);

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'plc-panel-search';
    search.placeholder = 'Search…';
    search.setAttribute('aria-label', 'Search prompts');
    search.title = 'Search by title, content or tags';

    const tagFilter = document.createElement('select');
    tagFilter.className = 'plc-panel-tag-filter';
    tagFilter.setAttribute('aria-label', 'Filter by tag');
    tagFilter.title = 'Filter list by tag';

    const list = document.createElement('div');
    list.className = 'plc-panel-list';

    const footer = document.createElement('div');
    footer.className = 'plc-panel-footer';
    const footerActions = document.createElement('div');
    footerActions.className = 'plc-panel-footer-actions';
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'plc-btn plc-btn-primary';
    addBtn.textContent = '+ Add';
    addBtn.title = 'Add';
    addBtn.setAttribute('aria-label', 'Add');
    footerActions.appendChild(addBtn);
    const viewDots = document.createElement('div');
    viewDots.className = 'plc-panel-view-dots';
    viewDots.setAttribute('role', 'tablist');
    viewDots.setAttribute('aria-label', 'Switch between prompts and skills');
    const promptsDot = document.createElement('button');
    promptsDot.type = 'button';
    promptsDot.className = 'plc-panel-view-dot is-active';
    promptsDot.setAttribute('role', 'tab');
    promptsDot.setAttribute('aria-selected', 'true');
    promptsDot.setAttribute('aria-label', 'Show prompts');
    promptsDot.title = 'Prompts';
    const skillsDot = document.createElement('button');
    skillsDot.type = 'button';
    skillsDot.className = 'plc-panel-view-dot';
    skillsDot.setAttribute('role', 'tab');
    skillsDot.setAttribute('aria-selected', 'false');
    skillsDot.setAttribute('aria-label', 'Show skills');
    skillsDot.title = 'Skills';
    viewDots.appendChild(promptsDot);
    viewDots.appendChild(skillsDot);
    footer.appendChild(footerActions);
    footer.appendChild(viewDots);

    const listWrap = document.createElement('div');
    listWrap.className = 'plc-panel-list-wrap';
    listWrap.appendChild(search);
    listWrap.appendChild(tagFilter);
    listWrap.appendChild(list);
    listWrap.appendChild(footer);

    const detailWrap = document.createElement('div');
    detailWrap.className = 'plc-panel-detail';
    detailWrap.setAttribute('hidden', '');
    const detailBack = document.createElement('button');
    detailBack.type = 'button';
    detailBack.className = 'plc-btn plc-panel-detail-back';
    detailBack.textContent = '← Back';
    detailBack.title = 'Back to list';
    detailBack.setAttribute('aria-label', 'Back to list');
    const detailTitle = document.createElement('h2');
    detailTitle.className = 'plc-panel-detail-title';
    const detailMeta = document.createElement('div');
    detailMeta.className = 'plc-panel-detail-meta';
    const detailDescriptionWrap = document.createElement('div');
    detailDescriptionWrap.className = 'plc-panel-detail-field';
    const detailDescriptionLabel = document.createElement('span');
    detailDescriptionLabel.className = 'plc-panel-detail-field-label';
    detailDescriptionLabel.textContent = 'Description';
    const detailDescription = document.createElement('p');
    detailDescription.className = 'plc-panel-detail-field-value';
    detailDescriptionWrap.appendChild(detailDescriptionLabel);
    detailDescriptionWrap.appendChild(detailDescription);
    const detailTagsWrap = document.createElement('div');
    detailTagsWrap.className = 'plc-panel-detail-field';
    const detailTagsLabel = document.createElement('span');
    detailTagsLabel.className = 'plc-panel-detail-field-label';
    detailTagsLabel.textContent = 'Tags';
    const detailTags = document.createElement('div');
    detailTags.className = 'plc-panel-detail-tags';
    detailTagsWrap.appendChild(detailTagsLabel);
    detailTagsWrap.appendChild(detailTags);
    const detailContentWrap = document.createElement('div');
    detailContentWrap.className = 'plc-panel-detail-field';
    const detailContentLabel = document.createElement('span');
    detailContentLabel.className = 'plc-panel-detail-field-label';
    detailContentLabel.textContent = 'Prompt';
    const detailContent = document.createElement('div');
    detailContent.className = 'plc-panel-detail-content';
    detailContent.setAttribute('role', 'document');
    detailContentWrap.appendChild(detailContentLabel);
    detailContentWrap.appendChild(detailContent);
    const detailActions = document.createElement('div');
    detailActions.className = 'plc-panel-detail-actions';
    const detailCopyBtn = document.createElement('button');
    detailCopyBtn.type = 'button';
    detailCopyBtn.className = 'plc-btn plc-btn-icon plc-btn-primary';
    detailCopyBtn.innerHTML = ICON_COPY;
    detailCopyBtn.title = 'Copy prompt to clipboard';
    detailCopyBtn.setAttribute('aria-label', detailCopyBtn.title);
    const detailEditBtn = document.createElement('button');
    detailEditBtn.type = 'button';
    detailEditBtn.className = 'plc-btn plc-btn-icon';
    detailEditBtn.innerHTML = ICON_EDIT;
    detailEditBtn.title = 'Edit this item';
    detailEditBtn.setAttribute('aria-label', detailEditBtn.title);
    const detailUseBtn = document.createElement('button');
    detailUseBtn.type = 'button';
    detailUseBtn.className = 'plc-btn plc-btn-primary';
    detailUseBtn.textContent = 'Use here';
    detailUseBtn.title = 'Paste into focused field';
    detailActions.appendChild(detailCopyBtn);
    detailActions.appendChild(detailEditBtn);
    detailActions.appendChild(detailUseBtn);
    const detailScroll = document.createElement('div');
    detailScroll.className = 'plc-panel-detail-scroll';
    detailMeta.appendChild(detailDescriptionWrap);
    detailMeta.appendChild(detailTagsWrap);
    detailScroll.appendChild(detailTitle);
    detailScroll.appendChild(detailMeta);
    detailScroll.appendChild(detailContentWrap);
    detailScroll.appendChild(detailActions);
    detailWrap.appendChild(detailBack);
    detailWrap.appendChild(detailScroll);

    panel.appendChild(header);
    panel.appendChild(listWrap);
    panel.appendChild(detailWrap);
    root.appendChild(fabWrap);
    root.appendChild(panel);

    let fabPosition = { ...DEFAULT_POS };
    let dragStarted = false;
    let toolbarEnabled = true;

    function syncPanelOpenState() {
      root.classList.toggle('plc-panel-open', !panel.classList.contains('hidden'));
    }
    syncPanelOpenStateRef = syncPanelOpenState;

    function applyPosition(pos) {
      const right = Math.max(0, Math.min(pos.right, window.innerWidth - FAB_SIZE));
      const bottom = Math.max(0, Math.min(pos.bottom, window.innerHeight - FAB_SIZE));
      fabWrap.style.right = right + 'px';
      fabWrap.style.bottom = bottom + 'px';
      panel.style.right = right + 'px';
      const toolbarGap = toolbarEnabled ? TOOLBAR_OFFSET : 0;
      panel.style.bottom = (bottom + FAB_SIZE + toolbarGap + PANEL_GAP) + 'px';
      fabPosition = { right, bottom };
    }

    applyPosition(DEFAULT_POS);
    safeExtension(() => {
      chrome.storage.local.get(STORAGE_KEYS.FLOATING_MENU_POSITION, (res) => {
        const pos = res[STORAGE_KEYS.FLOATING_MENU_POSITION];
        if (pos && typeof pos.right === 'number' && typeof pos.bottom === 'number') applyPosition(pos);
      });
    });

    async function openPanelWithSearch() {
      panel.classList.remove('hidden');
      syncPanelOpenState();
      showAllFloatingMenu = false;
      if (selectedPrompt) hideDetailView();
      await loadData();
      search.value = '';
      renderList();
      requestAnimationFrame(() => { search.focus(); });
    }
    addToolbarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      safeExtension(() => {
        chrome.storage.local.get(STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR, (result) => {
          const surfacePreference = formBehaviorToSurfacePreference(result?.[STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR]);
          chrome.runtime.sendMessage({
            type: 'OPEN_PROMPT_PANEL',
            state: { fromFloatUi: true, chooseType: true, surfacePreference, analyticsSource: 'float-ui' },
          }).catch(() => {});
        });
      });
    });
    searchToolbarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPanelWithSearch();
    });
    settingsToolbarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      safeExtension(() => { chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS_PAGE' }).catch(() => {}); });
    });

    fab.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      dragStarted = false;
      const startX = e.clientX;
      const startY = e.clientY;
      const startRight = fabPosition.right;
      const startBottom = fabPosition.bottom;
      function onMove(e) {
        e.preventDefault();
        const dx = startX - e.clientX;
        const dy = e.clientY - startY; // mouse down -> dy positive; CSS bottom up = screen down, so subtract
        if (!dragStarted && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) dragStarted = true;
        applyPosition({ right: startRight + dx, bottom: startBottom - dy });
      }
      function onUp() {
        document.documentElement.removeEventListener('mousemove', onMove, true);
        document.documentElement.removeEventListener('mouseup', onUp, true);
        document.body.classList.remove('plc-fab-dragging');
        safeExtension(() => { chrome.storage.local.set({ [STORAGE_KEYS.FLOATING_MENU_POSITION]: { ...fabPosition } }); });
      }
      document.body.classList.add('plc-fab-dragging');
      document.documentElement.addEventListener('mousemove', onMove, true);
      document.documentElement.addEventListener('mouseup', onUp, true);
    });

    let allPrompts = [];
    let allSkills = [];
    let tagColors = {};
    let favouriteIds = [];
    let skillFavouriteIds = [];
    let showFavouritesOnly = false;
    let isFirstLoad = true;
    let activeTag = '';
    let floatingMenuPageSize = DEFAULT_PAGE_SIZE;
    let floatingMenuViewMode = DEFAULT_VIEW_MODE;
    let showAllFloatingMenu = false;
    let activeView = 'prompts';
    /** @type {{ id: string, title?: string, content?: string } | null} */
    let selectedPrompt = null;

    function isSkillsView() {
      return activeView === 'skills';
    }

    function getVisibleItems() {
      return isSkillsView() ? allSkills : allPrompts;
    }

    function getItemOutput(item, mode) {
      if (isSkillsView()) {
        return composePromptOutput({ content: '' }, [item], mode);
      }
      return composePromptOutput(item, getAttachedSkillsForPrompt(item, allSkills), mode);
    }

    function updateViewDots() {
      const promptsActive = activeView === 'prompts';
      promptsDot.classList.toggle('is-active', promptsActive);
      promptsDot.setAttribute('aria-selected', String(promptsActive));
      skillsDot.classList.toggle('is-active', !promptsActive);
      skillsDot.setAttribute('aria-selected', String(!promptsActive));
    }

    function updateViewUi() {
      const skillsView = isSkillsView();
      search.setAttribute('aria-label', skillsView ? 'Search skills' : 'Search prompts');
      search.title = skillsView ? 'Search by title, description, content or tags' : 'Search by title, description, content or tags';
      search.placeholder = skillsView ? 'Search skills…' : 'Search…';
      detailContentLabel.textContent = skillsView ? 'Skill' : 'Prompt';
      detailCopyBtn.title = skillsView ? 'Copy skill to clipboard' : 'Copy prompt to clipboard';
      detailCopyBtn.setAttribute('aria-label', detailCopyBtn.title);
      detailEditBtn.title = skillsView ? 'Edit this skill' : 'Edit this prompt';
      detailEditBtn.setAttribute('aria-label', detailEditBtn.title);
      detailUseBtn.textContent = skillsView ? 'Use here' : 'Use here';
      detailUseBtn.title = skillsView ? 'Paste skill into focused field' : 'Paste into focused field';
      updateViewDots();
    }

    function setActiveView(nextView) {
      if (nextView !== 'prompts' && nextView !== 'skills') return;
      activeView = nextView;
      showAllFloatingMenu = false;
      search.value = '';
      tagFilter.value = '';
      activeTag = '';
      if (selectedPrompt) hideDetailView();
      updateViewUi();
      refreshTagFilter();
      renderList();
    }

    function showDetailView(p) {
      if (!p) return;
      selectedPrompt = p;
      detailTitle.textContent = p.title || 'Untitled';
      detailContent.textContent = p.content ?? '';
      detailContentLabel.textContent = isSkillsView() ? 'Skill' : 'Prompt';

      detailDescription.textContent = (p.description || '').trim() || '—';
      detailDescriptionWrap.style.display = '';

      const tags = Array.isArray(p.tags) ? p.tags.filter(Boolean) : [];
      detailTags.innerHTML = '';
      if (tags.length > 0) {
        tags.forEach((t) => {
          const pill = document.createElement('span');
          pill.className = 'plc-tag-pill';
          pill.textContent = t;
          pill.style.background = tagColors[t] || '#6b7280';
          pill.style.color = '#fff';
          detailTags.appendChild(pill);
        });
      } else {
        detailTags.textContent = '—';
      }
      detailTagsWrap.style.display = '';

      listWrap.setAttribute('hidden', '');
      detailWrap.removeAttribute('hidden');
      detailBack.focus();
    }

    function hideDetailView() {
      selectedPrompt = null;
      detailWrap.setAttribute('hidden', '');
      listWrap.removeAttribute('hidden');
      renderList();
    }

    detailBack.addEventListener('click', hideDetailView);
    detailCopyBtn.addEventListener('click', () => {
      if (!selectedPrompt) return;
      navigator.clipboard.writeText(getItemOutput(selectedPrompt, 'copy')).catch(() => {});
      safeExtension(() => { chrome.runtime.sendMessage({ type: 'TRACK_EVENT', name: isSkillsView() ? ANALYTICS_EVENTS.SKILL_COPIED : ANALYTICS_EVENTS.PROMPT_COPIED, data: { source: 'float-ui' } }).catch(() => {}); });
    });
    detailEditBtn.addEventListener('click', () => {
      if (!selectedPrompt) return;
      const skillsView = isSkillsView();
      safeExtension(() => {
        chrome.storage.local.get(STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, (result) => {
          const surfacePreference = formBehaviorToSurfacePreference(result?.[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]);
          chrome.runtime.sendMessage({
            type: 'OPEN_PROMPT_PANEL',
            state: {
              editId: selectedPrompt.id,
              itemType: skillsView ? 'skill' : 'prompt',
              surfacePreference,
              analyticsSource: 'float-ui',
            },
          }).catch(() => {});
        });
      });
    });
    detailUseBtn.addEventListener('click', () => {
      if (!selectedPrompt) return;
      const resolved = getPasteTarget();
      const eventData = buildFloatUiUseHereEventData(resolved);
      safeExtension(() => { chrome.runtime.sendMessage({ type: 'TRACK_EVENT', name: isSkillsView() ? ANALYTICS_EVENTS.SKILL_USED : ANALYTICS_EVENTS.PROMPT_USED, data: eventData }).catch(() => {}); });
      pasteWithVariables(resolved ? resolved.target : null, getItemOutput(selectedPrompt, 'use'), () => {});
    });

    function renderList() {
      const skillsView = isSkillsView();
      let base = getVisibleItems();
      if (showFavouritesOnly) {
        const favSet = new Set(skillsView ? skillFavouriteIds : favouriteIds);
        base = base.filter((p) => favSet.has(p.id));
      }
      const query = (search.value || '').toLowerCase().trim();
      const tag = (tagFilter.value || '').toLowerCase();
      const filtered = base.filter((p) => {
        const matchQuery = !query ||
          (p.title || '').toLowerCase().includes(query) ||
          (p.description || '').toLowerCase().includes(query) ||
          (p.content || '').toLowerCase().includes(query) ||
          (Array.isArray(p.tags) && p.tags.some((t) => String(t).toLowerCase().includes(query)));
        const matchTag = !tag || (Array.isArray(p.tags) && p.tags.map((t) => String(t).toLowerCase()).includes(tag));
        return matchQuery && matchTag;
      });

      list.innerHTML = '';
      list.classList.remove('view-list', 'view-card', 'view-card-grid');
      list.classList.add(floatingMenuViewMode === 'list' ? 'view-list' : floatingMenuViewMode === 'card-grid' ? 'view-card-grid' : 'view-card');

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'plc-empty';
        if (showFavouritesOnly) {
          const count = skillsView ? skillFavouriteIds.length : favouriteIds.length;
          empty.textContent = count === 0
            ? (skillsView ? 'No favourites yet. Star skills to add them here.' : 'No favourites yet. Star prompts to add them here.')
            : 'No favourites match.';
        } else {
          empty.textContent = skillsView
            ? (allSkills.length === 0 ? 'No skills yet. Add one from the extension.' : 'No matches.')
            : (allPrompts.length === 0 ? 'No prompts yet. Add one from the extension.' : 'No matches.');
        }
        list.appendChild(empty);
        return;
      }

      const limit = showAllFloatingMenu ? filtered.length : Math.min(floatingMenuPageSize, filtered.length);
      const toShow = filtered.slice(0, limit);
      const moreCount = filtered.length - limit;

      toShow.forEach((p) => {
        const item = document.createElement('div');
        item.className = 'plc-panel-item';
        item.setAttribute('title', skillsView ? buildSkillHoverTitle(p) : buildHoverTitle(p));
        item.addEventListener('click', (e) => {
          if (e.target.closest('.plc-panel-item-actions')) return;
          showDetailView(p);
        });
        const main = document.createElement('div');
        main.className = 'plc-panel-item-main';
        const titleRow = document.createElement('div');
        titleRow.className = 'plc-panel-item-title-row';
        const title = document.createElement('span');
        title.className = 'plc-panel-item-title';
        title.textContent = p.title || 'Untitled';
        titleRow.appendChild(title);
        main.appendChild(titleRow);
        const actions = document.createElement('div');
        actions.className = 'plc-panel-item-actions';
        const activeFavouriteIds = skillsView ? skillFavouriteIds : favouriteIds;
        const favouriteStorageKey = skillsView ? STORAGE_KEYS.SKILL_FAVOURITES : STORAGE_KEYS.PROMPT_FAVOURITES;
        const isFav = activeFavouriteIds.includes(p.id);
        const starBtn = document.createElement('button');
        starBtn.type = 'button';
        starBtn.className = 'plc-btn plc-panel-star-btn' + (isFav ? ' is-favourite' : '');
        starBtn.setAttribute('aria-label', isFav ? 'Remove from favourites' : 'Add to favourites');
        starBtn.title = isFav ? 'Remove from favourites' : 'Add to favourites';
        starBtn.innerHTML = isFav ? '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
        starBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          safeExtension(() => {
            chrome.storage.local.get(favouriteStorageKey, (result) => {
              const list = Array.isArray(result[favouriteStorageKey]) ? [...result[favouriteStorageKey]] : [];
              const idx = list.indexOf(p.id);
              if (idx === -1) list.push(p.id);
              else list.splice(idx, 1);
              chrome.storage.local.set({ [favouriteStorageKey]: list }, () => {
                if (skillsView) skillFavouriteIds = list;
                else favouriteIds = list;
                renderList();
              });
            });
          });
        });
        actions.appendChild(starBtn);
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'plc-btn plc-btn-icon plc-btn-primary';
        copyBtn.innerHTML = ICON_COPY;
        copyBtn.title = skillsView ? 'Copy skill to clipboard' : 'Copy prompt to clipboard';
        copyBtn.setAttribute('aria-label', copyBtn.title);
        copyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          navigator.clipboard.writeText(getItemOutput(p, 'copy')).catch(() => {});
          safeExtension(() => { chrome.runtime.sendMessage({ type: 'TRACK_EVENT', name: skillsView ? ANALYTICS_EVENTS.SKILL_COPIED : ANALYTICS_EVENTS.PROMPT_COPIED, data: { source: 'float-ui' } }).catch(() => {}); });
        });
        const useBtn = document.createElement('button');
        useBtn.type = 'button';
        useBtn.className = 'plc-btn plc-btn-primary';
        useBtn.textContent = 'Use here';
        useBtn.title = skillsView ? 'Paste skill into focused field' : 'Paste into focused field';
        useBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const resolved = getPasteTarget();
          const eventData = buildFloatUiUseHereEventData(resolved);
          safeExtension(() => { chrome.runtime.sendMessage({ type: 'TRACK_EVENT', name: skillsView ? ANALYTICS_EVENTS.SKILL_USED : ANALYTICS_EVENTS.PROMPT_USED, data: eventData }).catch(() => {}); });
          pasteWithVariables(resolved ? resolved.target : null, getItemOutput(p, 'use'), () => {});
        });
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'plc-btn plc-btn-icon';
        editBtn.innerHTML = ICON_EDIT;
        editBtn.title = skillsView ? 'Edit this skill' : 'Edit this prompt';
        editBtn.setAttribute('aria-label', editBtn.title);
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          safeExtension(() => {
            chrome.storage.local.get(STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, (result) => {
              const surfacePreference = formBehaviorToSurfacePreference(result?.[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]);
              chrome.runtime.sendMessage({
                type: 'OPEN_PROMPT_PANEL',
                state: { editId: p.id, itemType: skillsView ? 'skill' : 'prompt', surfacePreference, analyticsSource: 'float-ui' },
              }).catch(() => {});
            });
          });
        });
        actions.appendChild(copyBtn);
        actions.appendChild(editBtn);
        actions.appendChild(useBtn);
        if (Array.isArray(p.tags) && p.tags.length > 0) {
          const tagsRow = document.createElement('div');
          tagsRow.className = 'plc-panel-item-tags-row';
          p.tags.slice(0, 3).forEach((t) => {
            const pill = document.createElement('span');
            pill.className = 'plc-tag-pill';
            pill.textContent = t;
            pill.style.background = tagColors[t] || '#6b7280';
            pill.style.color = '#fff';
            tagsRow.appendChild(pill);
          });
          main.appendChild(tagsRow);
        }
        item.appendChild(main);
        item.appendChild(actions);
        list.appendChild(item);
      });

      if (moreCount > 0) {
        const showMoreWrap = document.createElement('div');
        showMoreWrap.className = 'plc-panel-show-more-wrap';
        const showMoreBtn = document.createElement('button');
        showMoreBtn.type = 'button';
        showMoreBtn.className = 'plc-panel-show-more';
        showMoreBtn.textContent = `Show more (${moreCount} more)`;
        showMoreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          showAllFloatingMenu = true;
          renderList();
        });
        showMoreWrap.appendChild(showMoreBtn);
        list.appendChild(showMoreWrap);
      } else if (showAllFloatingMenu && filtered.length > floatingMenuPageSize && toShow.length === filtered.length) {
        const showMoreWrap = document.createElement('div');
        showMoreWrap.className = 'plc-panel-show-more-wrap';
        const showLessBtn = document.createElement('button');
        showLessBtn.type = 'button';
        showLessBtn.className = 'plc-panel-show-more';
        showLessBtn.textContent = 'Show less';
        showLessBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          showAllFloatingMenu = false;
          renderList();
        });
        showMoreWrap.appendChild(showLessBtn);
        list.appendChild(showMoreWrap);
      }
    }

    function refreshTagFilter() {
      const tags = new Set();
      getVisibleItems().forEach((p) => (Array.isArray(p.tags) ? p.tags : []).forEach((t) => tags.add(String(t).trim())));
      const sorted = Array.from(tags).sort((a, b) => a.localeCompare(b));
      const cur = tagFilter.value;
      tagFilter.hidden = sorted.length === 0;
      tagFilter.innerHTML = '';
      const allOpt = document.createElement('option');
      allOpt.value = '';
      allOpt.textContent = isSkillsView() ? 'All skills' : 'All prompts';
      tagFilter.appendChild(allOpt);
      sorted.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        tagFilter.appendChild(opt);
      });
      tagFilter.value = sorted.includes(cur) ? cur : '';
      activeTag = tagFilter.value || '';
      renderList();
    }

    loadDataRef = loadData;

    function loadData(options = {}) {
      return new Promise((resolve) => {
        safeExtension(() => {
          chrome.storage.local.get(
            [STORAGE_KEYS.PROMPTS, STORAGE_KEYS.SKILLS, STORAGE_KEYS.TAG_COLORS, STORAGE_KEYS.THEME, STORAGE_KEYS.THEME_PRESET, STORAGE_KEYS.CUSTOM_THEME_LIGHT, STORAGE_KEYS.CUSTOM_THEME_DARK, STORAGE_KEYS.CUSTOM_HEADER_ENABLED, STORAGE_KEYS.CUSTOM_HEADER_PREFIX, STORAGE_KEYS.CUSTOM_HEADER_STYLE, STORAGE_KEYS.FLOATING_MENU_ICON_PRESET, STORAGE_KEYS.FLOATING_MENU_USE_PROVIDER_ICON, STORAGE_KEYS.FLOATING_MENU_PAGE_SIZE, STORAGE_KEYS.FLOATING_MENU_VIEW_MODE, STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ENABLED, STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ADD, STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SEARCH, STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SETTINGS, STORAGE_KEYS.FLOATING_MENU_FAB_ICON_ENABLED, STORAGE_KEYS.FLOATING_MENU_FAB_ICON, STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK, STORAGE_KEYS.PROMPT_FAVOURITES, STORAGE_KEYS.SKILL_FAVOURITES, STORAGE_KEYS.CHAT_PROVIDERS, VARIABLE_USAGE_KEY, VARIABLE_PLACEHOLDER_MODE_KEY, VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY, STORAGE_KEYS.FLOATING_MENU_DEFAULT_VIEW],
            async (result) => {
              try {
              allPrompts = Array.isArray(result[STORAGE_KEYS.PROMPTS]) ? result[STORAGE_KEYS.PROMPTS] : [];
              allSkills = Array.isArray(result[STORAGE_KEYS.SKILLS]) ? result[STORAGE_KEYS.SKILLS] : [];
              tagColors = result[STORAGE_KEYS.TAG_COLORS] && typeof result[STORAGE_KEYS.TAG_COLORS] === 'object' ? result[STORAGE_KEYS.TAG_COLORS] : {};
              favouriteIds = Array.isArray(result[STORAGE_KEYS.PROMPT_FAVOURITES]) ? result[STORAGE_KEYS.PROMPT_FAVOURITES].filter((id) => typeof id === 'string' && id) : [];
              skillFavouriteIds = Array.isArray(result[STORAGE_KEYS.SKILL_FAVOURITES]) ? result[STORAGE_KEYS.SKILL_FAVOURITES].filter((id) => typeof id === 'string' && id) : [];
              
              const v = result[VARIABLE_USAGE_KEY];
              variableUsageMode = v === 'autoFocus' ? 'autoFocus' : 'modal';
              const pm = result[VARIABLE_PLACEHOLDER_MODE_KEY];
              variablePlaceholderMode = pm === 'custom' ? 'custom' : 'varName';
              const ct = result[VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY];
              variablePlaceholderCustomText = typeof ct === 'string' ? ct : '';

              const rawChatProviders = result[STORAGE_KEYS.CHAT_PROVIDERS];
              rebuildIframeComposerSuppressPatterns(Array.isArray(rawChatProviders) ? rawChatProviders : []);
              const list = flattenStoredProviders(rawChatProviders);
              if (list) effectiveProviderList = list;
              const theme = getThemeResolved(result[STORAGE_KEYS.THEME]);
              const themePreset = THEME_PRESET_OPTIONS.includes(result[STORAGE_KEYS.THEME_PRESET]) ? result[STORAGE_KEYS.THEME_PRESET] : DEFAULT_THEME_PRESET;
              root.setAttribute('data-theme-preset', themePreset);
              root.setAttribute('data-theme', theme);
              if (themePreset === 'custom') {
                const customLight = result[STORAGE_KEYS.CUSTOM_THEME_LIGHT] && typeof result[STORAGE_KEYS.CUSTOM_THEME_LIGHT] === 'object' ? result[STORAGE_KEYS.CUSTOM_THEME_LIGHT] : {};
                const customDark = result[STORAGE_KEYS.CUSTOM_THEME_DARK] && typeof result[STORAGE_KEYS.CUSTOM_THEME_DARK] === 'object' ? result[STORAGE_KEYS.CUSTOM_THEME_DARK] : {};
                injectCustomThemeStyle(customLight, customDark);
              } else {
                removeCustomThemeStyle();
              }
              const customHeaderOn = result[STORAGE_KEYS.CUSTOM_HEADER_ENABLED] === true;
              const customHeaderPrefix = typeof result[STORAGE_KEYS.CUSTOM_HEADER_PREFIX] === 'string' ? result[STORAGE_KEYS.CUSTOM_HEADER_PREFIX].trim() : '';
              const customHeaderStyle = result[STORAGE_KEYS.CUSTOM_HEADER_STYLE] === 'full' ? 'full' : 'prefix';
              const baseTitle = 'AI Codex';
              const panelTitle = (customHeaderOn && customHeaderPrefix) ? (customHeaderStyle === 'full' ? customHeaderPrefix : customHeaderPrefix + ' ' + baseTitle) : baseTitle;
              const headerTitleEl = panel.querySelector('.plc-panel-header-title');
              if (headerTitleEl) headerTitleEl.textContent = panelTitle;
              const iconPreset = result[STORAGE_KEYS.FLOATING_MENU_ICON_PRESET];
              let fabLightUrl = null;
              let fabDarkUrl = null;
              if (iconPreset === 'custom') {
                const fl = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON];
                const fd = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK];
                fabLightUrl = typeof fl === 'string' && fl.trim() ? fl.trim() : null;
                fabDarkUrl = typeof fd === 'string' && fd.trim() ? fd.trim() : null;
              } else if (iconPreset === 'preset2' || iconPreset === 'preset3') {
                const paths = ICON_PRESET_PATHS[iconPreset];
                if (paths) {
                  fabLightUrl = chrome.runtime.getURL(paths.light);
                  fabDarkUrl = chrome.runtime.getURL(paths.dark);
                }
              }
              const useCustomFabEnabled = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON_ENABLED] !== false;
              const useProviderIconEnabled = result[STORAGE_KEYS.FLOATING_MENU_USE_PROVIDER_ICON] === true;
              const storedProviders = Array.isArray(rawChatProviders) ? rawChatProviders : [];
              const href = window.location.href;

              // When "Use provider icon" is on, prefer the matched provider (or built-in default) over preset/custom FAB icons.
              let usedProviderFab = false;
              if (useProviderIconEnabled) {
                const iconPair = findProviderIconUrls(href, storedProviders);
                if (iconPair) {
                  const resolvedLight = await resolveFabIconSrc(iconPair.light);
                  const resolvedDark =
                    iconPair.dark && iconPair.dark !== iconPair.light
                      ? await resolveFabIconSrc(iconPair.dark)
                      : resolvedLight;
                  if (resolvedLight) {
                    applyFabIcon(resolvedLight, resolvedDark || resolvedLight);
                    usedProviderFab = true;
                  }
                }
              }
              if (!usedProviderFab && useCustomFabEnabled && (fabLightUrl || fabDarkUrl)) {
                applyFabIcon(fabLightUrl, fabDarkUrl);
              } else if (!usedProviderFab) {
                applyFabIcon(null, null);
              }
              const pageSize = result[STORAGE_KEYS.FLOATING_MENU_PAGE_SIZE];
              const viewMode = result[STORAGE_KEYS.FLOATING_MENU_VIEW_MODE];
              toolbarEnabled = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ENABLED] !== false;
              const toolbarAdd = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ADD] !== false;
              const toolbarSearch = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SEARCH] !== false;
              const toolbarSettings = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SETTINGS] !== false;
              const defaultView = result[STORAGE_KEYS.FLOATING_MENU_DEFAULT_VIEW];
              floatingMenuPageSize = typeof pageSize === 'number' && PAGE_SIZE_OPTIONS.includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE;
              floatingMenuViewMode = viewMode === 'list' || viewMode === 'card' || viewMode === 'card-grid' ? viewMode : DEFAULT_VIEW_MODE;
              if (isFirstLoad || options.forceDefaultView === true) {
                if (defaultView === 'skills' || defaultView === 'skillFavourites') {
                  activeView = 'skills';
                  showFavouritesOnly = defaultView === 'skillFavourites';
                } else {
                  activeView = 'prompts';
                  showFavouritesOnly = defaultView === 'favourites';
                }
                if (options.forceDefaultView === true) {
                  showAllFloatingMenu = false;
                  search.value = '';
                  tagFilter.value = '';
                  activeTag = '';
                }
                isFirstLoad = false;
                updateFavouritesBtnState();
              }
              fabWrap.classList.toggle('plc-toolbar-hidden', !toolbarEnabled);
              addToolbarBtn.classList.toggle('plc-toolbar-btn-hidden', !toolbarAdd);
              searchToolbarBtn.classList.toggle('plc-toolbar-btn-hidden', !toolbarSearch);
              settingsToolbarBtn.classList.toggle('plc-toolbar-btn-hidden', !toolbarSettings);
              applyPosition(fabPosition);
              injectStyles(theme);
              updateViewUi();
              refreshTagFilter();
              renderList();
              } finally {
                resolve();
              }
            }
          );
        });
        if (typeof chrome === 'undefined' || !chrome.runtime?.id) resolve();
      });
    }

    search.addEventListener('input', () => renderList());
    tagFilter.addEventListener('change', () => renderList());

    fab.addEventListener('click', () => {
      if (dragStarted) return;
      const isHidden = panel.classList.toggle('hidden');
      syncPanelOpenState();
      if (!isHidden) {
        showAllFloatingMenu = false;
        if (selectedPrompt) hideDetailView();
        loadData().then(() => {
          requestAnimationFrame(() => { search.focus(); });
        });
      }
    });

    addBtn.addEventListener('click', () => {
      safeExtension(() => {
        chrome.storage.local.get(STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR, (result) => {
          const surfacePreference = formBehaviorToSurfacePreference(result?.[STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR]);
          chrome.runtime.sendMessage({
            type: 'OPEN_PROMPT_PANEL',
            state: { fromFloatUi: true, chooseType: true, surfacePreference, analyticsSource: 'float-ui' },
          }).catch(() => {});
        });
      });
    });

    settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      safeExtension(() => { chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS_PAGE' }).catch(() => {}); });
    });
    promptsDot.addEventListener('click', (e) => {
      e.stopPropagation();
      setActiveView('prompts');
    });
    skillsDot.addEventListener('click', (e) => {
      e.stopPropagation();
      setActiveView('skills');
    });

    function updateFavouritesBtnState() {
      favouritesBtn.classList.toggle('active', showFavouritesOnly);
      favouritesBtn.setAttribute('aria-label', showFavouritesOnly ? (isSkillsView() ? 'Show all skills' : 'Show all prompts') : 'Show favourites');
      favouritesBtn.title = showFavouritesOnly ? 'Show all' : 'Favourites';
      if (showFavouritesOnly) favouritesBtn.querySelector('svg')?.setAttribute('fill', 'currentColor');
      else favouritesBtn.querySelector('svg')?.removeAttribute('fill');
    }
    favouritesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showFavouritesOnly = !showFavouritesOnly;
      updateFavouritesBtnState();
      renderList();
    });

    documentClickHandlerRef = (e) => {
      if (panel.classList.contains('hidden')) return;
      if (!root.contains(e.target)) {
        panel.classList.add('hidden');
        syncPanelOpenState();
      }
    };
    document.addEventListener('click', documentClickHandlerRef);

    documentKeydownHandlerRef = (e) => {
      if (e.key !== 'Escape' || panel.classList.contains('hidden')) return;
      if (!detailWrap.hasAttribute('hidden')) {
        hideDetailView();
      } else {
        panel.classList.add('hidden');
        syncPanelOpenState();
      }
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener('keydown', documentKeydownHandlerRef, true);


    safeExtension(() => {
      chrome.storage.local.get([STORAGE_KEYS.THEME, STORAGE_KEYS.THEME_PRESET], (res) => {
        const preset = THEME_PRESET_OPTIONS.includes(res[STORAGE_KEYS.THEME_PRESET]) ? res[STORAGE_KEYS.THEME_PRESET] : DEFAULT_THEME_PRESET;
        root.setAttribute('data-theme-preset', preset);
        root.setAttribute('data-theme', getThemeResolved(res[STORAGE_KEYS.THEME]));
      });
    });
    injectStyles();
    loadData();
    document.body.appendChild(root);
    return root;
  }

  function removeUI() {
    const root = document.getElementById(ROOT_ID);
    if (root) root.remove();
    if (documentClickHandlerRef) {
      document.removeEventListener('click', documentClickHandlerRef);
      documentClickHandlerRef = null;
    }
    if (documentKeydownHandlerRef) {
      document.removeEventListener('keydown', documentKeydownHandlerRef, true);
      documentKeydownHandlerRef = null;
    }
    resetUiRefs();
  }

  function shouldShow(url, patterns, enabled) {
    if (enabled === false) return false;
    if (!url || !Array.isArray(patterns) || patterns.length === 0) return false;
    return patterns.some((p) => urlMatchesPattern(url, String(p).trim()));
  }

  function init() {
    const url = window.location.href;
    if (shouldHideFloatingInEmbeddedComposer()) {
      removeUI();
      return;
    }
    safeExtension(() => {
      chrome.storage.local.get([STORAGE_KEYS.FLOATING_MENU_URLS, STORAGE_KEYS.FLOATING_MENU_ENABLED], (result) => {
        const patterns = result[STORAGE_KEYS.FLOATING_MENU_URLS];
        const list = Array.isArray(patterns) ? patterns.filter((p) => typeof p === 'string' && p.trim()) : [];
        const enabled = result[STORAGE_KEYS.FLOATING_MENU_ENABLED] !== false;
        
        if (shouldShow(url, list, enabled)) {
          // Defer FAB to a subframe when it matches — except URLs configured as embedded composers (parent keeps FAB).
          const iframes = document.querySelectorAll('iframe');
          for (const frame of iframes) {
            try {
              if (frame.src && shouldShow(frame.src, list, enabled)) {
                if (urlMatchesIframeSuppressPattern(frame.src)) continue;
                return; // Let the iframe handle it
              }
            } catch (_) {}
          }
          buildUI();
        } else {
          removeUI();
        }
      });
    });
  }

  safeExtension(() => {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      const url = window.location.href;
      
      const vChange = changes[VARIABLE_USAGE_KEY] || changes[VARIABLE_PLACEHOLDER_MODE_KEY] || changes[VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY];
      const visibilityChange = changes[STORAGE_KEYS.FLOATING_MENU_URLS] || changes[STORAGE_KEYS.FLOATING_MENU_ENABLED];
      const flChange = visibilityChange || changes[STORAGE_KEYS.FLOATING_MENU_PAGE_SIZE] || changes[STORAGE_KEYS.FLOATING_MENU_VIEW_MODE] || changes[STORAGE_KEYS.FLOATING_MENU_DEFAULT_VIEW];
      const toolChange = changes[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ENABLED] || changes[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ADD] || changes[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SEARCH] || changes[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SETTINGS];
      const iconChange =
        changes[STORAGE_KEYS.FLOATING_MENU_USE_PROVIDER_ICON] ||
        changes[STORAGE_KEYS.FLOATING_MENU_DISPLAY_SYNC] ||
        changes[STORAGE_KEYS.FLOATING_MENU_FAB_ICON] ||
        changes[STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK] ||
        changes[STORAGE_KEYS.FLOATING_MENU_ICON_PRESET] ||
        changes[STORAGE_KEYS.FLOATING_MENU_FAB_ICON_ENABLED];
      const uiChange = changes[STORAGE_KEYS.THEME] || changes[STORAGE_KEYS.THEME_PRESET] || changes[STORAGE_KEYS.CUSTOM_THEME_LIGHT] || changes[STORAGE_KEYS.CUSTOM_THEME_DARK] || changes[STORAGE_KEYS.CUSTOM_HEADER_ENABLED] || changes[STORAGE_KEYS.CUSTOM_HEADER_PREFIX] || changes[STORAGE_KEYS.CUSTOM_HEADER_STYLE];
      const dataChange = changes[STORAGE_KEYS.PROMPTS] || changes[STORAGE_KEYS.SKILLS] || changes[STORAGE_KEYS.PROMPT_FAVOURITES] || changes[STORAGE_KEYS.SKILL_FAVOURITES] || changes[STORAGE_KEYS.CHAT_PROVIDERS] || changes[STORAGE_KEYS.TAG_COLORS];

      if (vChange || flChange || toolChange || iconChange || uiChange || dataChange) {
        try {
          getVisibilityState((list, enabled) => {
            if (shouldHideFloatingInEmbeddedComposer()) {
              removeUI();
              return;
            }
            if (!shouldShow(url, list, enabled)) {
              removeUI();
              return;
            }
            if (!document.getElementById(ROOT_ID)) {
              init();
              return;
            }
            if (loadDataRef) {
              loadDataRef({ forceDefaultView: Boolean(changes[STORAGE_KEYS.FLOATING_MENU_DEFAULT_VIEW]) });
            } else {
              init();
            }
          });
        } catch (_) {}
      }
    });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
