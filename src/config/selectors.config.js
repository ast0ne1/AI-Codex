/**
 * DOM selectors for prompt card injection, isolated for easy updates when
 * PowerApp or SharePoint DOM changes. Update these after inspecting the
 * target page in DevTools.
 *
 * SharePoint note: Prefer data-automation-id where available; class names
 * are not part of Microsoft's API contract and may change.
 */

/** Selectors for PowerApp prompt cards (placeholder until DOM is inspected). */
export const POWERAPP_SELECTORS = {
  /** Container for a single prompt card (we inject one button per card). */
  CARD: '[data-automation-id="PromptCard"], .prompt-card, [class*="promptCard"]',
  /** Element containing the prompt title text. */
  TITLE: '[data-automation-id="PromptTitle"], .prompt-title, [class*="title"]',
  /** Element containing the prompt body/copyable content. */
  CONTENT: '[data-automation-id="PromptContent"], .prompt-content, [class*="content"]',
  /** Optional: attribute or element with stable unique id per card (e.g. data-id). */
  ID: '[data-id], [data-item-id]',
};

/**
 * Selectors for Microsoft Lists (AllItems.aspx) list view.
 * SharePoint has used both data-automationid and data-automation-id; include both so rows/cells match across tenants/builds.
 * Prompt Library columns: LinkTitle (title), Description, Prompt (main content), etc. (internal names → field-* in settings.)
 */
export const LIST_SELECTORS = {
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
  ID: '[data-automationid^="row-selection-"], [data-automation-id^="row-selection-"]',
};

import { PAGE_TYPES } from './constants.js';

/**
 * Get the active selectors for the given page type.
 * @param {string} pageType - PAGE_TYPES.LIST | PAGE_TYPES.POWERAPP
 * @returns {typeof POWERAPP_SELECTORS}
 */
export function getSelectorsForPageType(pageType) {
  return pageType === PAGE_TYPES.LIST ? LIST_SELECTORS : POWERAPP_SELECTORS;
}
