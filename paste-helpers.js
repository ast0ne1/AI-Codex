/**
 * Shared paste helpers for content scripts (floating-menu, context-menu-content).
 * Large plain-text inserts into contenteditable use Range + TextNode instead of
 * execCommand('insertText'), which is often very slow for multi-kB strings.
 */
(function (global) {
  'use strict';

  /** Character count above which we avoid execCommand('insertText') for contenteditable. */
  global.PLC_PASTE_LARGE_CE_THRESHOLD = 4096;

  /** Textarea / input: above this, skip delayed selection re-applies (iframe / framework fights). */
  global.PLC_PASTE_LARGE_TEXTAREA_SELECTION_BYTES = 12000;

  /**
   * Place plain text at end of contenteditable (same as select-all + collapse-end + insert).
   * @param {HTMLElement} el
   * @param {string} text
   * @returns {boolean}
   */
  global.plcInsertPlainIntoContentEditable = function (el, text) {
    if (!el || text == null || !el.isContentEditable) return false;
    var threshold = global.PLC_PASTE_LARGE_CE_THRESHOLD;
    el.focus();
    var sel = window.getSelection();
    var range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);

    if (text.length <= threshold) {
      try {
        var inserted = document.execCommand('insertText', false, text);
        if (!inserted) {
          el.dispatchEvent(
            new InputEvent('beforeinput', { inputType: 'insertText', data: text, bubbles: true, cancelable: true }),
          );
        }
      } catch (_) {
        try {
          document.execCommand('insertText', false, text);
        } catch (_) {}
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      return true;
    }

    try {
      var tn = document.createTextNode(text);
      range.insertNode(tn);
      var after = document.createRange();
      after.setStartAfter(tn);
      after.collapse(true);
      sel.removeAllRanges();
      sel.addRange(after);
      el.dispatchEvent(
        new InputEvent('beforeinput', { inputType: 'insertText', data: text, bubbles: true, cancelable: true }),
      );
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    } catch (_) {
      try {
        document.execCommand('insertText', false, text);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } catch (_) {
        return false;
      }
    }
    return true;
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
