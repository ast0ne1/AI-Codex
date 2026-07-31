/**
 * Content script entry: run injector when SharePoint integration is enabled.
 */
import { getSharePointListConfigsForInjection, getSharePointEnabled } from './src/storage.js';
import { initInjector } from './src/injector.js';

Promise.all([getSharePointEnabled(), getSharePointListConfigsForInjection()])
  .then(([enabled, listConfigs]) => {
    if (!enabled) return;
    return initInjector(listConfigs);
  })
  .catch((err) => console.error('[AI Codex]', err));
