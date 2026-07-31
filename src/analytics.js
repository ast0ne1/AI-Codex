/**
 * Analytics stub: tracking is disabled for this release.
 * Call sites may still invoke trackEvent; it is always a no-op.
 */
import { TRACKING_ENABLED } from './analytics-events.js';

/**
 * @returns {Promise<string>}
 */
export function getVisitorId() {
  return Promise.resolve('');
}

/**
 * No-op. Kept so existing call sites do not need to be removed.
 * @param {string} _name
 * @param {Record<string, string|number|boolean>} [_data]
 */
export function trackEvent(_name, _data = {}) {
  if (!TRACKING_ENABLED) return;
}
