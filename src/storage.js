/**
 * Local storage layer for prompts and list URLs.
 * Uses chrome.storage.local; safe for use from popup and content script.
 */

import {
  STORAGE_KEYS,
  MAX_PROMPT_VERSIONS,
  MAX_SKILL_VERSIONS,
  DEFAULT_COLUMN_MAP,
  DEFAULT_POPUP_PAGE_SIZE,
  DEFAULT_POPUP_VIEW_MODE,
  DEFAULT_VARIABLE_USAGE_MODE,
  DEFAULT_VARIABLE_PLACEHOLDER_MODE,
  DEFAULT_POPUP_USE_CUSTOM_ICON,
  DEFAULT_THEME,
  DEFAULT_THEME_PRESET,
  DEFAULT_OPTIONS_VISIBLE_TABS,
  FORM_BEHAVIOR_OPTIONS,
  DEFAULT_ADD_BEHAVIOR,
  DEFAULT_EDIT_BEHAVIOR,
  DEFAULT_VIEW_BEHAVIOR,
  DEFAULT_SHAREPOINT_ENABLED,
  SHAREPOINT_MENU_FEATURE_IDS,
  SHAREPOINT_MENU_FEATURE_LIST_SAVE,
  DEFAULT_MODE,
  DEFAULT_TAG_COLOR,
  MODE_OPTIONS,
  THEME_OPTIONS,
  THEME_PRESET_OPTIONS,
  POPUP_PAGE_SIZE_OPTIONS,
  DEFAULT_FLOATING_MENU_ENABLED,
  DEFAULT_CONTEXT_MENU_ENABLED,
  DEFAULT_CONTEXT_MENU_USE_PROMPT_ENABLED,
  DEFAULT_CONTEXT_MENU_COPY_PROMPT_ENABLED,
  DEFAULT_CONTEXT_MENU_ADD_PROMPT_ENABLED,
  DEFAULT_CONTEXT_MENU_USE_SKILL_ENABLED,
  DEFAULT_CONTEXT_MENU_COPY_SKILL_ENABLED,
  DEFAULT_CONTEXT_MENU_ADD_SKILL_ENABLED,
  DEFAULT_CONTEXT_MENU_BROAD_SITE_ACCESS,
  POPUP_VIEW_MODES,
  DEFAULT_FLOATING_MENU_PAGE_SIZE,
  DEFAULT_FLOATING_MENU_VIEW_MODE,
  DEFAULT_FLOATING_MENU_TOOLBAR_ENABLED,
  DEFAULT_FLOATING_MENU_TOOLBAR_ADD,
  DEFAULT_FLOATING_MENU_TOOLBAR_SEARCH,
  DEFAULT_FLOATING_MENU_TOOLBAR_SETTINGS,
  DEFAULT_FLOATING_MENU_FAB_ICON_ENABLED,
  DEFAULT_FLOATING_MENU_USE_PROVIDER_ICON,
  DEFAULT_FLOATING_MENU_ICON_PRESET,
  DEFAULT_CUSTOM_ICONS_ENABLED,
  DEFAULT_CONTEXT_MENU_USE_CUSTOM_ICON,
  VARIABLE_USAGE_MODES,
  DEFAULT_VARIABLE_PLACEHOLDER_CUSTOM_TEXT,
  DEFAULT_CUSTOM_HEADER_ENABLED,
  DEFAULT_CUSTOM_HEADER_PREFIX,
  DEFAULT_CUSTOM_HEADER_STYLE,
  VARIABLE_PLACEHOLDER_MODES,
  DEFAULT_SKILLS_ENABLED,
  collectAllListUrlPatterns,
  filterSharePointConfigsByActiveListIds,
} from './config/constants.js';
import { DEFAULT_CHAT_PROVIDERS } from './config/default-providers.js';
import { DEFAULT_SKILL_PROVIDERS } from './config/default-skill-providers.js';

/** @typedef { string[] } FavouriteIds */

/**
 * @returns {Promise<FavouriteIds>}
 */
export function getFavourites() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.PROMPT_FAVOURITES, (result) => {
      const v = result[STORAGE_KEYS.PROMPT_FAVOURITES];
      resolve(Array.isArray(v) ? v.filter((id) => typeof id === 'string' && id) : []);
    });
  });
}

/**
 * @param {FavouriteIds} ids
 * @returns {Promise<void>}
 */
export function setFavourites(ids) {
  return new Promise((resolve) => {
    const list = Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && id) : [];
    chrome.storage.local.set({ [STORAGE_KEYS.PROMPT_FAVOURITES]: list }, resolve);
  });
}

/**
 * @returns {Promise<FavouriteIds>}
 */
export function getSkillFavourites() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.SKILL_FAVOURITES, (result) => {
      const v = result[STORAGE_KEYS.SKILL_FAVOURITES];
      resolve(Array.isArray(v) ? v.filter((id) => typeof id === 'string' && id) : []);
    });
  });
}

/**
 * @param {FavouriteIds} ids
 * @returns {Promise<void>}
 */
export function setSkillFavourites(ids) {
  return new Promise((resolve) => {
    const list = Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && id) : [];
    chrome.storage.local.set({ [STORAGE_KEYS.SKILL_FAVOURITES]: list, }, resolve);
  });
}

/**
 * Toggle favourite state for a prompt id. Returns new state (true = favourited).
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function toggleFavourite(id) {
  const list = await getFavourites();
  const idx = list.indexOf(id);
  if (idx === -1) {
    list.push(id);
    await setFavourites(list);
    return true;
  }
  list.splice(idx, 1);
  await setFavourites(list);
  return false;
}

/**
 * Toggle favourite state for a skill id. Returns new state (true = favourited).
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function toggleSkillFavourite(id) {
  const list = await getSkillFavourites();
  const idx = list.indexOf(id);
  if (idx === -1) {
    list.push(id);
    await setSkillFavourites(list);
    return true;
  }
  list.splice(idx, 1);
  await setSkillFavourites(list);
  return false;
}

/** @typedef { import('./config/constants.js').PAGE_TYPES } PAGE_TYPES */
/** @typedef {{ title: string, content: string, description?: string, tags?: string[], skillIds?: string[], savedAt: number }} PromptVersionSnapshot */
/** @typedef {{ id: string, title: string, content: string, description?: string, tags?: string[], skillIds?: string[], source: 'powerapp'|'custom', createdAt: number, updatedAt: number, lastCopiedAt?: number, versionHistory?: PromptVersionSnapshot[] }} Prompt */
/** @typedef {{ title: string, content: string, description?: string, tags?: string[], metadata?: Record<string, string>, savedAt: number }} SkillVersionSnapshot */
/** @typedef {{ id: string, title: string, content: string, description?: string, tags?: string[], source: 'custom'|'markdown-file', createdAt: number, updatedAt: number, metadata?: Record<string, string>, versionHistory?: SkillVersionSnapshot[] }} Skill */
/** @typedef {{ title: string, description: string, content: string, tagFields?: string[] }} ColumnMap */
/** @typedef {{ id: string, name: string, patterns: string[], columnMap: ColumnMap }} SharePointListConfig */

/**
 * Generate a stable id from title+content (for duplicate detection and sync).
 * @param {string} title
 * @param {string} content
 * @returns {string}
 */
export function createStableId(title, content) {
  let str = (title || '').trim() + '\n' + (content || '').trim();
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h = (Math.imul(31, h) + c) | 0;
  }
  return 'h-' + Math.abs(h).toString(36) + '-' + str.length;
}

/**
 * Create a UUID v4 for custom prompts.
 * @returns {string}
 */
export function createUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Normalize tags to a string array (trimmed, non-empty).
 * @param {unknown} tags
 * @returns {string[]}
 */
function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  return tags.map((t) => String(t).trim()).filter(Boolean);
}

/**
 * Normalize string ids to a unique string array (trimmed, non-empty).
 * @param {unknown} ids
 * @returns {string[]}
 */
function normalizeStringIds(ids) {
  if (!Array.isArray(ids)) return [];
  return Array.from(new Set(ids.map((id) => String(id).trim()).filter(Boolean)));
}

/**
 * Create a new prompt object.
 * @param {{ title: string, content: string, description?: string, tags?: string[], skillIds?: string[], source: 'powerapp'|'custom', id?: string }} opts
 * @returns {Prompt}
 */
export function createPrompt(opts) {
  const now = Date.now();
  const id = opts.id || (opts.source === 'custom' ? createUUID() : createStableId(opts.title, opts.content));
  return {
    id,
    title: (opts.title || '').trim(),
    content: (opts.content || '').trim(),
    description: opts.description !== undefined ? String(opts.description || '').trim() : undefined,
    tags: normalizeTags(opts.tags),
    skillIds: normalizeStringIds(opts.skillIds),
    source: opts.source || 'powerapp',
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a new skill object.
 * @param {{ title: string, content: string, description?: string, tags?: string[], source?: 'custom'|'markdown-file', id?: string, metadata?: Record<string, string> }} opts
 * @returns {Skill}
 */
export function createSkill(opts) {
  const now = Date.now();
  return {
    id: opts.id || createUUID(),
    title: (opts.title || '').trim(),
    content: (opts.content || '').trim(),
    description: opts.description !== undefined ? String(opts.description || '').trim() : undefined,
    tags: normalizeTags(opts.tags),
    source: opts.source === 'markdown-file' ? 'markdown-file' : 'custom',
    createdAt: now,
    updatedAt: now,
    metadata: opts.metadata && typeof opts.metadata === 'object' ? { ...opts.metadata } : undefined,
  };
}

/**
 * @returns {Promise<Prompt[]>}
 */
export function getPrompts() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.PROMPTS, (result) => {
      const list = result[STORAGE_KEYS.PROMPTS];
      const prompts = Array.isArray(list) ? list : [];
      resolve(prompts.map((p) => ({ ...p, tags: normalizeTags(p.tags), skillIds: normalizeStringIds(p.skillIds) })));
    });
  });
}

/**
 * @returns {Promise<Skill[]>}
 */
export function getSkills() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.SKILLS, (result) => {
      const list = result[STORAGE_KEYS.SKILLS];
      const skills = Array.isArray(list) ? list : [];
      resolve(skills.map((skill) => ({
        ...skill,
        tags: normalizeTags(skill.tags),
        metadata: skill.metadata && typeof skill.metadata === 'object' ? { ...skill.metadata } : undefined,
      })));
    });
  });
}

/**
 * @param {Skill[]} skills
 * @returns {Promise<void>}
 */
export function setSkills(skills) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.SKILLS]: skills }, resolve);
  });
}

/**
 * @param {Prompt[]} prompts
 * @returns {Promise<void>}
 */
export function setPrompts(prompts) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: prompts }, resolve);
  });
}

/**
 * Find existing prompt by id or by title+content (duplicate check).
 * @param {Prompt[]} list
 * @param {{ id?: string, title: string, content: string }} opts
 * @returns {Prompt|undefined}
 */
function findDuplicate(list, opts) {
  if (opts.id) {
    const byId = list.find((p) => p.id === opts.id);
    if (byId) return byId;
  }
  const stableId = createStableId(opts.title, opts.content);
  return list.find(
    (p) =>
      p.id === stableId ||
      (p.title === opts.title.trim() && p.content === opts.content.trim())
  );
}

/**
 * Add a prompt (or update if duplicate). Prevents duplicates by id or title+content.
 * @param {Prompt} prompt
 * @returns {Promise<{ added: boolean, prompt: Prompt }>}
 */
export async function addPrompt(prompt) {
  const list = await getPrompts();
  const dup = findDuplicate(list, prompt);
  if (dup) {
    return { added: false, prompt: dup };
  }
  list.push(prompt);
  await setPrompts(list);
  return { added: true, prompt };
}

/**
 * Push current prompt state to version history (called before applying an update).
 * @param {Prompt} prompt
 * @returns {PromptVersionSnapshot[]}
 */
function pushVersionSnapshot(prompt) {
  const snapshot = {
    title: prompt.title || '',
    content: prompt.content || '',
    description: prompt.description !== undefined ? String(prompt.description || '').trim() : undefined,
    tags: Array.isArray(prompt.tags) ? [...prompt.tags] : [],
    skillIds: Array.isArray(prompt.skillIds) ? [...prompt.skillIds] : [],
    savedAt: prompt.updatedAt || Date.now(),
  };
  const history = Array.isArray(prompt.versionHistory) ? [...prompt.versionHistory] : [];
  history.push(snapshot);
  return history.slice(-MAX_PROMPT_VERSIONS);
}

/**
 * Update an existing prompt by id. Pushes current state to version history before applying changes.
 * @param {string} id
 * @param {{ title?: string, content?: string, description?: string, tags?: string[], skillIds?: string[] }} updates
 * @returns {Promise<Prompt|null>}
 */
export async function updatePrompt(id, updates) {
  const list = await getPrompts();
  const idx = list.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const current = list[idx];
  const newTitle = updates.title !== undefined ? String(updates.title).trim() : current.title;
  const newContent = updates.content !== undefined ? String(updates.content).trim() : current.content;
  const newDescription = updates.description !== undefined ? String(updates.description || '').trim() : (current.description ?? '');
  const newTags = updates.tags !== undefined ? normalizeTags(updates.tags) : (current.tags || []);
  const newSkillIds = updates.skillIds !== undefined ? normalizeStringIds(updates.skillIds) : (current.skillIds || []);
  const changed =
    newTitle !== (current.title || '') ||
    newContent !== (current.content || '') ||
    newDescription !== (current.description ?? '') ||
    JSON.stringify(newTags) !== JSON.stringify(current.tags || []) ||
    JSON.stringify(newSkillIds) !== JSON.stringify(current.skillIds || []);
  const versionHistory = changed ? pushVersionSnapshot(current) : (current.versionHistory || []);
  const next = {
    ...current,
    title: newTitle,
    content: newContent,
    description: newDescription,
    tags: newTags,
    skillIds: newSkillIds,
    versionHistory,
    updatedAt: Date.now(),
  };
  list[idx] = next;
  await setPrompts(list);
  return next;
}

/**
 * Remove a prompt by id.
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function removePrompt(id) {
  const list = await getPrompts();
  const next = list.filter((p) => p.id !== id);
  if (next.length === list.length) return false;
  await setPrompts(next);
  const [favourites, slots] = await Promise.all([getFavourites(), getShortcutSlots()]);
  const nextFavourites = favourites.filter((favId) => favId !== id);
  const nextSlots = {};
  if (slots.slot1 === id) nextSlots.slot1 = null;
  if (slots.slot2 === id) nextSlots.slot2 = null;
  if (slots.slot3 === id) nextSlots.slot3 = null;
  if (slots.slot4 === id) nextSlots.slot4 = null;
  if (nextFavourites.length !== favourites.length) {
    await setFavourites(nextFavourites);
  }
  if (Object.keys(nextSlots).length > 0) {
    await setShortcutSlots(nextSlots);
  }
  return true;
}

/**
 * Remove all prompts.
 * @returns {Promise<void>}
 */
export async function clearPrompts() {
  await setPrompts([]);
  await Promise.all([
    setFavourites([]),
    setShortcutSlots({ slot1: null, slot2: null, slot3: null, slot4: null }),
  ]);
}

/**
 * Add a skill. Prevents duplicates by title+content.
 * @param {Skill} skill
 * @returns {Promise<{ added: boolean, skill: Skill }>}
 */
export async function addSkill(skill) {
  const list = await getSkills();
  const match = list.find((existing) =>
    existing.id === skill.id ||
    (existing.title === skill.title.trim() && existing.content === skill.content.trim())
  );
  if (match) {
    return { added: false, skill: match };
  }
  list.push(skill);
  await setSkills(list);
  return { added: true, skill };
}

/**
 * Update an existing skill by id.
 * @param {string} id
 * @param {{ title?: string, content?: string, description?: string, tags?: string[], metadata?: Record<string, string>|undefined }} updates
 * @returns {Promise<Skill|null>}
 */
export async function updateSkill(id, updates) {
  const list = await getSkills();
  const idx = list.findIndex((skill) => skill.id === id);
  if (idx === -1) return null;
  const current = list[idx];
  const newTitle = updates.title !== undefined ? String(updates.title).trim() : current.title;
  const newContent = updates.content !== undefined ? String(updates.content).trim() : current.content;
  const newDescription = updates.description !== undefined ? String(updates.description || '').trim() : (current.description ?? '');
  const newTags = updates.tags !== undefined ? normalizeTags(updates.tags) : (current.tags || []);
  const newMetadata = updates.metadata !== undefined
    ? (updates.metadata && typeof updates.metadata === 'object' ? { ...updates.metadata } : undefined)
    : current.metadata;
  const changed =
    newTitle !== (current.title || '') ||
    newContent !== (current.content || '') ||
    newDescription !== (current.description ?? '') ||
    JSON.stringify(newTags) !== JSON.stringify(current.tags || []) ||
    JSON.stringify(newMetadata || {}) !== JSON.stringify(current.metadata || {});
  const versionHistory = changed
    ? [
        ...(Array.isArray(current.versionHistory) ? current.versionHistory : []),
        {
          title: current.title || '',
          content: current.content || '',
          description: current.description !== undefined ? String(current.description || '').trim() : undefined,
          tags: Array.isArray(current.tags) ? [...current.tags] : [],
          metadata: current.metadata && typeof current.metadata === 'object' ? { ...current.metadata } : undefined,
          savedAt: current.updatedAt || Date.now(),
        },
      ].slice(-MAX_SKILL_VERSIONS)
    : (current.versionHistory || []);
  const next = {
    ...current,
    title: newTitle,
    content: newContent,
    description: newDescription,
    tags: newTags,
    metadata: newMetadata,
    versionHistory,
    updatedAt: Date.now(),
  };
  list[idx] = next;
  await setSkills(list);
  return next;
}

/**
 * Remove a skill by id and detach it from prompts.
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function removeSkill(id) {
  const list = await getSkills();
  const next = list.filter((skill) => skill.id !== id);
  if (next.length === list.length) return false;
  await setSkills(next);
  const prompts = await getPrompts();
  const updatedPrompts = prompts.map((prompt) => {
    const skillIds = normalizeStringIds(prompt.skillIds).filter((skillId) => skillId !== id);
    return skillIds.length === normalizeStringIds(prompt.skillIds).length ? prompt : { ...prompt, skillIds, updatedAt: Date.now() };
  });
  await setPrompts(updatedPrompts);
  const skillFavourites = await getSkillFavourites();
  const nextFavourites = skillFavourites.filter((favId) => favId !== id);
  if (nextFavourites.length !== skillFavourites.length) {
    await setSkillFavourites(nextFavourites);
  }
  return true;
}

/**
 * Remove all skills and detach them from prompts.
 * @returns {Promise<void>}
 */
export async function clearSkills() {
  await setSkills([]);
  const prompts = await getPrompts();
  const updatedPrompts = prompts.map((prompt) =>
    normalizeStringIds(prompt.skillIds).length > 0 ? { ...prompt, skillIds: [], updatedAt: Date.now() } : prompt
  );
  await Promise.all([setPrompts(updatedPrompts), setSkillFavourites([])]);
}

/**
 * Get all unique tag strings across prompts, sorted.
 * @returns {Promise<string[]>}
 */
export async function getAllTags() {
  const [prompts, skills] = await Promise.all([getPrompts(), getSkills()]);
  const set = new Set();
  prompts.forEach((p) => (p.tags || []).forEach((t) => set.add(t)));
  skills.forEach((skill) => (skill.tags || []).forEach((t) => set.add(t)));
  return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

/**
 * Rename a tag across all prompts.
 * @param {string} oldTag
 * @param {string} newTag
 * @returns {Promise<number>} number of prompts updated
 */
export async function replaceTag(oldTag, newTag) {
  const trimmedNew = String(newTag).trim();
  if (!trimmedNew || trimmedNew === oldTag) return 0;
  const [prompts, skills] = await Promise.all([getPrompts(), getSkills()]);
  let count = 0;
  const nextPrompts = prompts.map((p) => {
    const tags = normalizeTags(p.tags);
    const idx = tags.indexOf(oldTag);
    if (idx === -1) return p;
    const nextTags = [...tags];
    nextTags[idx] = trimmedNew;
    const dedupedTags = Array.from(new Set(nextTags));
    count++;
    return { ...p, tags: dedupedTags, updatedAt: Date.now() };
  });
  const nextSkills = skills.map((skill) => {
    const tags = normalizeTags(skill.tags);
    const idx = tags.indexOf(oldTag);
    if (idx === -1) return skill;
    const nextTags = [...tags];
    nextTags[idx] = trimmedNew;
    count++;
    return { ...skill, tags: Array.from(new Set(nextTags)), updatedAt: Date.now() };
  });
  if (count > 0) {
    await Promise.all([setPrompts(nextPrompts), setSkills(nextSkills)]);
    const colors = await getTagColors();
    if (colors[oldTag] !== undefined) {
      const nextColors = { ...colors };
      nextColors[trimmedNew] = nextColors[oldTag];
      delete nextColors[oldTag];
      await setTagColors(nextColors);
    }
  }
  return count;
}

/**
 * Remove a tag from all prompts.
 * @param {string} tag
 * @returns {Promise<number>} number of prompts updated
 */
export async function removeTagFromAll(tag) {
  const [prompts, skills] = await Promise.all([getPrompts(), getSkills()]);
  let count = 0;
  const nextPrompts = prompts.map((p) => {
    const tags = normalizeTags(p.tags).filter((t) => t !== tag);
    if (tags.length === (p.tags || []).length) return p;
    count++;
    return { ...p, tags, updatedAt: Date.now() };
  });
  const nextSkills = skills.map((skill) => {
    const tags = normalizeTags(skill.tags).filter((t) => t !== tag);
    if (tags.length === (skill.tags || []).length) return skill;
    count++;
    return { ...skill, tags, updatedAt: Date.now() };
  });
  if (count > 0) await Promise.all([setPrompts(nextPrompts), setSkills(nextSkills)]);
  const colors = await getTagColors();
  if (colors[tag] !== undefined) {
    const nextColors = { ...colors };
    delete nextColors[tag];
    await setTagColors(nextColors);
  }
  return count;
}

/**
 * @returns {Promise<Record<string, string>>} tag name -> hex color
 */
export function getTagColors() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.TAG_COLORS, (result) => {
      const v = result[STORAGE_KEYS.TAG_COLORS];
      resolve(v && typeof v === 'object' && !Array.isArray(v) ? { ...v } : {});
    });
  });
}

/**
 * @param {Record<string, string>} map tag name -> hex color
 * @returns {Promise<void>}
 */
export function setTagColors(map) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.TAG_COLORS]: { ...map } }, resolve);
  });
}

/**
 * Set color for one tag (merge into existing map).
 * @param {string} tag
 * @param {string} color hex
 * @returns {Promise<void>}
 */
export async function setTagColor(tag, color) {
  const map = await getTagColors();
  map[tag] = color;
  await setTagColors(map);
}

/**
 * Get color for a tag (from storage or default).
 * @param {string} tag
 * @param {Record<string, string>} [tagColors] optional pre-loaded map
 * @returns {string} hex
 */
export function getTagColor(tag, tagColors) {
  if (tagColors && tagColors[tag]) return tagColors[tag];
  return DEFAULT_TAG_COLOR;
}

/**
 * Build a markdown attachment block from selected skills.
 * @param {Skill[]} skills
 * @returns {string}
 */
export function buildSkillsAttachment(skills) {
  if (!Array.isArray(skills) || skills.length === 0) return '';
  const sections = skills.map((skill) => {
    const lines = [`## ${skill.title || 'Untitled skill'}`];
    if (skill.description) lines.push(`- Description: ${skill.description}`);
    if (Array.isArray(skill.tags) && skill.tags.length > 0) lines.push(`- Tags: ${skill.tags.join(', ')}`);
    lines.push(`- Source: ${skill.source === 'markdown-file' ? 'Markdown file' : 'Manual entry'}`);
    if (skill.metadata && typeof skill.metadata === 'object') {
      Object.entries(skill.metadata).forEach(([key, value]) => {
        if (typeof value === 'string' && value.trim()) {
          lines.push(`- ${key}: ${value}`);
        }
      });
    }
    lines.push('');
    lines.push('### PromptText');
    lines.push(skill.content || '');
    return lines.join('\n').trim();
  });
  return ['# skills.md', '', ...sections].join('\n\n').trim();
}

/**
 * Compose prompt output with optional attached skills.
 * @param {Prompt|{ content?: string }} prompt
 * @param {Skill[]} [skills]
 * @param {'copy'|'use'} [mode]
 * @returns {string}
 */
export function composePromptOutput(prompt, skills = [], mode = 'copy') {
  const base = typeof prompt?.content === 'string' ? prompt.content.trim() : '';
  const attachment = buildSkillsAttachment(skills);
  if (!attachment) return base;
  if (mode === 'use') {
    return [
      base,
      '',
      'Reference the attached `skills.md` for the supporting skills included with this prompt.',
      '',
      attachment,
    ].join('\n').trim();
  }
  return [base, '', attachment].join('\n').trim();
}

/**
 * Set lastCopiedAt for a prompt.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function setLastCopied(id) {
  const list = await getPrompts();
  const idx = list.findIndex((p) => p.id === id);
  if (idx === -1) return;
  list[idx] = { ...list[idx], lastCopiedAt: Date.now() };
  await setPrompts(list);
}

/**
 * @returns {Promise<string[]>}
 */
export function getListUrls() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.LIST_URLS, (result) => {
      const urls = result[STORAGE_KEYS.LIST_URLS];
      resolve(Array.isArray(urls) ? urls : []);
    });
  });
}

/**
 * @param {string[]} urls
 * @returns {Promise<void>}
 */
export function setListUrls(urls) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.LIST_URLS]: urls.filter(Boolean) }, resolve);
  });
}

/**
 * @param {unknown} v
 * @returns {string[]}
 */
function normalizeColumnTagFields(v) {
  if (!Array.isArray(v)) return [];
  return Array.from(new Set(v.map((x) => String(x).trim()).filter(Boolean)));
}

/**
 * @returns {Promise<ColumnMap>}
 */
export function getColumnMap() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.COLUMN_MAP, (result) => {
      const map = result[STORAGE_KEYS.COLUMN_MAP];
      const merged =
        map && typeof map.title === 'string' && typeof map.content === 'string'
          ? { ...DEFAULT_COLUMN_MAP, ...map }
          : { ...DEFAULT_COLUMN_MAP };
      merged.tagFields = normalizeColumnTagFields(merged.tagFields);
      resolve(merged);
    });
  });
}

/**
 * @param {ColumnMap} map
 * @returns {Promise<void>}
 */
export function setColumnMap(map) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        [STORAGE_KEYS.COLUMN_MAP]: {
          title: map.title || DEFAULT_COLUMN_MAP.title,
          description: map.description ?? DEFAULT_COLUMN_MAP.description,
          content: map.content || DEFAULT_COLUMN_MAP.content,
          tagFields: normalizeColumnTagFields(map.tagFields),
        },
      },
      resolve
    );
  });
}

/**
 * @param {unknown} raw
 * @returns {SharePointListConfig | null}
 */
function normalizeSharePointListConfigEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const patterns = Array.isArray(raw.patterns)
    ? raw.patterns.map((p) => String(p).trim()).filter(Boolean)
    : typeof raw.patterns === 'string'
      ? raw.patterns
          .split(/\n/)
          .map((l) => l.trim())
          .filter(Boolean)
      : [];
  const cm = raw.columnMap && typeof raw.columnMap === 'object' ? raw.columnMap : {};
  const columnMap = {
    title: typeof cm.title === 'string' && cm.title.trim() ? cm.title.trim() : DEFAULT_COLUMN_MAP.title,
    description:
      typeof cm.description === 'string' ? cm.description : DEFAULT_COLUMN_MAP.description ?? '',
    content: typeof cm.content === 'string' && cm.content.trim() ? cm.content.trim() : DEFAULT_COLUMN_MAP.content,
    tagFields: normalizeColumnTagFields(cm.tagFields),
  };
  return { id, name, patterns, columnMap };
}

/**
 * @param {Record<string, unknown>} result - chrome.storage.local callback result
 * @returns {SharePointListConfig}
 */
function migrateLegacyListSettingsToConfig(result) {
  const urls = Array.isArray(result[STORAGE_KEYS.LIST_URLS]) ? result[STORAGE_KEYS.LIST_URLS] : [];
  const map = result[STORAGE_KEYS.COLUMN_MAP];
  const merged =
    map && typeof map.title === 'string' && typeof map.content === 'string'
      ? { ...DEFAULT_COLUMN_MAP, ...map }
      : { ...DEFAULT_COLUMN_MAP };
  merged.tagFields = normalizeColumnTagFields(merged.tagFields);
  return {
    id: 'default',
    name: 'Default',
    patterns: urls.filter((u) => typeof u === 'string' && u.trim()),
    columnMap: merged,
  };
}

/**
 * @returns {Promise<SharePointListConfig[]>}
 */
export function getSharePointListConfigs() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [STORAGE_KEYS.SHAREPOINT_LIST_CONFIGS, STORAGE_KEYS.LIST_URLS, STORAGE_KEYS.COLUMN_MAP],
      (result) => {
        const stored = result[STORAGE_KEYS.SHAREPOINT_LIST_CONFIGS];
        if (Array.isArray(stored) && stored.length > 0) {
          const normalized = stored.map(normalizeSharePointListConfigEntry).filter(Boolean);
          if (normalized.length > 0) {
            resolve(normalized);
            return;
          }
        }
        resolve([migrateLegacyListSettingsToConfig(result)]);
      }
    );
  });
}

/**
 * Which list configs are active for Save to library. Missing key = none assigned (user must pick under Display).
 * @returns {Promise<string[]>}
 */
export function getSharePointActiveListIds() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.SHAREPOINT_ACTIVE_LIST_IDS, (result) => {
      const v = result[STORAGE_KEYS.SHAREPOINT_ACTIVE_LIST_IDS];
      if (v === undefined) resolve([]);
      else resolve(Array.isArray(v) ? v.filter((id) => typeof id === 'string' && id) : []);
    });
  });
}

/**
 * @param {string[]} ids
 * @returns {Promise<void>}
 */
export function setSharePointActiveListIds(ids) {
  const list = Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && id) : [];
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.SHAREPOINT_ACTIVE_LIST_IDS]: list }, resolve);
  });
}

/** Clear assignment (no list configs used for custom patterns until user assigns again). */
export function clearSharePointActiveListIds() {
  return setSharePointActiveListIds([]);
}

/**
 * List configs filtered by Display → assigned lists (for content script / injector).
 * @returns {Promise<SharePointListConfig[]>}
 */
export function getSharePointListConfigsForInjection() {
  return Promise.all([getSharePointListConfigs(), getSharePointActiveListIds()]).then(([configs, activeIds]) =>
    filterSharePointConfigsByActiveListIds(configs, activeIds),
  );
}

function pruneSharePointActiveListIdsAfterConfigSave(validIds) {
  return getSharePointActiveListIds().then((activeIds) => {
    if (!activeIds.length) return;
    const set = new Set(validIds);
    const pruned = activeIds.filter((id) => set.has(id));
    if (pruned.length === activeIds.length) return;
    return setSharePointActiveListIds(pruned);
  });
}

/**
 * @param {unknown[]} configs
 * @returns {Promise<void>}
 */
export function setSharePointListConfigs(configs) {
  const list = Array.isArray(configs) ? configs.map(normalizeSharePointListConfigEntry).filter(Boolean) : [];
  const toSave = list.length > 0 ? list : [migrateLegacyListSettingsToConfig({})];
  const flatUrls = collectAllListUrlPatterns(toSave);
  const first = toSave[0].columnMap;
  const validIds = toSave.map((c) => c.id);
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        [STORAGE_KEYS.SHAREPOINT_LIST_CONFIGS]: toSave,
        [STORAGE_KEYS.LIST_URLS]: flatUrls,
        [STORAGE_KEYS.COLUMN_MAP]: {
          title: first.title || DEFAULT_COLUMN_MAP.title,
          description: first.description ?? DEFAULT_COLUMN_MAP.description,
          content: first.content || DEFAULT_COLUMN_MAP.content,
          tagFields: normalizeColumnTagFields(first.tagFields),
        },
      },
      () => {
        pruneSharePointActiveListIdsAfterConfigSave(validIds).then(() => resolve());
      }
    );
  });
}

/** @typedef {{ pageSize: number, viewMode: 'list'|'card'|'card-grid', useCustomIcon?: boolean, defaultView: 'all'|'favourites'|'skills'|'skillFavourites' }} PopupSettings */

/**
 * @returns {Promise<PopupSettings>}
 */
export function getPopupSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEYS.POPUP_PAGE_SIZE, STORAGE_KEYS.POPUP_VIEW_MODE, STORAGE_KEYS.POPUP_USE_CUSTOM_ICON, STORAGE_KEYS.POPUP_DEFAULT_VIEW], (result) => {
      const pageSize = result[STORAGE_KEYS.POPUP_PAGE_SIZE];
      const viewMode = result[STORAGE_KEYS.POPUP_VIEW_MODE];
      const useCustomIcon = result[STORAGE_KEYS.POPUP_USE_CUSTOM_ICON];
      const defaultView = result[STORAGE_KEYS.POPUP_DEFAULT_VIEW];
      resolve({
        pageSize:
          typeof pageSize === 'number' && POPUP_PAGE_SIZE_OPTIONS.includes(pageSize)
            ? pageSize
            : DEFAULT_POPUP_PAGE_SIZE,
        viewMode:
          viewMode === 'list' || viewMode === 'card' || viewMode === 'card-grid' ? viewMode : DEFAULT_POPUP_VIEW_MODE,
        useCustomIcon: typeof useCustomIcon === 'boolean' ? useCustomIcon : DEFAULT_POPUP_USE_CUSTOM_ICON,
        defaultView: defaultView === 'favourites' || defaultView === 'skills' || defaultView === 'skillFavourites' ? defaultView : 'all',
      });
    });
  });
}

/**
 * @param {PopupSettings} settings
 * @returns {Promise<void>}
 */
export function setPopupSettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        [STORAGE_KEYS.POPUP_PAGE_SIZE]: settings.pageSize,
        [STORAGE_KEYS.POPUP_VIEW_MODE]: settings.viewMode,
        [STORAGE_KEYS.POPUP_USE_CUSTOM_ICON]: settings.useCustomIcon === true,
        [STORAGE_KEYS.POPUP_DEFAULT_VIEW]: settings.defaultView === 'favourites' || settings.defaultView === 'skills' || settings.defaultView === 'skillFavourites' ? settings.defaultView : 'all',
      },
      resolve
    );
  });
}

/**
 * @returns {Promise<'light'|'dark'|'system'>}
 */
export function getTheme() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.THEME, (result) => {
      const v = result[STORAGE_KEYS.THEME];
      resolve(THEME_OPTIONS.includes(v) ? v : DEFAULT_THEME);
    });
  });
}

/**
 * @param {'light'|'dark'|'system'} theme
 * @returns {Promise<void>}
 */
export function setTheme(theme) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      { [STORAGE_KEYS.THEME]: THEME_OPTIONS.includes(theme) ? theme : DEFAULT_THEME },
      resolve
    );
  });
}

/**
 * @returns {Promise<'default'|'ocean'|'forest'|'sage'|'custom'>}
 */
export function getThemePreset() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.THEME_PRESET, (result) => {
      const v = result[STORAGE_KEYS.THEME_PRESET];
      resolve(THEME_PRESET_OPTIONS.includes(v) ? v : DEFAULT_THEME_PRESET);
    });
  });
}

/**
 * @param {'default'|'ocean'|'forest'|'sage'|'custom'} preset
 * @returns {Promise<void>}
 */
export function setThemePreset(preset) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      { [STORAGE_KEYS.THEME_PRESET]: THEME_PRESET_OPTIONS.includes(preset) ? preset : DEFAULT_THEME_PRESET },
      resolve
    );
  });
}

/**
 * @returns {Promise<Record<string, boolean>>}
 */
export function getOptionsVisibleTabs() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.OPTIONS_VISIBLE_TABS, (result) => {
      const value = result[STORAGE_KEYS.OPTIONS_VISIBLE_TABS];
      resolve({
        ...DEFAULT_OPTIONS_VISIBLE_TABS,
        ...(value && typeof value === 'object' && !Array.isArray(value) ? value : {}),
      });
    });
  });
}

/**
 * @param {Record<string, boolean>} tabs
 * @returns {Promise<void>}
 */
export function setOptionsVisibleTabs(tabs) {
  return new Promise((resolve) => {
    chrome.storage.local.set({
      [STORAGE_KEYS.OPTIONS_VISIBLE_TABS]: {
        ...DEFAULT_OPTIONS_VISIBLE_TABS,
        ...(tabs && typeof tabs === 'object' ? tabs : {}),
      },
    }, resolve);
  });
}

/**
 * @returns {Promise<{ add: 'sidepanel'|'modal'|'extended', edit: 'sidepanel'|'modal'|'extended', view: 'sidepanel'|'modal'|'extended' }>}
 */
export function getDefaultFormBehaviors() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR, STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, STORAGE_KEYS.DEFAULT_VIEW_BEHAVIOR],
      (result) => {
        const add = result[STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR];
        const edit = result[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR];
        const view = result[STORAGE_KEYS.DEFAULT_VIEW_BEHAVIOR];
        resolve({
          add: FORM_BEHAVIOR_OPTIONS.includes(add) ? add : DEFAULT_ADD_BEHAVIOR,
          edit: FORM_BEHAVIOR_OPTIONS.includes(edit) ? edit : DEFAULT_EDIT_BEHAVIOR,
          view: FORM_BEHAVIOR_OPTIONS.includes(view) ? view : DEFAULT_VIEW_BEHAVIOR,
        });
      }
    );
  });
}

/**
 * @param {{ add?: 'sidepanel'|'modal'|'extended', edit?: 'sidepanel'|'modal'|'extended', view?: 'sidepanel'|'modal'|'extended' }} behaviors
 * @returns {Promise<void>}
 */
export function setDefaultFormBehaviors(behaviors) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        [STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR]: FORM_BEHAVIOR_OPTIONS.includes(behaviors?.add) ? behaviors.add : DEFAULT_ADD_BEHAVIOR,
        [STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]: FORM_BEHAVIOR_OPTIONS.includes(behaviors?.edit) ? behaviors.edit : DEFAULT_EDIT_BEHAVIOR,
        [STORAGE_KEYS.DEFAULT_VIEW_BEHAVIOR]: FORM_BEHAVIOR_OPTIONS.includes(behaviors?.view) ? behaviors.view : DEFAULT_VIEW_BEHAVIOR,
      },
      resolve
    );
  });
}

/**
 * @typedef {Record<string, string>} ThemeVars
 */

/**
 * @returns {Promise<ThemeVars>}
 */
export function getCustomThemeLight() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CUSTOM_THEME_LIGHT, (result) => {
      const v = result[STORAGE_KEYS.CUSTOM_THEME_LIGHT];
      resolve(v && typeof v === 'object' ? v : {});
    });
  });
}

/**
 * @param {ThemeVars} vars
 * @returns {Promise<void>}
 */
export function setCustomThemeLight(vars) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_THEME_LIGHT]: vars && typeof vars === 'object' ? vars : {} }, resolve);
  });
}

/**
 * @returns {Promise<ThemeVars>}
 */
export function getCustomThemeDark() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CUSTOM_THEME_DARK, (result) => {
      const v = result[STORAGE_KEYS.CUSTOM_THEME_DARK];
      resolve(v && typeof v === 'object' ? v : {});
    });
  });
}

/**
 * @param {ThemeVars} vars
 * @returns {Promise<void>}
 */
export function setCustomThemeDark(vars) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_THEME_DARK]: vars && typeof vars === 'object' ? vars : {} }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getCustomHeaderEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CUSTOM_HEADER_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CUSTOM_HEADER_ENABLED];
      resolve(typeof v === 'boolean' ? v : DEFAULT_CUSTOM_HEADER_ENABLED);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setCustomHeaderEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_HEADER_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<string>}
 */
export function getCustomHeaderPrefix() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CUSTOM_HEADER_PREFIX, (result) => {
      const v = result[STORAGE_KEYS.CUSTOM_HEADER_PREFIX];
      resolve(typeof v === 'string' ? v : DEFAULT_CUSTOM_HEADER_PREFIX);
    });
  });
}

/**
 * @param {string} prefix
 * @returns {Promise<void>}
 */
export function setCustomHeaderPrefix(prefix) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_HEADER_PREFIX]: typeof prefix === 'string' ? prefix : '' }, resolve);
  });
}

/**
 * @returns {Promise<'prefix'|'full'>}
 */
export function getCustomHeaderStyle() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CUSTOM_HEADER_STYLE, (result) => {
      const v = result[STORAGE_KEYS.CUSTOM_HEADER_STYLE];
      resolve(v === 'full' ? 'full' : 'prefix');
    });
  });
}

/**
 * @param {'prefix'|'full'} style
 * @returns {Promise<void>}
 */
export function setCustomHeaderStyle(style) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_HEADER_STYLE]: style === 'full' ? 'full' : 'prefix' }, resolve);
  });
}

const HEADER_BASE_TITLE = 'AI Codex';

/**
 * Resolved title for popup, floating menu and options header.
 * @param {boolean} enabled
 * @param {string} prefix
 * @param {'prefix'|'full'} [style]
 * @returns {string}
 */
export function getHeaderDisplayTitle(enabled, prefix, style = 'prefix') {
  if (!enabled || typeof prefix !== 'string') return HEADER_BASE_TITLE;
  const p = prefix.trim();
  if (!p) return HEADER_BASE_TITLE;
  return style === 'full' ? p : p + ' ' + HEADER_BASE_TITLE;
}

/**
 * @param {unknown[]} arr
 * @returns {string[]}
 */
function normalizeSharePointMenuFeatures(arr) {
  if (!Array.isArray(arr)) return [];
  const allowed = new Set(SHAREPOINT_MENU_FEATURE_IDS);
  return [...new Set(arr.filter((id) => typeof id === 'string' && allowed.has(id)))];
}

/**
 * @returns {Promise<string[]>}
 */
export function getSharePointMenuFeatures() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [STORAGE_KEYS.SHAREPOINT_MENU_FEATURES, STORAGE_KEYS.SHAREPOINT_ENABLED],
      (result) => {
        const feats = result[STORAGE_KEYS.SHAREPOINT_MENU_FEATURES];
        if (Array.isArray(feats)) {
          resolve(normalizeSharePointMenuFeatures(feats));
          return;
        }
        const legacy = result[STORAGE_KEYS.SHAREPOINT_ENABLED];
        const on = typeof legacy === 'boolean' ? legacy : DEFAULT_SHAREPOINT_ENABLED;
        resolve(on ? [SHAREPOINT_MENU_FEATURE_LIST_SAVE] : []);
      }
    );
  });
}

/**
 * @param {string[]} ids
 * @returns {Promise<void>}
 */
export function setSharePointMenuFeatures(ids) {
  const next = normalizeSharePointMenuFeatures(ids);
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        [STORAGE_KEYS.SHAREPOINT_MENU_FEATURES]: next,
        [STORAGE_KEYS.SHAREPOINT_ENABLED]: next.length > 0,
      },
      resolve
    );
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getSharePointEnabled() {
  return getSharePointMenuFeatures().then((f) => f.length > 0);
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setSharePointEnabled(enabled) {
  return setSharePointMenuFeatures(enabled ? [SHAREPOINT_MENU_FEATURE_LIST_SAVE] : []);
}

/** @returns {Promise<boolean>} */
export function getSkillsEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.SKILLS_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.SKILLS_ENABLED];
      resolve(typeof v === 'boolean' ? v : DEFAULT_SKILLS_ENABLED);
    });
  });
}

/** @param {boolean} enabled */
export function setSkillsEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.SKILLS_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<'default'|'dev'>}
 */
export function getMode() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.MODE, (result) => {
      const v = result[STORAGE_KEYS.MODE];
      resolve(MODE_OPTIONS.includes(v) ? v : DEFAULT_MODE);
    });
  });
}

/**
 * @param {'default'|'dev'} mode
 * @returns {Promise<void>}
 */
export function setMode(mode) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      { [STORAGE_KEYS.MODE]: MODE_OPTIONS.includes(mode) ? mode : DEFAULT_MODE },
      resolve
    );
  });
}

/**
 * Prompt IDs assigned to keyboard shortcut slots 1–4 (for Ctrl+Shift+1 etc.).
 * @returns {Promise<{ slot1: string|null, slot2: string|null, slot3: string|null, slot4: string|null }>}
 */
export function getShortcutSlots() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [STORAGE_KEYS.SHORTCUT_SLOT_1, STORAGE_KEYS.SHORTCUT_SLOT_2, STORAGE_KEYS.SHORTCUT_SLOT_3, STORAGE_KEYS.SHORTCUT_SLOT_4],
      (result) => {
        const id = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
        resolve({
          slot1: id(result[STORAGE_KEYS.SHORTCUT_SLOT_1]),
          slot2: id(result[STORAGE_KEYS.SHORTCUT_SLOT_2]),
          slot3: id(result[STORAGE_KEYS.SHORTCUT_SLOT_3]),
          slot4: id(result[STORAGE_KEYS.SHORTCUT_SLOT_4]),
        });
      }
    );
  });
}

/**
 * @param {{ slot1?: string|null, slot2?: string|null, slot3?: string|null, slot4?: string|null }} slots
 * @returns {Promise<void>}
 */
export function setShortcutSlots(slots) {
  return new Promise((resolve) => {
    const o = {};
    if (slots.slot1 !== undefined) o[STORAGE_KEYS.SHORTCUT_SLOT_1] = slots.slot1 || '';
    if (slots.slot2 !== undefined) o[STORAGE_KEYS.SHORTCUT_SLOT_2] = slots.slot2 || '';
    if (slots.slot3 !== undefined) o[STORAGE_KEYS.SHORTCUT_SLOT_3] = slots.slot3 || '';
    if (slots.slot4 !== undefined) o[STORAGE_KEYS.SHORTCUT_SLOT_4] = slots.slot4 || '';
    if (Object.keys(o).length === 0) {
      resolve();
      return;
    }
    chrome.storage.local.set(o, resolve);
  });
}

/**
 * URL patterns where the floating menu is shown (e.g. https://chat.openai.com/*).
 * @returns {Promise<string[]>}
 */
export function getFloatingMenuUrls() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.FLOATING_MENU_URLS, (result) => {
      const v = result[STORAGE_KEYS.FLOATING_MENU_URLS];
      resolve(Array.isArray(v) ? v.filter((u) => typeof u === 'string' && u.trim()) : []);
    });
  });
}

/**
 * @param {string[]} urls
 * @returns {Promise<void>}
 */
export function setFloatingMenuUrls(urls) {
  return new Promise((resolve) => {
    const list = Array.isArray(urls) ? urls.map((u) => String(u).trim()).filter(Boolean) : [];
    chrome.storage.local.set({ [STORAGE_KEYS.FLOATING_MENU_URLS]: list }, resolve);
  });
}

/** @typedef {{ id: string, name: string, patterns: string[], element_selector: string, iconUrl?: string, iconUrlDark?: string, iframe_embed_support?: boolean, iframe_url_patterns?: string[] }} ChatProvider */
/** @typedef {{ id: string, name: string, patterns: string[], skill_url_contains: string, iconUrl?: string, iconUrlDark?: string }} SkillProvider */

/**
 * Returns chat providers (defaults merged with stored; stored takes precedence if present).
 * @returns {Promise<ChatProvider[]>}
 */
export function getProviders() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CHAT_PROVIDERS, (result) => {
      const v = result[STORAGE_KEYS.CHAT_PROVIDERS];
      if (Array.isArray(v) && v.length > 0) {
        resolve(v.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string'));
        return;
      }
      resolve([...DEFAULT_CHAT_PROVIDERS]);
    });
  });
}

/**
 * @param {ChatProvider[]} providers
 * @returns {Promise<void>}
 */
export function setProviders(providers) {
  return new Promise((resolve) => {
    const list = Array.isArray(providers)
      ? providers
          .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
          .map((p) => ({
            id: String(p.id),
            name: String(p.name),
            patterns: Array.isArray(p.patterns) ? p.patterns.map(String).filter(Boolean) : [],
            element_selector: typeof p.element_selector === 'string' ? p.element_selector : '',
            iconUrl: typeof p.iconUrl === 'string' ? p.iconUrl : '',
            iconUrlDark: typeof p.iconUrlDark === 'string' ? p.iconUrlDark : '',
            iframe_embed_support: p.iframe_embed_support === true,
            iframe_url_patterns: Array.isArray(p.iframe_url_patterns)
              ? p.iframe_url_patterns.map(String).map((s) => s.trim()).filter(Boolean)
              : [],
          }))
      : [];
    chrome.storage.local.set({ [STORAGE_KEYS.CHAT_PROVIDERS]: list }, resolve);
  });
}

/**
 * Returns trusted skill providers.
 * @returns {Promise<SkillProvider[]>}
 */
export function getSkillProviders() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.SKILL_PROVIDERS, (result) => {
      const v = result[STORAGE_KEYS.SKILL_PROVIDERS];
      if (Array.isArray(v) && v.length > 0) {
        resolve(
          v.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string').map((p) => ({
            id: String(p.id),
            name: String(p.name),
            patterns: Array.isArray(p.patterns) ? p.patterns.map(String).filter(Boolean) : [],
            skill_url_contains: typeof p.skill_url_contains === 'string' && p.skill_url_contains.trim() ? p.skill_url_contains.trim() : 'SKILL.md',
            iconUrl: typeof p.iconUrl === 'string' ? p.iconUrl : '',
            iconUrlDark: typeof p.iconUrlDark === 'string' ? p.iconUrlDark : '',
          }))
        );
        return;
      }
      resolve([...DEFAULT_SKILL_PROVIDERS]);
    });
  });
}

/**
 * @param {SkillProvider[]} providers
 * @returns {Promise<void>}
 */
export function setSkillProviders(providers) {
  return new Promise((resolve) => {
    const list = Array.isArray(providers)
      ? providers
          .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
          .map((p) => ({
            id: String(p.id),
            name: String(p.name),
            patterns: Array.isArray(p.patterns) ? p.patterns.map(String).filter(Boolean) : [],
            skill_url_contains: typeof p.skill_url_contains === 'string' && p.skill_url_contains.trim() ? p.skill_url_contains.trim() : 'SKILL.md',
            iconUrl: typeof p.iconUrl === 'string' ? p.iconUrl : '',
            iconUrlDark: typeof p.iconUrlDark === 'string' ? p.iconUrlDark : '',
          }))
      : [];
    chrome.storage.local.set({ [STORAGE_KEYS.SKILL_PROVIDERS]: list }, resolve);
  });
}

/**
 * Provider ids enabled for floating menu (used to compute URL patterns).
 * @returns {Promise<string[]>}
 */
export function getFloatingMenuProviderIds() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS, (result) => {
      const v = result[STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS];
      resolve(Array.isArray(v) ? v.filter((id) => typeof id === 'string' && id) : []);
    });
  });
}

/**
 * @param {string[]} ids
 * @returns {Promise<void>}
 */
export function setFloatingMenuProviderIds(ids) {
  return new Promise((resolve) => {
    const list = Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && id) : [];
    chrome.storage.local.set({ [STORAGE_KEYS.FLOATING_MENU_PROVIDER_IDS]: list }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getFloatingMenuEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.FLOATING_MENU_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.FLOATING_MENU_ENABLED];
      resolve(v === undefined ? DEFAULT_FLOATING_MENU_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setFloatingMenuEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.FLOATING_MENU_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<{ right: number, bottom: number } | undefined>}
 */
export function getFloatingMenuPosition() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.FLOATING_MENU_POSITION, (result) => {
      const pos = result[STORAGE_KEYS.FLOATING_MENU_POSITION];
      if (pos && typeof pos.right === 'number' && typeof pos.bottom === 'number') {
        resolve({ right: pos.right, bottom: pos.bottom });
      } else resolve(undefined);
    });
  });
}

/**
 * @param {{ right: number, bottom: number } | undefined | null} pos
 * @returns {Promise<void>}
 */
export function setFloatingMenuPosition(pos) {
  return new Promise((resolve) => {
    if (pos && typeof pos.right === 'number' && typeof pos.bottom === 'number') {
      chrome.storage.local.set(
        { [STORAGE_KEYS.FLOATING_MENU_POSITION]: { right: pos.right, bottom: pos.bottom } },
        resolve
      );
    } else {
      chrome.storage.local.remove(STORAGE_KEYS.FLOATING_MENU_POSITION, resolve);
    }
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_ENABLED];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuUsePromptEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_USE_PROMPT_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_USE_PROMPT_ENABLED];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_USE_PROMPT_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuUsePromptEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_USE_PROMPT_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuCopyPromptEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_COPY_PROMPT_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_COPY_PROMPT_ENABLED];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_COPY_PROMPT_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuCopyPromptEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_COPY_PROMPT_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuAddPromptEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_ADD_PROMPT_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_ADD_PROMPT_ENABLED];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_ADD_PROMPT_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuAddPromptEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_ADD_PROMPT_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuUseSkillEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_USE_SKILL_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_USE_SKILL_ENABLED];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_USE_SKILL_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuUseSkillEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_USE_SKILL_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuCopySkillEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_COPY_SKILL_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_COPY_SKILL_ENABLED];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_COPY_SKILL_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuCopySkillEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_COPY_SKILL_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuAddSkillEnabled() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_ADD_SKILL_ENABLED, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_ADD_SKILL_ENABLED];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_ADD_SKILL_ENABLED : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuAddSkillEnabled(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_ADD_SKILL_ENABLED]: !!enabled }, resolve);
  });
}

/**
 * @returns {Promise<boolean>}
 */
export function getContextMenuBroadSiteAccess() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.CONTEXT_MENU_BROAD_SITE_ACCESS, (result) => {
      const v = result[STORAGE_KEYS.CONTEXT_MENU_BROAD_SITE_ACCESS];
      resolve(v === undefined ? DEFAULT_CONTEXT_MENU_BROAD_SITE_ACCESS : !!v);
    });
  });
}

/**
 * @param {boolean} enabled
 * @returns {Promise<void>}
 */
export function setContextMenuBroadSiteAccess(enabled) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.CONTEXT_MENU_BROAD_SITE_ACCESS]: !!enabled }, resolve);
  });
}

/**
 * @typedef {'modal'|'autoFocus'} VariableUsageMode
 */

/**
 * @returns {Promise<VariableUsageMode>}
 */
export function getVariableUsageMode() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.VARIABLE_USAGE, (result) => {
      const v = result[STORAGE_KEYS.VARIABLE_USAGE];
      resolve(VARIABLE_USAGE_MODES.includes(v) ? v : DEFAULT_VARIABLE_USAGE_MODE);
    });
  });
}

/**
 * @param {VariableUsageMode} mode
 * @returns {Promise<void>}
 */
export function setVariableUsageMode(mode) {
  return new Promise((resolve) => {
    const next = VARIABLE_USAGE_MODES.includes(mode) ? mode : DEFAULT_VARIABLE_USAGE_MODE;
    chrome.storage.local.set({ [STORAGE_KEYS.VARIABLE_USAGE]: next }, resolve);
  });
}

/**
 * @typedef {'varName'|'custom'} VariablePlaceholderMode
 */

/**
 * @returns {Promise<VariablePlaceholderMode>}
 */
export function getVariablePlaceholderMode() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.VARIABLE_PLACEHOLDER_MODE, (result) => {
      const v = result[STORAGE_KEYS.VARIABLE_PLACEHOLDER_MODE];
      resolve(VARIABLE_PLACEHOLDER_MODES.includes(v) ? v : DEFAULT_VARIABLE_PLACEHOLDER_MODE);
    });
  });
}

/**
 * @param {VariablePlaceholderMode} mode
 * @returns {Promise<void>}
 */
export function setVariablePlaceholderMode(mode) {
  return new Promise((resolve) => {
    const next = VARIABLE_PLACEHOLDER_MODES.includes(mode) ? mode : DEFAULT_VARIABLE_PLACEHOLDER_MODE;
    chrome.storage.local.set({ [STORAGE_KEYS.VARIABLE_PLACEHOLDER_MODE]: next }, resolve);
  });
}

/**
 * @returns {Promise<string>}
 */
export function getVariablePlaceholderCustomText() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS.VARIABLE_PLACEHOLDER_CUSTOM_TEXT, (result) => {
      const v = result[STORAGE_KEYS.VARIABLE_PLACEHOLDER_CUSTOM_TEXT];
      resolve(typeof v === 'string' ? v : DEFAULT_VARIABLE_PLACEHOLDER_CUSTOM_TEXT);
    });
  });
}

/**
 * @param {string} text
 * @returns {Promise<void>}
 */
export function setVariablePlaceholderCustomText(text) {
  return new Promise((resolve) => {
    const next = typeof text === 'string' ? text : DEFAULT_VARIABLE_PLACEHOLDER_CUSTOM_TEXT;
    chrome.storage.local.set({ [STORAGE_KEYS.VARIABLE_PLACEHOLDER_CUSTOM_TEXT]: next }, resolve);
  });
}

/** @typedef {{ pageSize: number, viewMode: 'list'|'card'|'card-grid', showToolbar?: boolean, toolbarAdd?: boolean, toolbarSearch?: boolean, toolbarSettings?: boolean, fabIconEnabled?: boolean, useProviderIcon?: boolean, fabIcon?: string, fabIconDark?: string, iconPreset?: string, customIconsEnabled?: boolean, contextMenuUseCustomIcon?: boolean, defaultView?: 'all'|'favourites'|'skills'|'skillFavourites' }} FloatingMenuDisplaySettings */

/**
 * @returns {Promise<FloatingMenuDisplaySettings>}
 */
export function getFloatingMenuDisplaySettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [
        STORAGE_KEYS.FLOATING_MENU_PAGE_SIZE,
        STORAGE_KEYS.FLOATING_MENU_VIEW_MODE,
        STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ENABLED,
        STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ADD,
        STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SEARCH,
        STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SETTINGS,
        STORAGE_KEYS.FLOATING_MENU_FAB_ICON_ENABLED,
        STORAGE_KEYS.FLOATING_MENU_USE_PROVIDER_ICON,
        STORAGE_KEYS.FLOATING_MENU_FAB_ICON,
        STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK,
        STORAGE_KEYS.FLOATING_MENU_ICON_PRESET,
        STORAGE_KEYS.CUSTOM_ICONS_ENABLED,
        STORAGE_KEYS.CONTEXT_MENU_USE_CUSTOM_ICON,
        STORAGE_KEYS.FLOATING_MENU_DEFAULT_VIEW,
      ],
      (result) => {
        const pageSize = result[STORAGE_KEYS.FLOATING_MENU_PAGE_SIZE];
        const viewMode = result[STORAGE_KEYS.FLOATING_MENU_VIEW_MODE];
        const showToolbar = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ENABLED];
        const toolbarAdd = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ADD];
        const toolbarSearch = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SEARCH];
        const toolbarSettings = result[STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SETTINGS];
        const fabIconEnabled = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON_ENABLED];
        const useProviderIcon = result[STORAGE_KEYS.FLOATING_MENU_USE_PROVIDER_ICON];
        const fabIcon = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON];
        const fabIconDark = result[STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK];
        const iconPreset = result[STORAGE_KEYS.FLOATING_MENU_ICON_PRESET];
        const customIconsEnabled = result[STORAGE_KEYS.CUSTOM_ICONS_ENABLED];
        const contextMenuUseCustomIcon = result[STORAGE_KEYS.CONTEXT_MENU_USE_CUSTOM_ICON];
        const defaultView = result[STORAGE_KEYS.FLOATING_MENU_DEFAULT_VIEW];
        resolve({
          pageSize:
            typeof pageSize === 'number' && POPUP_PAGE_SIZE_OPTIONS.includes(pageSize)
              ? pageSize
              : DEFAULT_FLOATING_MENU_PAGE_SIZE,
          viewMode:
            viewMode === 'list' || viewMode === 'card' || viewMode === 'card-grid'
              ? viewMode
              : DEFAULT_FLOATING_MENU_VIEW_MODE,
          showToolbar: typeof showToolbar === 'boolean' ? showToolbar : DEFAULT_FLOATING_MENU_TOOLBAR_ENABLED,
          toolbarAdd: typeof toolbarAdd === 'boolean' ? toolbarAdd : DEFAULT_FLOATING_MENU_TOOLBAR_ADD,
          toolbarSearch: typeof toolbarSearch === 'boolean' ? toolbarSearch : DEFAULT_FLOATING_MENU_TOOLBAR_SEARCH,
          toolbarSettings: typeof toolbarSettings === 'boolean' ? toolbarSettings : DEFAULT_FLOATING_MENU_TOOLBAR_SETTINGS,
          fabIconEnabled: typeof fabIconEnabled === 'boolean' ? fabIconEnabled : DEFAULT_FLOATING_MENU_FAB_ICON_ENABLED,
          useProviderIcon: typeof useProviderIcon === 'boolean' ? useProviderIcon : DEFAULT_FLOATING_MENU_USE_PROVIDER_ICON,
          fabIcon: typeof fabIcon === 'string' ? fabIcon : '',
          fabIconDark: typeof fabIconDark === 'string' ? fabIconDark : '',
          iconPreset: iconPreset === 'preset2' || iconPreset === 'preset3' || iconPreset === 'custom' ? iconPreset : DEFAULT_FLOATING_MENU_ICON_PRESET,
          customIconsEnabled: typeof customIconsEnabled === 'boolean' ? customIconsEnabled : DEFAULT_CUSTOM_ICONS_ENABLED,
          contextMenuUseCustomIcon: typeof contextMenuUseCustomIcon === 'boolean' ? contextMenuUseCustomIcon : DEFAULT_CONTEXT_MENU_USE_CUSTOM_ICON,
          defaultView: defaultView === 'favourites' || defaultView === 'skills' || defaultView === 'skillFavourites' ? defaultView : 'all',
        });
      }
    );
  });
}

/**
 * @param {FloatingMenuDisplaySettings} settings
 * @returns {Promise<void>}
 */
export function setFloatingMenuDisplaySettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        [STORAGE_KEYS.FLOATING_MENU_PAGE_SIZE]: settings.pageSize,
        [STORAGE_KEYS.FLOATING_MENU_VIEW_MODE]: settings.viewMode,
        [STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ENABLED]: settings.showToolbar !== false,
        [STORAGE_KEYS.FLOATING_MENU_TOOLBAR_ADD]: settings.toolbarAdd !== false,
        [STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SEARCH]: settings.toolbarSearch !== false,
        [STORAGE_KEYS.FLOATING_MENU_TOOLBAR_SETTINGS]: settings.toolbarSettings !== false,
        [STORAGE_KEYS.FLOATING_MENU_FAB_ICON_ENABLED]: settings.fabIconEnabled !== false,
        [STORAGE_KEYS.FLOATING_MENU_USE_PROVIDER_ICON]: !!settings.useProviderIcon,
        [STORAGE_KEYS.FLOATING_MENU_DISPLAY_SYNC]: Date.now(),
        [STORAGE_KEYS.FLOATING_MENU_FAB_ICON]: typeof settings.fabIcon === 'string' ? settings.fabIcon : '',
        [STORAGE_KEYS.FLOATING_MENU_FAB_ICON_DARK]: typeof settings.fabIconDark === 'string' ? settings.fabIconDark : '',
        [STORAGE_KEYS.FLOATING_MENU_ICON_PRESET]: settings.settings.iconPreset === 'preset2' || settings.iconPreset === 'preset3' || settings.iconPreset === 'custom' ? settings.iconPreset : DEFAULT_FLOATING_MENU_ICON_PRESET,
        [STORAGE_KEYS.CUSTOM_ICONS_ENABLED]: settings.customIconsEnabled !== false,
        [STORAGE_KEYS.CONTEXT_MENU_USE_CUSTOM_ICON]: !!settings.contextMenuUseCustomIcon,
        [STORAGE_KEYS.FLOATING_MENU_DEFAULT_VIEW]: settings.defaultView === 'favourites' || settings.defaultView === 'skills' || settings.defaultView === 'skillFavourites' ? settings.defaultView : 'all',
      },
      resolve
    );
  });
}
