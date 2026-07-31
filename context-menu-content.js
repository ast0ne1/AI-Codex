/**
 * Content script for context menu: track last right-clicked editable and paste / return selection.
 * Runs on all pages so context menu **Use prompt** / **Use skill** can target the field and "Copy from selected" can read selection.
 */

const TARGET_ATTR = 'data-prompt-lib-target';

/** @type {HTMLInputElement|HTMLTextAreaElement|HTMLElement|null} */
let lastEditableTarget = null;

/** Recursively find an element matching the selector, traversing through open shadow roots. */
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

function getEditableElement(/** @type {Element} */ el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n instanceof HTMLInputElement || n instanceof HTMLTextAreaElement) return n;
    if (n instanceof HTMLElement && n.isContentEditable) return n;
    if (n.shadowRoot) {
      const found = querySelectorShadow('textarea, [contenteditable="true"]', n.shadowRoot);
      if (found) return found;
    }
  }
  return null;
}

const SELECTION_STORAGE_KEY = 'data-prompt-lib-selection';

const VARIABLE_USAGE_KEY = 'variableUsage';
const DEFAULT_VARIABLE_USAGE_MODE = 'modal';
const VARIABLE_USAGE_MODES = ['modal', 'autoFocus'];
let variableUsageMode = DEFAULT_VARIABLE_USAGE_MODE;

const VARIABLE_PLACEHOLDER_MODE_KEY = 'variablePlaceholderMode';
const DEFAULT_VARIABLE_PLACEHOLDER_MODE = 'varName';
const VARIABLE_PLACEHOLDER_MODES = ['varName', 'custom'];
const VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY = 'variablePlaceholderCustomText';
let variablePlaceholderMode = DEFAULT_VARIABLE_PLACEHOLDER_MODE;
let variablePlaceholderCustomText = '';

chrome.storage.local.get([VARIABLE_USAGE_KEY, VARIABLE_PLACEHOLDER_MODE_KEY, VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY], (res) => {
  const v = res[VARIABLE_USAGE_KEY];
  if (VARIABLE_USAGE_MODES.includes(v)) variableUsageMode = v;

  const pm = res[VARIABLE_PLACEHOLDER_MODE_KEY];
  variablePlaceholderMode = VARIABLE_PLACEHOLDER_MODES.includes(pm) ? pm : DEFAULT_VARIABLE_PLACEHOLDER_MODE;
  const ct = res[VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY];
  variablePlaceholderCustomText = typeof ct === 'string' ? ct : '';
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[VARIABLE_USAGE_KEY]) {
    const v = changes[VARIABLE_USAGE_KEY].newValue;
    variableUsageMode = VARIABLE_USAGE_MODES.includes(v) ? v : DEFAULT_VARIABLE_USAGE_MODE;
  }
  if (changes[VARIABLE_PLACEHOLDER_MODE_KEY]) {
    const pm = changes[VARIABLE_PLACEHOLDER_MODE_KEY].newValue;
    variablePlaceholderMode = VARIABLE_PLACEHOLDER_MODES.includes(pm) ? pm : DEFAULT_VARIABLE_PLACEHOLDER_MODE;
  }
  if (changes[VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY]) {
    const ct = changes[VARIABLE_PLACEHOLDER_CUSTOM_TEXT_KEY].newValue;
    variablePlaceholderCustomText = typeof ct === 'string' ? ct : '';
  }
});

document.addEventListener('contextmenu', (e) => {
  if (lastEditableTarget) lastEditableTarget.removeAttribute(TARGET_ATTR);
  let editable = getEditableElement(/** @type {Element} */ (e.target));

  // If parent traversal missed an editable in shadow DOM, try a global shadow search
  if (!editable) {
    editable = querySelectorShadow('textarea, [contenteditable="true"]');
  }

  lastEditableTarget = editable;
  if (editable) editable.setAttribute(TARGET_ATTR, '1');
  const sel = document.getSelection();
  const selectionText = (sel && sel.toString()) ? sel.toString().trim() : '';
  document.body.setAttribute(SELECTION_STORAGE_KEY, selectionText.slice(0, 50000));
}, true);

function pasteIntoElement(/** @type {HTMLInputElement|HTMLTextAreaElement|HTMLElement} */ el, /** @type {string} */ text) {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const before = el.value.slice(0, start);
    const after = el.value.slice(end);
    el.value = before + text + after;
    el.selectionStart = el.selectionEnd = start + text.length;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (el.isContentEditable) {
    if (typeof globalThis.plcInsertPlainIntoContentEditable === 'function') {
      globalThis.plcInsertPlainIntoContentEditable(el, text);
    } else {
      document.execCommand('insertText', false, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}

function setSelectionInContentEditable(el, startChar, endChar) {
  el.focus();
  const sel = window.getSelection();
  if (!sel) return false;
  sel.removeAllRanges();

  const range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
  let accumulated = 0;
  let node = null;
  let startNode = null, startOffset = 0;
  let endNode = null, endOffset = 0;

  while ((node = walker.nextNode())) {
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
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const before = el.value.slice(0, start);
    const after = el.value.slice(end);
    el.value = before + text + after;
    el.selectionStart = start + relStart;
    el.selectionEnd = start + relEnd;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
  if (el.isContentEditable) {
    const priorLen = (el.textContent || '').length;
    if (typeof globalThis.plcInsertPlainIntoContentEditable === 'function') {
      globalThis.plcInsertPlainIntoContentEditable(el, text);
    } else {
      document.execCommand('insertText', false, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    setSelectionInContentEditable(el, priorLen + relStart, priorLen + relEnd);
    return true;
  }
  return false;
}

/** Extract {{variableName}} placeholders from text. Returns unique names in order of first appearance. */
function extractVariables(/** @type {string} */ content) {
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
function replaceVariables(/** @type {string} */ content, /** @type {Record<string, string>} */ values) {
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

/** For autoFocus mode: replace vars with their placeholder texts and return {text, relStart, relEnd} for the first match */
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

/** Show a simple modal to collect variable values, then call onDone(values). */
function showVariableModal(/** @type {string[]} */ variables, /** @type {(values: Record<string, string>) => void} */ onDone) {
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

function getEditableForInsert() {
  if (lastEditableTarget && document.contains(lastEditableTarget)) return lastEditableTarget;
  const el = document.activeElement;
  if (el && getEditableElement(el)) return getEditableElement(el);

  // Fallback: find an editable in open shadow roots if standard DOM has none focused
  const shadowed = querySelectorShadow('textarea, [contenteditable="true"]');
  if (shadowed) return shadowed;

  return null;
}

function isFrameHintEditable(/** @type {Element} */ el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.closest && el.closest('#plc-floating-root')) return false;
  if (el.closest && el.closest('[data-plc-internal-ui]')) return false;
  if (el instanceof HTMLTextAreaElement) return true;
  if (el instanceof HTMLInputElement) {
    const t = (el.type || 'text').toLowerCase();
    return ['text', 'search', 'email', 'url', 'tel', 'password', ''].includes(t);
  }
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  return false;
}

document.addEventListener(
  'focusin',
  (e) => {
    const t = /** @type {Element} */ (e.target);
    if (!isFrameHintEditable(t)) return;
    try {
      if (typeof chrome === 'undefined' || !chrome.runtime?.id) return;
      chrome.runtime.sendMessage({ type: 'EDITABLE_FRAME_HINT' }, () => {
        void chrome.runtime.lastError;
      });
    } catch (_) {}
  },
  true,
);

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'CONTEXT_MENU_PASTE') {
    if (lastEditableTarget && msg.text != null) {
      const vars = extractVariables(msg.text);
      if (vars.length > 0) {
        if (variableUsageMode === 'modal') {
          showVariableModal(vars, (values) => {
            const text = replaceVariables(msg.text, values);
            pasteIntoElement(lastEditableTarget, text);
          });
          sendResponse({ ok: true });
        } else {
          try {
            const prep = prepareAutoFocusInsertion(msg.text);
            const ok = pasteIntoElementWithSelection(lastEditableTarget, prep.text, prep.relStart, prep.relEnd);
            if (!ok) navigator.clipboard.writeText(prep.text).catch(() => {});
            sendResponse({ ok: true });
          } catch (err) {
            sendResponse({ ok: false, error: String(err) });
          }
        }
      } else {
        try {
          pasteIntoElement(lastEditableTarget, msg.text);
          sendResponse({ ok: true });
        } catch (err) {
          sendResponse({ ok: false, error: String(err) });
        }
      }
    } else {
      sendResponse({ ok: false, error: 'No editable target' });
    }
    return true;
  }
  if (msg.type === 'INSERT_PROMPT' && msg.content != null) {
    const editable = getEditableForInsert();
    if (!editable) {
      sendResponse({ ok: false, error: 'No editable field focused' });
      return true;
    }
    const vars = extractVariables(msg.content);
    if (vars.length > 0) {
      if (variableUsageMode === 'modal') {
        showVariableModal(vars, (values) => {
          const text = replaceVariables(msg.content, values);
          pasteIntoElement(editable, text);
        });
      } else {
        const prep = prepareAutoFocusInsertion(msg.content);
        const ok = pasteIntoElementWithSelection(editable, prep.text, prep.relStart, prep.relEnd);
        if (!ok) navigator.clipboard.writeText(prep.text).catch(() => {});
      }
    } else {
      try {
        pasteIntoElement(editable, msg.content);
      } catch (err) {
        sendResponse({ ok: false, error: String(err) });
        return true;
      }
    }
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === 'CONTEXT_MENU_GET_SELECTION') {
    try {
      const sel = document.getSelection();
      const text = (sel && sel.toString()) ? sel.toString().trim() : '';
      sendResponse({ text });
    } catch (err) {
      sendResponse({ text: '', error: String(err) });
    }
    return true;
  }
});
