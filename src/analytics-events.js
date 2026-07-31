/**
 * Centralized analytics event names (call-site labels only).
 * Tracking is disabled: TRACKING_ENABLED is false and trackEvent() never sends data.
 */

/** When false, trackEvent() is a no-op. Always false in this release. */
export const TRACKING_ENABLED = false;

export const ANALYTICS_EVENTS = Object.freeze({
  // Prompt events
  PROMPT_ADDED: 'prompt_added',
  PROMPT_COPIED: 'prompt_copied',
  PROMPT_USED: 'prompt_used',
  PROMPTS_IMPORTED: 'prompts_imported',
  PROMPTS_EXPORTED: 'prompts_exported',

  // Skill events
  SKILL_ADDED: 'skill_added',
  SKILL_COPIED: 'skill_copied',
  SKILL_USED: 'skill_used',
  SKILLS_IMPORTED: 'skills_imported',
  SKILLS_EXPORTED: 'skills_exported',
});

/**
 * Optional event attribute guide (documentation-only; unused while tracking is off).
 */
export const ANALYTICS_EVENT_ATTRS = Object.freeze({
  [ANALYTICS_EVENTS.PROMPT_ADDED]: ['type', 'source', 'surface'],
  [ANALYTICS_EVENTS.PROMPT_COPIED]: ['source', 'slot'],
  [ANALYTICS_EVENTS.PROMPT_USED]: ['source', 'provider', 'slot'],
  [ANALYTICS_EVENTS.PROMPTS_IMPORTED]: ['count', 'format', 'source'],
  [ANALYTICS_EVENTS.PROMPTS_EXPORTED]: ['count', 'format', 'source', 'type'],
  [ANALYTICS_EVENTS.SKILL_ADDED]: ['type', 'source', 'surface'],
  [ANALYTICS_EVENTS.SKILL_COPIED]: ['source', 'slot'],
  [ANALYTICS_EVENTS.SKILL_USED]: ['source', 'provider', 'slot'],
  [ANALYTICS_EVENTS.SKILLS_IMPORTED]: ['count', 'format', 'source'],
  [ANALYTICS_EVENTS.SKILLS_EXPORTED]: ['count', 'format', 'source', 'type'],
});
