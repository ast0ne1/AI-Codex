/**
 * Full-page Add/Edit prompt form (opens in a new tab from the popup).
 * URL: prompt-form.html or prompt-form.html?id=<promptId>
 */
import {
  getPrompts,
  getSkills,
  addPrompt,
  addSkill,
  updatePrompt,
  updateSkill,
  createPrompt,
  createSkill,
  getTheme,
  getThemePreset,
  getCustomThemeLight,
  getCustomThemeDark,
  getPopupSettings,
  getFloatingMenuDisplaySettings,
  getAllTags,
  getTagColors,
  setTagColor,
  getSkillsEnabled,
} from './src/storage.js';
import { DEFAULT_TAG_COLOR, ICON_PRESET_OPTIONS, THEME_PRESET_OPTIONS, DEFAULT_THEME_PRESET, STORAGE_KEYS } from './src/config/constants.js';
import { trackEvent } from './src/analytics.js';
import { ANALYTICS_EVENTS } from './src/analytics-events.js';
import { applyCustomThemeStyle, removeCustomThemeStyle } from './src/theme.js';

function resolveTheme(pref) {
  if (pref === 'dark' || pref === 'light') return pref;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function formatLastUpdated(updatedAt) {
  const d = new Date(updatedAt);
  const date = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${date}, ${time}`;
}

async function applyTheme() {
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
}

async function applySidePanelHeaderIcon() {
  const lightEl = document.querySelector('.header .header-logo-light');
  const darkEl = document.querySelector('.header .header-logo-dark');
  if (!lightEl || !darkEl) return;
  let lightSrc = chrome.runtime.getURL('icons/icon48.png');
  let darkSrc = chrome.runtime.getURL('icons/icon48_dm.png');
  const [popupSettings, display] = await Promise.all([getPopupSettings(), getFloatingMenuDisplaySettings()]);
  const useCustom = popupSettings.useCustomIcon === true || display.contextMenuUseCustomIcon === true;
  if (useCustom) {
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

const form = document.getElementById('form-prompt');
const formTitle = document.getElementById('form-title');
const formId = document.getElementById('form-id');
const typeChooser = document.getElementById('type-chooser');
const chooseTypePromptBtn = document.getElementById('choose-type-prompt');
const chooseTypeSkillBtn = document.getElementById('choose-type-skill');
const formTitleLabel = document.getElementById('form-title-label');
const formDescriptionLabel = document.getElementById('form-description-label');
const formSkillsField = document.getElementById('form-skills-field');
const formContentLabel = document.getElementById('form-content-label');
const formInputTitle = document.getElementById('form-input-title');
const formInputDescription = document.getElementById('form-input-description');
const formTagsContainer = document.getElementById('form-tags-container');
const formTagNew = document.getElementById('form-tag-new');
const formTagAddBtn = document.getElementById('form-tag-add');
const formSkillsContainer = document.getElementById('form-skills-container');
const formInputContent = document.getElementById('form-input-content');
const formLastUpdatedEl = document.getElementById('form-last-updated');
const formLastUpdatedDateEl = document.getElementById('form-last-updated-date');
const successMessage = document.getElementById('success-message');
const successText = document.getElementById('success-text');
const successDone = document.getElementById('success-done');
const successAddAnother = document.getElementById('success-add-another');
const formCancelBtn = document.getElementById('form-cancel');
const formSubmitBtn = document.getElementById('form-submit');
const insertVariableBtn = document.getElementById('btn-insert-variable');
const expandFormBtn = document.getElementById('btn-expand-form');
const formVariableHintEl = document.querySelector('.form-variable-hint');

const params = new URLSearchParams(window.location.search);
const FORM_STATE_KEY = STORAGE_KEYS.PROMPT_FORM_STATE;
const PREFILL_KEY = 'promptFormPrefill';
const isExpandedView = params.get('expanded') === '1';
const isDetachedEmbed = params.get('embed') === 'detached';

if (isExpandedView) {
  document.body.classList.add('expanded-window');
}

if (isDetachedEmbed) {
  document.documentElement.classList.add('embedded-detached-root');
  document.body.classList.add('embedded-detached');
}

function updateExpandedWindowState(state) {
  if (!isExpandedView) return;
  document.body.classList.toggle('expanded-state-chooser', state === 'chooser');
  document.body.classList.toggle('expanded-state-form', state === 'form');
  document.body.classList.toggle('expanded-state-success', state === 'success');
}

const ADD_ITEM_ANALYTICS_SOURCES = new Set(['float-ui', 'popup', 'context-menu', 'options']);

let editId = params.get('id');
let fromClipboard = params.get('from') === 'clipboard';
let fromFloatUi = false;
/** @type {'' | 'float-ui' | 'popup' | 'context-menu' | 'options'} */
let analyticsSource = '';
let readOnly = params.get('readOnly') === '1';
let itemType = 'prompt';
let skillsEnabled = true;
let chooseTypeOnOpen = false;
let hostWindowId = null;

function normalizePanelState(state = {}) {
  const src = state.analyticsSource;
  const normalizedSource =
    src === 'float-ui' || src === 'popup' || src === 'context-menu' || src === 'options' ? src : '';
  return {
    editId: typeof state.editId === 'string' && state.editId ? state.editId : null,
    fromClipboard: state.fromClipboard === true,
    fromFloatUi: state.fromFloatUi === true,
    analyticsSource: normalizedSource,
    readOnly: state.readOnly === true,
    itemType: state.itemType === 'skill' ? 'skill' : 'prompt',
    chooseType: state.chooseType === true,
    hostWindowId: typeof state.hostWindowId === 'number' ? state.hostWindowId : null,
    title: typeof state.title === 'string' ? state.title : '',
    description: typeof state.description === 'string' ? state.description : '',
    content: typeof state.content === 'string' ? state.content : (typeof state.prefill === 'string' ? state.prefill : ''),
    tags: Array.isArray(state.tags) ? state.tags.filter(Boolean) : [],
    skillIds: Array.isArray(state.skillIds) ? state.skillIds.filter(Boolean) : [],
  };
}

function hasDraftValues(state) {
  return Boolean(state.title || state.description || state.content || state.tags.length || state.skillIds.length);
}

function setPanelIdentity(state) {
  editId = state.editId;
  fromClipboard = state.fromClipboard;
  fromFloatUi = state.fromFloatUi;
  analyticsSource = state.analyticsSource || '';
  readOnly = state.readOnly;
  itemType = state.itemType;
  chooseTypeOnOpen = state.chooseType === true && !state.editId && state.readOnly !== true;
  hostWindowId = state.hostWindowId;
  formId.value = state.editId || '';
}

function applyItemType() {
  const isSkill = itemType === 'skill';
  const isReadOnly = readOnly === true;
  if (formTitle) {
    formTitle.textContent = isReadOnly
      ? (isSkill ? 'Open skill' : 'Open prompt')
      : editId
        ? (isSkill ? 'Edit skill' : 'Edit prompt')
        : (isSkill ? 'Add skill' : 'Add prompt');
  }
  document.title = `${formTitle?.textContent || 'AI Codex'} – AI Codex`;
  if (formTitleLabel) formTitleLabel.textContent = isSkill ? 'Name' : 'Title';
  if (formDescriptionLabel) formDescriptionLabel.textContent = 'Description';
  if (formContentLabel) formContentLabel.textContent = isSkill ? 'Skill content' : 'Prompt text';
  if (formInputTitle) formInputTitle.placeholder = isSkill ? 'Skill name' : 'Prompt name';
  if (formInputDescription) formInputDescription.placeholder = 'Description (optional)';
  if (formInputContent) {
    formInputContent.placeholder = isSkill
      ? 'Paste or type skill content…'
      : 'Paste or type prompt content… Use {{variableName}} for placeholders filled when inserting.';
  }
  if (formSkillsField) formSkillsField.hidden = isSkill || !skillsEnabled;
  if (insertVariableBtn) insertVariableBtn.hidden = isReadOnly || isSkill;
  if (formVariableHintEl) formVariableHintEl.hidden = isReadOnly || isSkill;
  if (expandFormBtn) expandFormBtn.hidden = isExpandedView || isDetachedEmbed;
}

function applyReadOnlyMode() {
  const isReadOnly = readOnly === true;
  applyItemType();
  if (formInputTitle) formInputTitle.readOnly = isReadOnly;
  if (formInputDescription) formInputDescription.readOnly = isReadOnly;
  if (formInputContent) formInputContent.readOnly = isReadOnly;
  if (formTagNew) {
    formTagNew.readOnly = isReadOnly;
    formTagNew.disabled = isReadOnly;
  }
  if (formTagAddBtn) formTagAddBtn.hidden = isReadOnly;
  if (formSubmitBtn) formSubmitBtn.hidden = isReadOnly;
  if (formCancelBtn) formCancelBtn.textContent = isReadOnly ? 'Close' : 'Cancel';
  formTagsContainer?.querySelectorAll('.tag-pill-selectable, .tag-multiselect-trigger').forEach((el) => {
    if ('disabled' in el) el.disabled = isReadOnly;
  });
  formSkillsContainer?.querySelectorAll('.tag-pill-selectable, .tag-multiselect-trigger').forEach((el) => {
    if ('disabled' in el) el.disabled = isReadOnly;
  });
}

function showTypeChooser() {
  updateExpandedWindowState('chooser');
  if (formTitle) formTitle.textContent = 'Add item';
  document.title = 'Add item – AI Codex';
  if (typeChooser) typeChooser.hidden = false;
  if (form) form.hidden = true;
  if (successMessage) successMessage.hidden = true;
}

function showForm() {
  updateExpandedWindowState('form');
  if (typeChooser) typeChooser.hidden = true;
  if (form) form.hidden = false;
  if (successMessage) successMessage.hidden = true;
}

function showSuccess(message, wasEdit = false) {
  updateExpandedWindowState('success');
  if (typeChooser) typeChooser.hidden = true;
  if (form) form.hidden = true;
  successMessage.hidden = false;
  successText.textContent = message;
  successAddAnother.textContent = wasEdit ? 'Edit another' : 'Add another';
}

function updateFormTagTriggerSummary() {
  if (!formTagsContainer) return;
  const trigger = formTagsContainer.querySelector('.tag-multiselect-trigger');
  const dropdown = formTagsContainer.querySelector('.tag-multiselect-dropdown');
  if (!trigger || !dropdown) return;
  const labelEl = trigger.querySelector('.tag-multiselect-trigger-label');
  const countEl = trigger.querySelector('.tag-multiselect-trigger-count');
  const selectedCount = dropdown.querySelectorAll('.tag-pill-selectable.selected').length;
  if (labelEl) labelEl.textContent = selectedCount ? 'Tags selected' : 'Select tags';
  if (countEl) countEl.textContent = selectedCount ? `${selectedCount} selected` : 'No tags selected';
}

function updateFormSkillTriggerSummary() {
  if (!formSkillsContainer) return;
  const trigger = formSkillsContainer.querySelector('.tag-multiselect-trigger');
  const dropdown = formSkillsContainer.querySelector('.tag-multiselect-dropdown');
  if (!trigger || !dropdown) return;
  const labelEl = trigger.querySelector('.tag-multiselect-trigger-label');
  const countEl = trigger.querySelector('.tag-multiselect-trigger-count');
  const selectedCount = dropdown.querySelectorAll('.tag-pill-selectable.selected').length;
  if (labelEl) labelEl.textContent = selectedCount ? 'Skills attached' : 'Attach skills';
  if (countEl) countEl.textContent = selectedCount ? `${selectedCount} selected` : 'No skills attached';
}

async function populateFormTags(selectedTagNames) {
  if (!formTagsContainer) return;
  const [allTags, tagColors] = await Promise.all([getAllTags(), getTagColors()]);
  const selectedSet = new Set((selectedTagNames || []).filter(Boolean));
  const tagsToShow = [...new Set([...(allTags || []), ...(selectedTagNames || [])].filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  );
  formTagsContainer.innerHTML = '';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'tag-multiselect-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const triggerLabel = document.createElement('span');
  triggerLabel.className = 'tag-multiselect-trigger-label';
  const triggerCount = document.createElement('span');
  triggerCount.className = 'tag-multiselect-trigger-count';
  trigger.appendChild(triggerLabel);
  trigger.appendChild(triggerCount);

  const dropdown = document.createElement('div');
  dropdown.className = 'tag-multiselect-dropdown';
  dropdown.setAttribute('role', 'listbox');

  tagsToShow.forEach((tag) => {
    const selected = selectedSet.has(tag);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `tag-pill tag-pill-selectable ${selected ? 'selected' : ''}`;
    pill.dataset.tag = tag;
    pill.style.background = tagColors[tag] || DEFAULT_TAG_COLOR;
    pill.style.color = '#fff';
    pill.textContent = tag;
    pill.setAttribute('aria-pressed', String(selected));
    pill.addEventListener('click', () => {
      if (readOnly) return;
      const on = pill.classList.toggle('selected');
      pill.setAttribute('aria-pressed', String(on));
      updateFormTagTriggerSummary();
    });
    dropdown.appendChild(pill);
  });

  trigger.addEventListener('click', () => {
    if (readOnly) return;
    const isOpen = formTagsContainer.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(isOpen));
  });

  formTagsContainer.appendChild(trigger);
  formTagsContainer.appendChild(dropdown);
  updateFormTagTriggerSummary();
}

async function populateFormSkills(selectedSkillIds) {
  if (!formSkillsContainer) return;
  const skills = await getSkills();
  const selectedSet = new Set((selectedSkillIds || []).filter(Boolean));
  const skillsToShow = skills.slice().sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' }));
  formSkillsContainer.innerHTML = '';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'tag-multiselect-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const triggerLabel = document.createElement('span');
  triggerLabel.className = 'tag-multiselect-trigger-label';
  const triggerCount = document.createElement('span');
  triggerCount.className = 'tag-multiselect-trigger-count';
  trigger.appendChild(triggerLabel);
  trigger.appendChild(triggerCount);

  const dropdown = document.createElement('div');
  dropdown.className = 'tag-multiselect-dropdown';
  dropdown.setAttribute('role', 'listbox');

  skillsToShow.forEach((skill) => {
    const selected = selectedSet.has(skill.id);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `tag-pill tag-pill-selectable ${selected ? 'selected' : ''}`;
    pill.dataset.skillId = skill.id;
    pill.style.background = selected ? '#1976d2' : DEFAULT_TAG_COLOR;
    pill.style.color = '#fff';
    pill.textContent = skill.title || 'Untitled skill';
    pill.title = skill.description || skill.title || 'Skill';
    pill.setAttribute('aria-pressed', String(selected));
    pill.addEventListener('click', () => {
      if (readOnly) return;
      const on = pill.classList.toggle('selected');
      pill.style.background = on ? '#1976d2' : DEFAULT_TAG_COLOR;
      pill.setAttribute('aria-pressed', String(on));
      updateFormSkillTriggerSummary();
    });
    dropdown.appendChild(pill);
  });

  trigger.addEventListener('click', () => {
    if (readOnly) return;
    const isOpen = formSkillsContainer.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(isOpen));
  });

  formSkillsContainer.appendChild(trigger);
  formSkillsContainer.appendChild(dropdown);
  updateFormSkillTriggerSummary();
}

function getSelectedFormTags() {
  if (!formTagsContainer) return [];
  return Array.from(formTagsContainer.querySelectorAll('.tag-pill-selectable.selected')).map((el) => el.dataset.tag).filter(Boolean);
}

function getSelectedFormSkills() {
  if (!formSkillsContainer) return [];
  return Array.from(formSkillsContainer.querySelectorAll('.tag-pill-selectable.selected')).map((el) => el.dataset.skillId).filter(Boolean);
}

function resolveAddItemAnalyticsSource() {
  if (analyticsSource && ADD_ITEM_ANALYTICS_SOURCES.has(analyticsSource)) return analyticsSource;
  if (fromFloatUi) return 'float-ui';
  return 'popup';
}

function resolveFormAnalyticsSurface() {
  if (isExpandedView) return 'extended';
  if (isDetachedEmbed) return 'inline';
  return 'sidepanel';
}

function getCurrentFormState() {
  return {
    editId: formId.value.trim() || null,
    fromClipboard,
    fromFloatUi,
    analyticsSource,
    readOnly,
    itemType,
    chooseType: !readOnly && !!typeChooser && typeChooser.hidden === false,
    hostWindowId,
    title: formInputTitle.value,
    description: formInputDescription.value,
    content: formInputContent.value,
    tags: getSelectedFormTags(),
    skillIds: itemType === 'prompt' ? getSelectedFormSkills() : [],
  };
}

function requestPanelClose() {
  if (isExpandedView) {
    window.close();
    return;
  }
  if (isDetachedEmbed) {
    try {
      chrome.windows.getCurrent((win) => {
        if (win?.id != null) chrome.windows.remove(win.id, () => {});
      });
    } catch (_) {
      window.close();
    }
    return;
  }
  const targetWindowId = typeof hostWindowId === 'number' ? hostWindowId : null;
  chrome.runtime.sendMessage({ type: 'CLOSE_PROMPT_PANEL', windowId: targetWindowId }).catch(() => {
    chrome.windows.getCurrent((currentWindow) => {
      chrome.runtime.sendMessage({ type: 'CLOSE_PROMPT_PANEL', windowId: currentWindow?.id }).catch(() => {
        window.close();
      });
    });
  });
}

function expandFormView() {
  const state = getCurrentFormState();
  chrome.storage.session.set({ [FORM_STATE_KEY]: state }, () => {
    const url = chrome.runtime.getURL('prompt-form.html?expanded=1');
    const opened = window.open(url, '_blank', 'popup=yes,width=1040,height=860');
    if (opened) {
      if (isDetachedEmbed) {
        chrome.windows.getCurrent((win) => {
          if (win?.id != null) chrome.windows.remove(win.id, () => {});
        });
      } else {
        chrome.runtime.sendMessage({ type: 'CLOSE_PROMPT_PANEL', windowId: hostWindowId }).catch(() => {
          chrome.windows.getCurrent((currentWindow) => {
            chrome.runtime.sendMessage({ type: 'CLOSE_PROMPT_PANEL', windowId: currentWindow?.id }).catch(() => {});
          });
        });
      }
      return;
    }
    chrome.runtime.sendMessage({ type: 'OPEN_EXPANDED_PROMPT_FORM', state, windowId: hostWindowId }).catch(() => {});
    if (isDetachedEmbed) {
      chrome.windows.getCurrent((win) => {
        if (win?.id != null) chrome.windows.remove(win.id, () => {});
      });
    }
  });
}

async function hydratePanelState(rawState) {
  const state = normalizePanelState(rawState);
  const selectedTags = [];
  const selectedSkillIds = [];
  setPanelIdentity(state);

  formInputTitle.value = '';
  formInputDescription.value = '';
  formInputContent.value = '';
  formTagNew.value = '';

  const pasteWrap = document.getElementById('paste-clipboard-wrap');
  if (pasteWrap) pasteWrap.hidden = !fromClipboard;

  const hasDraft = hasDraftValues(state);
  if (hasDraft) {
    formInputTitle.value = state.title;
    formInputDescription.value = state.description;
    formInputContent.value = state.content;
    selectedTags.push(...state.tags);
    selectedSkillIds.push(...state.skillIds);
    if (formLastUpdatedEl) formLastUpdatedEl.hidden = true;
  } else if (editId) {
    if (itemType === 'skill') {
      const skill = (await getSkills()).find((x) => x.id === editId);
      if (skill) {
        formId.value = skill.id;
        formInputTitle.value = skill.title || '';
        formInputDescription.value = skill.description || '';
        formInputContent.value = skill.content || '';
        selectedTags.push(...(Array.isArray(skill.tags) ? skill.tags : []));
      }
      if (formLastUpdatedEl) formLastUpdatedEl.hidden = true;
    } else {
      const prompt = (await getPrompts()).find((x) => x.id === editId);
      if (prompt) {
        formId.value = prompt.id;
        formInputTitle.value = prompt.title || '';
        formInputDescription.value = prompt.description || '';
        formInputContent.value = prompt.content || '';
        selectedTags.push(...(Array.isArray(prompt.tags) ? prompt.tags : []));
        selectedSkillIds.push(...(Array.isArray(prompt.skillIds) ? prompt.skillIds : []));
        if (formLastUpdatedEl && formLastUpdatedDateEl && typeof prompt.updatedAt === 'number') {
          formLastUpdatedDateEl.textContent = formatLastUpdated(prompt.updatedAt);
          formLastUpdatedEl.hidden = false;
        }
      } else if (formLastUpdatedEl) {
        formLastUpdatedEl.hidden = true;
      }
    }
  } else {
    if (state.content) formInputContent.value = state.content;
    if (fromClipboard) {
      if (pasteWrap) pasteWrap.hidden = true;
      const tryClipboard = async () => {
        try {
          const text = await navigator.clipboard.readText();
          if (text != null && text.length > 0) {
            formInputContent.value = text;
            return true;
          }
        } catch (_) {}
        return false;
      };
      if (!(await tryClipboard())) {
        for (const delay of [150, 400]) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          if (await tryClipboard()) break;
        }
      }
      if (pasteWrap && !formInputContent.value.trim()) pasteWrap.hidden = false;
    } else if (formLastUpdatedEl) {
      formLastUpdatedEl.hidden = true;
    }
  }

  await populateFormTags(selectedTags);
  await populateFormSkills(selectedSkillIds);
  applyReadOnlyMode();

  if (chooseTypeOnOpen && !editId && !readOnly) {
    showTypeChooser();
    chooseTypePromptBtn?.focus();
  } else {
    showForm();
    formInputTitle.focus();
  }
}

async function loadPrompt() {
  skillsEnabled = await getSkillsEnabled();
  let panelState = normalizePanelState({
    editId,
    fromClipboard,
    readOnly,
    itemType,
  });
  try {
    const session = await new Promise((resolve) => {
      chrome.storage.session.get([FORM_STATE_KEY, PREFILL_KEY], resolve);
    });
    const state = session[FORM_STATE_KEY];
    if (state && typeof state === 'object') {
      panelState = normalizePanelState(state);
      chrome.storage.session.remove(FORM_STATE_KEY);
    }
    const prefill = session[PREFILL_KEY];
    if (typeof prefill === 'string' && prefill.length > 0 && !panelState.content) {
      panelState.content = prefill;
      chrome.storage.session.remove(PREFILL_KEY);
    }
  } catch (_) {}
  await hydratePanelState(panelState);
}

async function applyPanelState(state) {
  if (!state || typeof state !== 'object') return;
  await hydratePanelState(state);
}

async function handleSubmit(e) {
  e.preventDefault();
  if (readOnly) return;
  const title = formInputTitle.value.trim();
  const description = formInputDescription.value.trim();
  const tags = getSelectedFormTags();
  const skillIds = getSelectedFormSkills();
  const content = formInputContent.value.trim();
  if (!title || !content) return;

  const id = formId.value.trim();
  if (id) {
    if (itemType === 'skill') {
      await updateSkill(id, { title, description, tags, content });
      if (formLastUpdatedEl) formLastUpdatedEl.hidden = true;
      showSuccess('Skill updated. You can close this window or edit again.', true);
    } else {
      const updated = await updatePrompt(id, { title, description, tags, skillIds, content });
      if (formLastUpdatedEl && formLastUpdatedDateEl && updated && typeof updated.updatedAt === 'number') {
        formLastUpdatedDateEl.textContent = formatLastUpdated(updated.updatedAt);
        formLastUpdatedEl.hidden = false;
      }
      showSuccess('Prompt updated. You can close this window or edit again.', true);
    }
    return;
  }

  if (itemType === 'skill') {
    const result = await addSkill(createSkill({ title, description, tags, content, source: 'custom' }));
    if (!result?.added) {
      successMessage.hidden = true;
      showForm();
      successText.textContent = '';
      return;
    }
    trackEvent(ANALYTICS_EVENTS.SKILL_ADDED, {
      type: 'adhoc',
      source: resolveAddItemAnalyticsSource(),
      surface: resolveFormAnalyticsSurface(),
    });
    showSuccess('Skill saved. Add another or close this window.');
    return;
  }

  const result = await addPrompt(createPrompt({ title, description, tags, skillIds, content, source: 'custom' }));
  if (!result.added) {
    successMessage.hidden = true;
    showForm();
    successText.textContent = '';
    return;
  }
  trackEvent(ANALYTICS_EVENTS.PROMPT_ADDED, {
    type: 'adhoc',
    source: resolveAddItemAnalyticsSource(),
    surface: resolveFormAnalyticsSurface(),
  });
  showSuccess('Prompt saved. Add another or close this window.');
}

function handleCancel() {
  requestPanelClose();
}

function handleDone() {
  requestPanelClose();
}

async function handleAddAnother() {
  readOnly = false;
  chooseTypeOnOpen = true;
  itemType = 'prompt';
  editId = null;
  fromClipboard = false;
  formId.value = '';
  formInputTitle.value = '';
  formInputDescription.value = '';
  formInputContent.value = '';
  formTagNew.value = '';
  if (formLastUpdatedEl) formLastUpdatedEl.hidden = true;
  await populateFormTags([]);
  await populateFormSkills([]);
  applyReadOnlyMode();
  showTypeChooser();
  chooseTypePromptBtn?.focus();
}

async function addNewTagInForm() {
  if (readOnly) return;
  const name = formTagNew.value.trim();
  if (!name || !formTagsContainer) return;
  const existing = Array.from(formTagsContainer.querySelectorAll('.tag-pill-selectable')).find((el) => el.dataset.tag === name);
  if (existing) {
    existing.classList.add('selected');
    existing.setAttribute('aria-pressed', 'true');
  } else {
    await setTagColor(name, DEFAULT_TAG_COLOR);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'tag-pill tag-pill-selectable selected';
    pill.dataset.tag = name;
    pill.style.background = DEFAULT_TAG_COLOR;
    pill.style.color = '#fff';
    pill.textContent = name;
    pill.setAttribute('aria-pressed', 'true');
    pill.addEventListener('click', () => {
      if (readOnly) return;
      const on = pill.classList.toggle('selected');
      pill.setAttribute('aria-pressed', String(on));
      updateFormTagTriggerSummary();
    });
    const dropdown = formTagsContainer.querySelector('.tag-multiselect-dropdown');
    (dropdown || formTagsContainer).appendChild(pill);
  }
  formTagNew.value = '';
  updateFormTagTriggerSummary();
}

function insertVariable() {
  if (readOnly || itemType === 'skill') return;
  const el = formInputContent;
  if (!el) return;
  el.focus();
  const start = el.selectionStart;
  const end = el.selectionEnd;
  const text = el.value;
  const selected = text.slice(start, end);
  let newText;
  let newStart;
  let newEnd;
  if (selected.length > 0) {
    newText = text.slice(0, start) + '{{' + selected + '}}' + text.slice(end);
    newStart = start + 2;
    newEnd = start + 2 + selected.length;
  } else {
    const placeholder = 'variableName';
    newText = text.slice(0, start) + '{{' + placeholder + '}}' + text.slice(end);
    newStart = start + 2;
    newEnd = start + 2 + placeholder.length;
  }
  el.value = newText;
  el.setSelectionRange(newStart, newEnd);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'PROMPT_PANEL_STATE_CHANGED' && msg.state) {
    applyPanelState(msg.state);
  }
});

form.addEventListener('submit', handleSubmit);
formCancelBtn?.addEventListener('click', handleCancel);
successDone.addEventListener('click', handleDone);
successAddAnother.addEventListener('click', handleAddAnother);
expandFormBtn?.addEventListener('click', expandFormView);
chooseTypePromptBtn?.addEventListener('click', () => {
  itemType = 'prompt';
  chooseTypeOnOpen = false;
  editId = null;
  formId.value = '';
  applyReadOnlyMode();
  showForm();
  formInputTitle.focus();
});
chooseTypeSkillBtn?.addEventListener('click', () => {
  itemType = 'skill';
  chooseTypeOnOpen = false;
  editId = null;
  formId.value = '';
  applyReadOnlyMode();
  showForm();
  formInputTitle.focus();
});
formTagAddBtn.addEventListener('click', () => addNewTagInForm());
formTagNew.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addNewTagInForm();
  }
});
document.getElementById('paste-clipboard-btn')?.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text != null) formInputContent.value = text;
    const wrap = document.getElementById('paste-clipboard-wrap');
    if (wrap) wrap.hidden = true;
  } catch (_) {}
});
document.getElementById('btn-insert-variable')?.addEventListener('click', insertVariable);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  e.preventDefault();
  e.stopPropagation();
  handleCancel();
});

applyTheme().then(() => applySidePanelHeaderIcon());
loadPrompt();
