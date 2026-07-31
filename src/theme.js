/**
 * Shared theme helpers: apply preset + custom theme (injected style) for options and popup.
 */
import { DEFAULT_THEME_VARS } from './config/constants.js';

const CUSTOM_THEME_STYLE_ID = 'custom-theme-injected';

/**
 * @param {Record<string, string>} lightVars
 * @param {Record<string, string>} darkVars
 * @returns {string} CSS string for [data-theme-preset="custom"] and dark variant
 */
export function buildCustomThemeStyleCss(lightVars, darkVars) {
  const lightStr = Object.entries(lightVars).map(([k, v]) => `${k}: ${v};`).join(' ');
  const darkStr = Object.entries(darkVars).map(([k, v]) => `${k}: ${v};`).join(' ');
  return `[data-theme-preset="custom"] { ${lightStr} } [data-theme-preset="custom"][data-theme="dark"] { ${darkStr} }`;
}

/**
 * Inject or update the custom theme style. Call when preset is 'custom'.
 * @param {Record<string, string>} customLight
 * @param {Record<string, string>} customDark
 */
export function applyCustomThemeStyle(customLight, customDark) {
  const lightVars = { ...DEFAULT_THEME_VARS.light, ...(customLight || {}) };
  const darkVars = { ...DEFAULT_THEME_VARS.dark, ...(customDark || {}) };
  let el = document.getElementById(CUSTOM_THEME_STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = CUSTOM_THEME_STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = buildCustomThemeStyleCss(lightVars, darkVars);
}

/**
 * Remove the custom theme style. Call when preset is not 'custom'.
 */
export function removeCustomThemeStyle() {
  const el = document.getElementById(CUSTOM_THEME_STYLE_ID);
  if (el) el.remove();
}
