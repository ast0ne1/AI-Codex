/**
 * Popup UI: list, search, copy, add/edit/delete, settings.
 */
import {
  getPrompts,
  getSkills,
  removePrompt,
  removeSkill,
  setLastCopied,
  getPopupSettings,
  getFloatingMenuDisplaySettings,
  getTheme,
  getThemePreset,
  getCustomThemeLight,
  getCustomThemeDark,
  getCustomHeaderEnabled,
  getCustomHeaderPrefix,
  getCustomHeaderStyle,
  getHeaderDisplayTitle,
  getTagColors,
  getFavourites,
  toggleFavourite,
  getSkillFavourites,
  toggleSkillFavourite,
  composePromptOutput,
  buildSkillsAttachment,
} from './src/storage.js';
import { DEFAULT_TAG_COLOR, THEME_PRESET_OPTIONS, DEFAULT_THEME_PRESET, ICON_PRESET_OPTIONS, STORAGE_KEYS } from './src/config/constants.js';
import { applyCustomThemeStyle, removeCustomThemeStyle } from './src/theme.js';
import { trackEvent } from './src/analytics.js';
import { ANALYTICS_EVENTS } from './src/analytics-events.js';

function formBehaviorToSurfacePreference(stored) {
  if (stored === 'modal') return 'modal';
  if (stored === 'extended') return 'extended';
  return 'sidepanel';
}

const PREVIEW_MAX = 120;

function resolveTheme(pref) {
  if (pref === 'dark' || pref === 'light') return pref;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const $ = (id) => document.getElementById(id);
const listWrap = $('list-wrap');
const listContainer = $('list-container');
const emptyState = $('empty-state');
const noResults = $('no-results');
const noResultsQuery = $('no-results-query');
const searchEl = $('search');
const tagFilterEl = $('tag-filter');
const searchWrap = document.querySelector('.search-wrap');
const tagFilterWrap = $('tag-filter-wrap');
const detailView = $('detail-view');
const detailBack = $('detail-back');
const detailTitle = $('detail-title');
const detailDescriptionWrap = $('detail-description-wrap');
const detailDescription = $('detail-description');
const detailTagsWrap = $('detail-tags-wrap');
const detailTags = $('detail-tags');
const detailContentLabel = $('detail-content-label');
const detailContent = $('detail-content');
const detailCopy = $('detail-copy');
const detailEdit = $('detail-edit');
const viewDotPrompts = $('view-dot-prompts');
const viewDotSkills = $('view-dot-skills');
const modalConfirm = $('modal-confirm');
const confirmMessage = $('confirm-message');
const confirmOkBtn = $('confirm-ok');

let allPrompts = [];
let allSkills = [];
/** @type {{ pageSize: number, viewMode: 'list'|'card'|'card-grid' }} */
let popupSettings = { pageSize: 8, viewMode: 'card' };
/** @type {Record<string, string>} */
let tagColors = {};
/** @type {string[]} */
let favouriteIds = [];
/** @type {string[]} */
let skillFavouriteIds = [];
let showFavouritesOnly = false;
let showAll = false;
let isFirstLoad = true;
/** @type {string | null} */
let selectedPromptId = null;
/** @type {'prompts'|'skills'} */
let activeView = 'prompts';

function showToast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

function preview(text) {
  const t = (text || '').trim().replace(/\s+/g, ' ');
  return t.length <= PREVIEW_MAX ? t : t.slice(0, PREVIEW_MAX) + '…';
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

const starOutlineSvg = '<svg class="btn-icon-svg btn-star-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const starFilledSvg = '<svg class="btn-icon-svg btn-star-svg" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

function renderOnePrompt(p, viewMode, tagColorMap = {}, isFavourite = false) {
  const id = escapeAttr(p.id);
  const title = escapeHtml(p.title) || 'Untitled';
  const starSvg = isFavourite ? starFilledSvg : starOutlineSvg;
  const starTitle = isFavourite ? 'Remove from favourites' : 'Add to favourites';
  if (viewMode === 'list') {
    const tags = (p.tags || []).filter(Boolean);
    const descPreview = p.description ? escapeHtml(preview(p.description)) : '';
    const pillsHtml = tags.length
      ? tags.map((t) => {
        const color = tagColorMap[t] || DEFAULT_TAG_COLOR;
        return `<span class="tag-pill" style="background:${escapeAttr(color)};color:#fff">${escapeHtml(t)}</span>`;
      }).join('')
      : '';
    const row = document.createElement('div');
    row.className = 'prompt-row';
    row.setAttribute('role', 'listitem');
    row.dataset.id = p.id;
    row.setAttribute('title', buildHoverTitle(p));
    row.innerHTML = `
      <div class="prompt-row-content">
        <div class="prompt-row-head">
          <span class="prompt-row-title">${title}</span>
          ${pillsHtml ? `<span class="prompt-row-tags">${pillsHtml}</span>` : ''}
        </div>
        ${descPreview ? `<p class="prompt-row-desc">${descPreview}</p>` : ''}
      </div>
      <div class="prompt-row-actions">
        <button type="button" class="btn btn-icon btn-ghost btn-favourite ${isFavourite ? 'is-favourite' : ''}" data-id="${id}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starSvg}</button>
        <button type="button" class="btn btn-icon btn-primary btn-copy" data-id="${id}" title="Copy" aria-label="Copy">${icons.copy}</button>
        <button type="button" class="btn btn-icon btn-ghost btn-edit" data-id="${id}" title="Edit" aria-label="Edit">${icons.edit}</button>
        <button type="button" class="btn btn-icon btn-ghost btn-delete" data-id="${id}" title="Remove" aria-label="Remove">${icons.remove}</button>
      </div>
    `;
    return row;
  }
  const card = document.createElement('div');
  card.className = 'prompt-card';
  card.setAttribute('role', 'listitem');
  card.dataset.id = p.id;
  card.setAttribute('title', buildHoverTitle(p));
  const descPreview = p.description ? escapeHtml(preview(p.description)) : '';
  const tags = (p.tags || []).filter(Boolean);
  const hasDesc = !!descPreview;
  const pillsHtml = tags.length
    ? `<div class="card-tags">${tags.map((t) => {
      const color = tagColorMap[t] || DEFAULT_TAG_COLOR;
      return `<span class="tag-pill" style="background:${escapeAttr(color)};color:#fff">${escapeHtml(t)}</span>`;
    }).join('')}</div>`
    : '<div class="card-tags"></div>';
  const descriptionRowHtml =
    hasDesc || tags.length
      ? `<div class="card-description-row">
          ${hasDesc ? `<p class="card-description">${descPreview}</p>` : '<p class="card-description"></p>'}
          ${pillsHtml}
        </div>`
      : '';
  card.innerHTML = `
    <p class="card-title">${title}</p>
    ${descriptionRowHtml}
    <p class="card-preview">${escapeHtml(preview(p.content))}</p>
    <div class="card-actions">
      <button type="button" class="btn btn-icon btn-ghost btn-favourite ${isFavourite ? 'is-favourite' : ''}" data-id="${id}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starSvg}</button>
      <button type="button" class="btn btn-icon btn-primary btn-copy" data-id="${id}" title="Copy" aria-label="Copy">${icons.copy}</button>
      <button type="button" class="btn btn-icon btn-ghost btn-edit" data-id="${id}" title="Edit" aria-label="Edit">${icons.edit}</button>
      <button type="button" class="btn btn-icon btn-ghost btn-delete" data-id="${id}" title="Remove" aria-label="Remove">${icons.remove}</button>
    </div>
  `;
  return card;
}

function renderOneSkill(skill, viewMode, tagColorMap = {}, isFavourite = false) {
  const id = escapeAttr(skill.id);
  const title = escapeHtml(skill.title) || 'Untitled';
  const starSvg = isFavourite ? starFilledSvg : starOutlineSvg;
  const starTitle = isFavourite ? 'Remove from favourites' : 'Add to favourites';
  if (viewMode === 'list') {
    const tags = (skill.tags || []).filter(Boolean);
    const descPreview = skill.description ? escapeHtml(preview(skill.description)) : '';
    const pillsHtml = tags.length
      ? tags.map((t) => {
        const color = tagColorMap[t] || DEFAULT_TAG_COLOR;
        return `<span class="tag-pill" style="background:${escapeAttr(color)};color:#fff">${escapeHtml(t)}</span>`;
      }).join('')
      : '';
    const row = document.createElement('div');
    row.className = 'prompt-row';
    row.setAttribute('role', 'listitem');
    row.dataset.id = skill.id;
    row.setAttribute('title', buildSkillHoverTitle(skill));
    row.innerHTML = `
      <div class="prompt-row-content">
        <div class="prompt-row-head">
          <span class="prompt-row-title">${title}</span>
          ${pillsHtml ? `<span class="prompt-row-tags">${pillsHtml}</span>` : ''}
        </div>
        ${descPreview ? `<p class="prompt-row-desc">${descPreview}</p>` : ''}
      </div>
      <div class="prompt-row-actions">
        <button type="button" class="btn btn-icon btn-ghost btn-favourite ${isFavourite ? 'is-favourite' : ''}" data-id="${id}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starSvg}</button>
        <button type="button" class="btn btn-icon btn-primary btn-copy-skill" data-id="${id}" title="Copy" aria-label="Copy">${icons.copy}</button>
        <button type="button" class="btn btn-icon btn-ghost btn-edit-skill" data-id="${id}" title="Edit" aria-label="Edit">${icons.edit}</button>
        <button type="button" class="btn btn-icon btn-ghost btn-delete-skill" data-id="${id}" title="Remove" aria-label="Remove">${icons.remove}</button>
      </div>
    `;
    return row;
  }
  const card = document.createElement('div');
  card.className = 'prompt-card';
  card.setAttribute('role', 'listitem');
  card.dataset.id = skill.id;
  card.setAttribute('title', buildSkillHoverTitle(skill));
  const descPreview = skill.description ? escapeHtml(preview(skill.description)) : '';
  const tags = (skill.tags || []).filter(Boolean);
  const pillsHtml = tags.length
    ? `<div class="card-tags">${tags.map((t) => {
      const color = tagColorMap[t] || DEFAULT_TAG_COLOR;
      return `<span class="tag-pill" style="background:${escapeAttr(color)};color:#fff">${escapeHtml(t)}</span>`;
    }).join('')}</div>`
    : '<div class="card-tags"></div>';
  const descriptionRowHtml =
    descPreview || tags.length
      ? `<div class="card-description-row">
          ${descPreview ? `<p class="card-description">${descPreview}</p>` : '<p class="card-description"></p>'}
          ${pillsHtml}
        </div>`
      : '';
  card.innerHTML = `
    <p class="card-title">${title}</p>
    ${descriptionRowHtml}
    <p class="card-preview">${escapeHtml(preview(skill.content))}</p>
    <div class="card-actions">
      <button type="button" class="btn btn-icon btn-ghost btn-favourite ${isFavourite ? 'is-favourite' : ''}" data-id="${id}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starSvg}</button>
      <button type="button" class="btn btn-icon btn-primary btn-copy-skill" data-id="${id}" title="Copy" aria-label="Copy">${icons.copy}</button>
      <button type="button" class="btn btn-icon btn-ghost btn-edit-skill" data-id="${id}" title="Edit" aria-label="Edit">${icons.edit}</button>
      <button type="button" class="btn btn-icon btn-ghost btn-delete-skill" data-id="${id}" title="Remove" aria-label="Remove">${icons.remove}</button>
    </div>
  `;
  return card;
}

function renderList(items) {
  listContainer.innerHTML = '';
  listContainer.hidden = false;
  emptyState.hidden = true;
  noResults.hidden = true;
  const isSkillsView = activeView === 'skills';

  if (items.length === 0) {
    const q = (searchEl.value || '').trim();
    if (q) {
      noResultsQuery.textContent = q;
      noResults.hidden = false;
      emptyState.hidden = true;
      listContainer.hidden = true;
    } else {
      emptyState.hidden = false;
      listContainer.hidden = true;
      const firstP = emptyState.querySelector('p');
      const emptyHint = emptyState.querySelector('.empty-hint');
      const emptyBtn = emptyState.querySelector('#btn-add-empty');
      if (showFavouritesOnly) {
        if (firstP) firstP.textContent = 'No favourites yet.';
        if (emptyHint) emptyHint.textContent = isSkillsView ? 'Star skills from the list to add them here.' : 'Star prompts from the list to add them here.';
        if (emptyBtn) emptyBtn.style.display = 'none';
      } else {
        if (firstP) firstP.textContent = isSkillsView ? 'No skills yet.' : 'No prompts yet.';
        if (emptyHint) emptyHint.textContent = isSkillsView ? 'Add a skill to start building your library.' : 'Favorite prompts on SharePoint or add your own.';
        if (emptyBtn) emptyBtn.style.display = '';
      }
    }
    return;
  }

  const limit = showAll ? items.length : popupSettings.pageSize;
  const toShow = items.slice(0, limit);
  const moreCount = items.length - limit;

  listContainer.classList.toggle('view-list', popupSettings.viewMode === 'list');
  listContainer.classList.toggle('view-card', popupSettings.viewMode === 'card');
  listContainer.classList.toggle('view-card-grid', popupSettings.viewMode === 'card-grid');

  const renderViewMode = popupSettings.viewMode === 'card-grid' ? 'card' : popupSettings.viewMode;
  const favSet = new Set(isSkillsView ? skillFavouriteIds : favouriteIds);
  toShow.forEach((p) => {
    const el = isSkillsView
      ? renderOneSkill(p, renderViewMode, tagColors, favSet.has(p.id))
      : renderOnePrompt(p, renderViewMode, tagColors, favSet.has(p.id));
    el.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      showDetailView(p);
    });
    listContainer.appendChild(el);
  });

  if (moreCount > 0) {
    const linkWrap = document.createElement('div');
    linkWrap.className = 'view-all-wrap';
    linkWrap.innerHTML = `<button type="button" class="link view-all-link">View all (${moreCount} more)</button>`;
    linkWrap.querySelector('.view-all-link').addEventListener('click', () => {
      showAll = true;
      filterPrompts();
    });
    listContainer.appendChild(linkWrap);
  } else if (showAll && prompts.length > popupSettings.pageSize) {
    const linkWrap = document.createElement('div');
    linkWrap.className = 'view-all-wrap';
    linkWrap.innerHTML = `<button type="button" class="link view-all-link">Show less</button>`;
    linkWrap.querySelector('.view-all-link').addEventListener('click', () => {
      showAll = false;
      filterPrompts();
    });
    listContainer.appendChild(linkWrap);
  }

  listContainer.querySelectorAll('.btn-copy').forEach((btn) => {
    btn.addEventListener('click', () => handleCopy(btn.dataset.id));
  });
  listContainer.querySelectorAll('.btn-copy-skill').forEach((btn) => {
    btn.addEventListener('click', () => handleCopySkill(btn.dataset.id));
  });
  if (isSkillsView) {
    listContainer.querySelectorAll('.btn-edit-skill').forEach((btn) => {
      btn.addEventListener('click', () => openEditSkill(btn.dataset.id));
    });
    listContainer.querySelectorAll('.btn-delete-skill').forEach((btn) => {
      btn.addEventListener('click', () => confirmRemoveSkill(btn.dataset.id));
    });
  } else {
    listContainer.querySelectorAll('.btn-edit').forEach((btn) => {
      btn.addEventListener('click', () => openEdit(btn.dataset.id));
    });
    listContainer.querySelectorAll('.btn-delete').forEach((btn) => {
      btn.addEventListener('click', () => confirmRemove(btn.dataset.id));
    });
  }
  listContainer.querySelectorAll('.btn-favourite').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!btn.dataset.id) return;
      if (isSkillsView) {
        await toggleSkillFavourite(btn.dataset.id);
        skillFavouriteIds = await getSkillFavourites();
      } else {
        await toggleFavourite(btn.dataset.id);
        favouriteIds = await getFavourites();
      }
      filterPrompts();
    });
  });
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const icons = {
  copy: '<svg class="btn-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  edit: '<svg class="btn-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  remove: '<svg class="btn-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>',
};

function getTagsFromItems(items) {
  const set = new Set();
  (items || []).forEach((item) => (item.tags || []).forEach((t) => t && set.add(t)));
  return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

function populateTagFilter() {
  const wrap = $('tag-filter-wrap');
  if (!tagFilterEl) return;
  const selected = tagFilterEl.value;
  const isSkillsView = activeView === 'skills';
  const tags = getTagsFromItems(isSkillsView ? allSkills : allPrompts);
  if (wrap) wrap.hidden = tags.length === 0;
  tagFilterEl.innerHTML = `<option value="">${isSkillsView ? 'All skills' : 'All prompts'}</option>` + tags.map((t) => `<option value="${escapeAttr(t)}">${escapeHtml(t)}</option>`).join('');
  if (tags.includes(selected)) tagFilterEl.value = selected;
  else tagFilterEl.value = '';
}

function filterPrompts() {
  const q = (searchEl.value || '').trim().toLowerCase();
  const selectedTag = tagFilterEl && tagFilterEl.value ? tagFilterEl.value : '';
  const isSkillsView = activeView === 'skills';
  let filtered = isSkillsView ? allSkills : allPrompts;
  if (showFavouritesOnly) {
    const favSet = new Set(isSkillsView ? skillFavouriteIds : favouriteIds);
    filtered = filtered.filter((p) => favSet.has(p.id));
  }
  if (selectedTag) {
    filtered = filtered.filter((p) => Array.isArray(p.tags) && p.tags.includes(selectedTag));
  }
  if (q) {
    filtered = filtered.filter(
      (item) =>
        (item.title || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.content || '').toLowerCase().includes(q)
    );
  }
  renderList(filtered);
}

async function load() {
  const [theme, themePreset] = await Promise.all([getTheme(), getThemePreset()]);
  const resolved = resolveTheme(theme);
  const preset = THEME_PRESET_OPTIONS.includes(themePreset) ? themePreset : DEFAULT_THEME_PRESET;
  document.documentElement.dataset.themePreset = preset;
  document.documentElement.dataset.theme = resolved;
  if (preset === 'custom') {
    const [customLight, customDark] = await Promise.all([getCustomThemeLight(), getCustomThemeDark()]);
    applyCustomThemeStyle(customLight, customDark);
  } else {
    removeCustomThemeStyle();
  }
  const [customHeaderEnabled, customHeaderPrefix, customHeaderStyle] = await Promise.all([getCustomHeaderEnabled(), getCustomHeaderPrefix(), getCustomHeaderStyle()]);
  const headerTitle = getHeaderDisplayTitle(customHeaderEnabled, customHeaderPrefix, customHeaderStyle);
  document.title = headerTitle;
  const h1 = document.querySelector('.header .title');
  if (h1) h1.textContent = headerTitle;
  [popupSettings, allPrompts, allSkills, tagColors, favouriteIds, skillFavouriteIds] = await Promise.all([
    getPopupSettings(),
    getPrompts(),
    getSkills(),
    getTagColors(),
    getFavourites(),
    getSkillFavourites(),
  ]);
  await applyPopupHeaderIcon(popupSettings);
  showAll = false;
  if (isFirstLoad) {
    if (popupSettings.defaultView === 'skills' || popupSettings.defaultView === 'skillFavourites') {
      activeView = 'skills';
      showFavouritesOnly = popupSettings.defaultView === 'skillFavourites';
    } else {
      activeView = 'prompts';
      showFavouritesOnly = popupSettings.defaultView === 'favourites';
    }
    isFirstLoad = false;
  }
  updateViewDots();
  searchEl.placeholder = activeView === 'skills' ? 'Search by title or skill content…' : 'Search by title or content…';
  searchEl.setAttribute('aria-label', activeView === 'skills' ? 'Search skills' : 'Search prompts');
  searchEl.title = activeView === 'skills' ? 'Search by title, description or skill content' : 'Search by title, description or content';
  populateTagFilter();
  updateFavouritesButton();
  filterPrompts();
}

/**
 * Set header logo img src from popup "Use custom icon" + icon preset/custom. Call after popupSettings is loaded.
 * @param {{ useCustomIcon?: boolean }} popupSettings
 */
async function applyPopupHeaderIcon(popupSettings) {
  const lightEl = document.querySelector('.header .header-logo-light');
  const darkEl = document.querySelector('.header .header-logo-dark');
  if (!lightEl || !darkEl) return;
  let lightSrc = chrome.runtime.getURL('icons/icon48.png');
  let darkSrc = chrome.runtime.getURL('icons/icon48_dm.png');
  if (popupSettings.useCustomIcon) {
    const display = await getFloatingMenuDisplaySettings();
    const preset = display.iconPreset;
    if (preset === 'preset2' || preset === 'preset3') {
      const option = ICON_PRESET_OPTIONS.find((o) => o.id === preset);
      if (option?.light) lightSrc = chrome.runtime.getURL(option.light);
      if (option?.dark) darkSrc = chrome.runtime.getURL(option.dark);
    } else if (preset === 'custom' && display.fabIcon) {
      lightSrc = display.fabIcon;
      darkSrc = display.fabIconDark || display.fabIcon;
    }
  }
  lightEl.src = lightSrc;
  darkEl.src = darkSrc;
}

async function handleCopy(id) {
  const p = allPrompts.find((x) => x.id === id);
  if (!p) return;
  try {
    const skills = await getSkills();
    const attachedSkills = skills.filter((skill) => Array.isArray(p.skillIds) && p.skillIds.includes(skill.id));
    await navigator.clipboard.writeText(composePromptOutput(p, attachedSkills, 'copy'));
    await setLastCopied(id);
    trackEvent(ANALYTICS_EVENTS.PROMPT_COPIED, { source: 'popup' });
    showToast('Prompt copied to clipboard');
  } catch {
    showToast('Copy failed', 'error');
  }
}

async function handleCopySkill(id) {
  const skill = allSkills.find((x) => x.id === id);
  if (!skill) return;
  try {
    await navigator.clipboard.writeText(buildSkillsAttachment([skill]));
    trackEvent(ANALYTICS_EVENTS.SKILL_COPIED, { source: 'popup' });
    showToast('Skill copied to clipboard');
  } catch {
    showToast('Copy failed', 'error');
  }
}

function showDetailView(p) {
  if (!p || !detailView || !detailTitle || !detailContent) return;
  selectedPromptId = p.id;
  const isSkillsView = activeView === 'skills';
  detailTitle.textContent = p.title || 'Untitled';
  detailContent.textContent = p.content || '';
  if (detailContentLabel) detailContentLabel.textContent = isSkillsView ? 'Skill' : 'Prompt';
  if (detailCopy) { detailCopy.title = isSkillsView ? 'Copy skill to clipboard' : 'Copy prompt to clipboard'; detailCopy.setAttribute('aria-label', detailCopy.title); }
  if (detailEdit) { detailEdit.title = isSkillsView ? 'Edit this skill' : 'Edit this prompt'; detailEdit.setAttribute('aria-label', detailEdit.title); }

  if (detailDescriptionWrap && detailDescription) {
    const desc = (p.description || '').trim();
    if (desc) {
      detailDescription.textContent = desc;
      detailDescriptionWrap.hidden = false;
    } else {
      detailDescriptionWrap.hidden = true;
    }
  }
  if (detailTagsWrap && detailTags) {
    const tags = Array.isArray(p.tags) ? p.tags.filter(Boolean) : [];
    if (tags.length > 0) {
      detailTags.innerHTML = '';
      tags.forEach((t) => {
        const pill = document.createElement('span');
        pill.className = 'tag-pill detail-tag-pill';
        pill.textContent = t;
        const color = tagColors[t] || DEFAULT_TAG_COLOR;
        pill.style.background = color;
        pill.style.color = '#fff';
        detailTags.appendChild(pill);
      });
      detailTagsWrap.hidden = false;
    } else {
      detailTagsWrap.hidden = true;
    }
  }

  if (listWrap) listWrap.setAttribute('hidden', '');
  if (searchWrap) searchWrap.hidden = true;
  if (tagFilterWrap) tagFilterWrap.hidden = true;
  detailView.removeAttribute('hidden');
  detailBack?.focus();
}

function hideDetailView() {
  selectedPromptId = null;
  detailView.setAttribute('hidden', '');
  if (listWrap) listWrap.removeAttribute('hidden');
  if (searchWrap) searchWrap.hidden = false;
  populateTagFilter();
  filterPrompts();
}

function openAdd() {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    const windowId = tabs[0]?.windowId;
    chrome.storage.local.get(STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR, (result) => {
      const surfacePreference = formBehaviorToSurfacePreference(result?.[STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR]);
      chrome.runtime.sendMessage({
        type: 'OPEN_PROMPT_PANEL',
        state: { chooseType: true, surfacePreference, analyticsSource: 'popup' },
        windowId,
      });
      window.close();
    });
  });
}

function openEdit(id) {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    const windowId = tabs[0]?.windowId;
    chrome.storage.local.get(STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, (result) => {
      const surfacePreference = formBehaviorToSurfacePreference(result?.[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]);
      chrome.runtime.sendMessage({
        type: 'OPEN_PROMPT_PANEL',
        state: { editId: id, surfacePreference, analyticsSource: 'popup' },
        windowId,
      });
      window.close();
    });
  });
}

function confirmRemove(id) {
  const p = allPrompts.find((x) => x.id === id);
  confirmMessage.textContent = p
    ? `Remove "${(p.title || 'Untitled').slice(0, 50)}${p.title && p.title.length > 50 ? '…' : ''}"?`
    : 'Remove this prompt?';
  modalConfirm.showModal();
  modalConfirm.dataset.pendingId = id || '';
  modalConfirm.dataset.pendingType = 'prompt';
}

function confirmRemoveSkill(id) {
  const s = allSkills.find((x) => x.id === id);
  confirmMessage.textContent = s
    ? `Remove "${(s.title || 'Untitled').slice(0, 50)}${s.title && s.title.length > 50 ? '…' : ''}"?`
    : 'Remove this skill?';
  modalConfirm.showModal();
  modalConfirm.dataset.pendingId = id || '';
  modalConfirm.dataset.pendingType = 'skill';
}

async function handleConfirmOk() {
  const id = modalConfirm.dataset.pendingId;
  const type = modalConfirm.dataset.pendingType;
  modalConfirm.close();
  modalConfirm.removeAttribute('data-pending-id');
  modalConfirm.removeAttribute('data-pending-type');
  if (id) {
    if (type === 'skill') await removeSkill(id);
    else await removePrompt(id);
    showToast('Removed');
    await load();
  }
}

function openEditSkill(id) {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    const windowId = tabs[0]?.windowId;
    chrome.storage.local.get(STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, (result) => {
      const surfacePreference = formBehaviorToSurfacePreference(result?.[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]);
      chrome.runtime.sendMessage({
        type: 'OPEN_PROMPT_PANEL',
        state: { editId: id, itemType: 'skill', surfacePreference, analyticsSource: 'popup' },
        windowId,
      });
      window.close();
    });
  });
}

function openSettings() {
  chrome.runtime.openOptionsPage();
}

function updateFavouritesButton() {
  const btn = $('btn-favourites');
  if (!btn) return;
  btn.classList.toggle('active', showFavouritesOnly);
  const noun = activeView === 'skills' ? 'skills' : 'prompts';
  btn.setAttribute('aria-label', showFavouritesOnly ? `Show all ${noun}` : 'Show favourites');
  btn.setAttribute('title', showFavouritesOnly ? 'Show all' : 'Favourites');
}

function updateViewDots() {
  if (viewDotPrompts) {
    const isActive = activeView === 'prompts';
    viewDotPrompts.classList.toggle('is-active', isActive);
    viewDotPrompts.setAttribute('aria-selected', String(isActive));
  }
  if (viewDotSkills) {
    const isActive = activeView === 'skills';
    viewDotSkills.classList.toggle('is-active', isActive);
    viewDotSkills.setAttribute('aria-selected', String(isActive));
  }
}

function setActiveView(nextView) {
  if (nextView !== 'prompts' && nextView !== 'skills') return;
  activeView = nextView;
  showAll = false;
  selectedPromptId = null;
  if (detailView) detailView.setAttribute('hidden', '');
  if (listWrap) listWrap.removeAttribute('hidden');
  if (searchWrap) searchWrap.hidden = false;
  searchEl.placeholder = nextView === 'skills' ? 'Search by title or skill content…' : 'Search by title or content…';
  searchEl.setAttribute('aria-label', nextView === 'skills' ? 'Search skills' : 'Search prompts');
  searchEl.title = nextView === 'skills' ? 'Search by title, description or skill content' : 'Search by title, description or content';
  updateViewDots();
  populateTagFilter();
  updateFavouritesButton();
  filterPrompts();
}

// Event bindings
searchEl.addEventListener('input', () => {
  showAll = false;
  filterPrompts();
});
searchEl.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    searchEl.value = '';
    showAll = false;
    filterPrompts();
  }
});
if (tagFilterEl) {
  tagFilterEl.addEventListener('change', () => {
    showAll = false;
    filterPrompts();
  });
}

$('btn-add').addEventListener('click', openAdd);
$('btn-add-empty').addEventListener('click', openAdd);
$('btn-favourites').addEventListener('click', () => {
  showFavouritesOnly = !showFavouritesOnly;
  showAll = false;
  updateFavouritesButton();
  filterPrompts();
});
$('btn-settings').addEventListener('click', openSettings);
viewDotPrompts?.addEventListener('click', () => setActiveView('prompts'));
viewDotSkills?.addEventListener('click', () => setActiveView('skills'));

detailBack?.addEventListener('click', hideDetailView);
detailCopy?.addEventListener('click', () => {
  if (!selectedPromptId) return;
  if (activeView === 'skills') handleCopySkill(selectedPromptId);
  else handleCopy(selectedPromptId);
});
detailEdit?.addEventListener('click', () => {
  if (!selectedPromptId) return;
  if (activeView === 'skills') openEditSkill(selectedPromptId);
  else openEdit(selectedPromptId);
});

$('confirm-cancel').addEventListener('click', () => modalConfirm.close());
$('confirm-ok').addEventListener('click', handleConfirmOk);

modalConfirm.addEventListener('cancel', () => modalConfirm.close());

// Footer version
const versionEl = $('popup-version');
if (versionEl && chrome.runtime?.getManifest) {
  const manifest = chrome.runtime.getManifest();
  versionEl.textContent = `v${manifest.version || '0.2.0'}`;
}

// Keyboard: Escape closes confirm modal or detail view
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (modalConfirm.open) modalConfirm.close();
  else if (selectedPromptId) hideDetailView();
});

load();
