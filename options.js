/**
 * Options page: tabbed (Prompt Management, Display, SharePoint Lists, …). Saves to chrome.storage.local.
 */
import {
  getSharePointListConfigs,
  setSharePointListConfigs,
  getSharePointActiveListIds,
  setSharePointActiveListIds,
  getPopupSettings,
  setPopupSettings,
  getTheme,
  setTheme,
  getThemePreset,
  setThemePreset,
  getCustomThemeLight,
  setCustomThemeLight,
  getCustomThemeDark,
  setCustomThemeDark,
  getCustomHeaderEnabled,
  setCustomHeaderEnabled,
  getCustomHeaderPrefix,
  setCustomHeaderPrefix,
  getCustomHeaderStyle,
  setCustomHeaderStyle,
  getHeaderDisplayTitle,
  getFloatingMenuUrls,
  setFloatingMenuUrls,
  getFloatingMenuEnabled,
  setFloatingMenuEnabled,
  getFloatingMenuPosition,
  setFloatingMenuPosition,
  getFloatingMenuDisplaySettings,
  setFloatingMenuDisplaySettings,
  getContextMenuEnabled,
  setContextMenuEnabled,
  getContextMenuUsePromptEnabled,
  setContextMenuUsePromptEnabled,
  getContextMenuCopyPromptEnabled,
  setContextMenuCopyPromptEnabled,
  getContextMenuAddPromptEnabled,
  setContextMenuAddPromptEnabled,
  getContextMenuUseSkillEnabled,
  setContextMenuUseSkillEnabled,
  getContextMenuCopySkillEnabled,
  setContextMenuCopySkillEnabled,
  getContextMenuAddSkillEnabled,
  setContextMenuAddSkillEnabled,
  getContextMenuBroadSiteAccess,
  setContextMenuBroadSiteAccess,
  setSharePointEnabled,
  getSharePointEnabled,
  getSharePointMenuFeatures,
  setSharePointMenuFeatures,
  getSkillsEnabled,
  setSkillsEnabled,
  setMode,
  getPrompts,
  setPrompts,
  addPrompt,
  createPrompt,
  getSkills,
  setSkills,
  createSkill,
  addSkill,
  updateSkill,
  removeSkill,
  clearSkills,
  updatePrompt,
  removePrompt,
  clearPrompts,
  getAllTags,
  replaceTag,
  removeTagFromAll,
  getTagColors,
  setTagColor,
  setTagColors,
  getFavourites,
  setFavourites,
  toggleFavourite,
  getSkillFavourites,
  setSkillFavourites,
  toggleSkillFavourite,
  getShortcutSlots,
  setShortcutSlots,
  getProviders,
  setProviders,
  getSkillProviders,
  setSkillProviders,
  getFloatingMenuProviderIds,
  setFloatingMenuProviderIds,
  getVariableUsageMode,
  setVariableUsageMode,
  getVariablePlaceholderMode,
  setVariablePlaceholderMode,
  getVariablePlaceholderCustomText,
  setVariablePlaceholderCustomText,
  composePromptOutput,
  buildSkillsAttachment,
  getOptionsVisibleTabs,
  setOptionsVisibleTabs,
  getDefaultFormBehaviors,
  setDefaultFormBehaviors,
} from './src/storage.js';
import {
  collectMatchPatternsFromProviders,
  BROAD_OPTIONAL_HTTP_MATCH_PATTERNS,
  matchPatternsToPermissionOriginPatterns,
} from './src/dynamic-content-scripts.js';
import { DEFAULT_CHAT_PROVIDERS } from './src/config/default-providers.js';
import {
  STORAGE_KEYS,
  DEFAULT_COLUMN_MAP,
  DEFAULT_POPUP_PAGE_SIZE,
  DEFAULT_POPUP_VIEW_MODE,
  DEFAULT_THEME,
  TAG_COLOR_PRESETS,
  DEFAULT_TAG_COLOR,
  DEFAULT_VARIABLE_USAGE_MODE,
  VARIABLE_USAGE_MODES,
  DEFAULT_VARIABLE_PLACEHOLDER_MODE,
  VARIABLE_PLACEHOLDER_MODES,
  THEME_OPTIONS,
  THEME_PRESET_OPTIONS,
  DEFAULT_THEME_PRESET,
  THEME_CSS_VARS,
  DEFAULT_THEME_VARS,
  DEFAULT_CONTEXT_MENU_ENABLED,
  DEFAULT_CONTEXT_MENU_USE_PROMPT_ENABLED,
  DEFAULT_CONTEXT_MENU_COPY_PROMPT_ENABLED,
  DEFAULT_CONTEXT_MENU_ADD_PROMPT_ENABLED,
  DEFAULT_CONTEXT_MENU_USE_SKILL_ENABLED,
  DEFAULT_CONTEXT_MENU_COPY_SKILL_ENABLED,
  DEFAULT_CONTEXT_MENU_ADD_SKILL_ENABLED,
  DEFAULT_CONTEXT_MENU_BROAD_SITE_ACCESS,
  DEFAULT_OPTIONS_VISIBLE_TABS,
  FORM_BEHAVIOR_OPTIONS,
  DEFAULT_ADD_BEHAVIOR,
  DEFAULT_EDIT_BEHAVIOR,
  DEFAULT_VIEW_BEHAVIOR,
  DEFAULT_FLOATING_MENU_PAGE_SIZE,
  DEFAULT_FLOATING_MENU_VIEW_MODE,
  DEFAULT_FLOATING_MENU_TOOLBAR_ENABLED,
  DEFAULT_FLOATING_MENU_USE_PROVIDER_ICON,
  DEFAULT_POPUP_USE_CUSTOM_ICON,
  DEFAULT_CUSTOM_HEADER_ENABLED,
  DEFAULT_CUSTOM_HEADER_PREFIX,
  DEFAULT_CUSTOM_HEADER_STYLE,
  DEFAULT_FLOATING_MENU_ICON_PRESET,
  DEFAULT_CUSTOM_ICONS_ENABLED,
  ICON_PRESET_OPTIONS,
  collectAllListUrlPatterns,
} from './src/config/constants.js';
import { trackEvent } from './src/analytics.js';
import { ANALYTICS_EVENTS } from './src/analytics-events.js';
import { applyCustomThemeStyle, removeCustomThemeStyle } from './src/theme.js';

function normalizedStoredFormBehavior(raw) {
  return FORM_BEHAVIOR_OPTIONS.includes(raw) ? raw : 'sidepanel';
}

const DISPLAY_CONFIG_SESSION_KEY = 'displayConfigLevel';
const DISPLAY_CONFIG_BASIC = 'basic';
const DISPLAY_CONFIG_ADVANCED = 'advanced';

const navTabs = document.querySelector('nav.tabs');
const tabButtons = navTabs ? navTabs.querySelectorAll('.tab') : [];
const mainEl = document.querySelector('main');
const panels = mainEl ? mainEl.querySelectorAll('.tab-panel') : [];
const panelDisplay = document.getElementById('panel-display');
const displayConfigBasicBtn = document.getElementById('display-config-basic');
const displayConfigAdvancedBtn = document.getElementById('display-config-advanced');
const pageSizeEl = document.getElementById('page-size');
const viewModeEl = document.getElementById('view-mode');
const popupDefaultViewEl = document.getElementById('popup-default-view');
const popupUseCustomIconEl = document.getElementById('popup-use-custom-icon');
const themePresetEl = document.getElementById('theme-preset');
const themeEl = document.getElementById('theme');
const themeCustomiseWrap = document.getElementById('theme-customise-wrap');
const themeCustomiseBtn = document.getElementById('theme-customise-btn');
const modalCustomTheme = document.getElementById('modal-custom-theme');
const modalCustomThemeCancel = document.getElementById('modal-custom-theme-cancel');
const modalCustomThemeSave = document.getElementById('modal-custom-theme-save');
const customThemeVarsEl = document.getElementById('custom-theme-vars');
const customHeaderEnabledEl = document.getElementById('custom-header-enabled');
const customHeaderOptionsWrapEl = document.getElementById('custom-header-options-wrap');
const customHeaderPrefixEl = document.getElementById('custom-header-prefix');
const floatingMenuUrlsEl = document.getElementById('floating-menu-urls');
const floatingMenuEnabledEl = document.getElementById('floating-menu-enabled');
const floatingMenuDisplaySectionEl = document.getElementById('floating-menu-display-section');
const floatingMenuUrlsWrapEl = document.getElementById('floating-menu-urls-wrap');
const floatingMenuProvidersWrapEl = document.getElementById('floating-menu-providers-wrap');
const floatingMenuProviderSelectEl = document.getElementById('floating-menu-provider-select');
const floatingMenuProvidersListEl = document.getElementById('floating-menu-providers-list');
const floatingMenuDisplayOptionsWrapEl = document.getElementById('floating-menu-display-options-wrap');
const floatingMenuWhenEnabledWrapEl = document.getElementById('floating-menu-when-enabled-wrap');
const floatingMenuPageSizeEl = document.getElementById('floating-menu-page-size');
const floatingMenuViewModeEl = document.getElementById('floating-menu-view-mode');
const floatingMenuDefaultViewEl = document.getElementById('floating-menu-default-view');
const floatingMenuUseProviderIconEl = document.getElementById('floating-menu-use-provider-icon');
const floatingMenuToolbarEnabledEl = document.getElementById('floating-menu-toolbar-enabled');
const floatingMenuToolbarItemsWrap = document.getElementById('floating-menu-toolbar-items-wrap');
const floatingMenuToolbarAddEl = document.getElementById('floating-menu-toolbar-add');
const floatingMenuToolbarSearchEl = document.getElementById('floating-menu-toolbar-search');
const floatingMenuToolbarSettingsEl = document.getElementById('floating-menu-toolbar-settings');
const customIconsEnabledEl = document.getElementById('custom-icons-enabled');
const customIconsOptionsWrapEl = document.getElementById('custom-icons-options-wrap');
const customIconPresetEl = document.getElementById('custom-icon-preset');
const customIconPresetPreviewEl = document.getElementById('custom-icon-preset-preview');
const customIconUploadWrapEl = document.getElementById('custom-icon-upload-wrap');
const floatingMenuFabIconEnabledEl = document.getElementById('floating-menu-fab-icon-enabled');
const floatingMenuFabIconInputEl = document.getElementById('floating-menu-fab-icon-input');
const floatingMenuFabIconChooseBtn = document.getElementById('floating-menu-fab-icon-choose');
const floatingMenuFabIconPreviewEl = document.getElementById('floating-menu-fab-icon-preview');
const floatingMenuFabIconClearBtn = document.getElementById('floating-menu-fab-icon-clear');
const floatingMenuFabIconDarkInputEl = document.getElementById('floating-menu-fab-icon-dark-input');
const floatingMenuFabIconDarkChooseBtn = document.getElementById('floating-menu-fab-icon-dark-choose');
const floatingMenuFabIconDarkPreviewEl = document.getElementById('floating-menu-fab-icon-dark-preview');
const floatingMenuFabIconDarkClearBtn = document.getElementById('floating-menu-fab-icon-dark-clear');
const contextMenuEnabledEl = document.getElementById('context-menu-enabled');
const contextMenuItemsWrap = document.getElementById('context-menu-items-wrap');
const contextMenuUsePromptEnabledEl = document.getElementById('context-menu-use-prompt-enabled');
const contextMenuCopyPromptEnabledEl = document.getElementById('context-menu-copy-prompt-enabled');
const contextMenuAddPromptEnabledEl = document.getElementById('context-menu-add-prompt-enabled');
const contextMenuUseSkillEnabledEl = document.getElementById('context-menu-use-skill-enabled');
const contextMenuCopySkillEnabledEl = document.getElementById('context-menu-copy-skill-enabled');
const contextMenuAddSkillEnabledEl = document.getElementById('context-menu-add-skill-enabled');
const contextMenuBroadSiteAccessEl = document.getElementById('context-menu-broad-site-access');
const contextMenuUseCustomIconEl = document.getElementById('context-menu-use-custom-icon');
const sharepointMenuEnabledEl = document.getElementById('sharepoint-menu-enabled');
const sharepointMenuDetailEl = document.getElementById('sharepoint-menu-detail');
const sharepointActiveListSelectEl = document.getElementById('sharepoint-active-list-select');
const sharepointActiveListsChipsEl = document.getElementById('sharepoint-active-lists-chips');
const btnAddSharepointList = document.getElementById('btn-add-sharepoint-list');
const sharepointListsListEl = document.getElementById('sharepoint-lists-list');
const sharepointListsEmptyEl = document.getElementById('sharepoint-lists-empty');
const modalSharepointList = document.getElementById('modal-sharepoint-list');
const modalSharepointListTitleEl = document.getElementById('modal-sharepoint-list-title');
const formSharepointList = document.getElementById('form-sharepoint-list');
const splIdEl = document.getElementById('spl-id');
const splNameEl = document.getElementById('spl-name');
const splPatternsEl = document.getElementById('spl-patterns');
const splColTitleEl = document.getElementById('spl-col-title');
const splColDescriptionEl = document.getElementById('spl-col-description');
const splColContentEl = document.getElementById('spl-col-content');
const splColTagsEl = document.getElementById('spl-col-tags');
const splModalCancelBtn = document.getElementById('spl-modal-cancel');
const saveBtn = document.getElementById('save');
const statusEl = document.getElementById('status');
const actionsFooterEl = document.getElementById('actions-footer');
const linkAddPrompt = document.getElementById('link-add-prompt');
const btnExport = document.getElementById('btn-export');
const inputImport = document.getElementById('input-import');
const importStatusEl = document.getElementById('import-status');
const promptMgmtListEl = document.getElementById('prompt-mgmt-list');
const promptMgmtEmptyEl = document.getElementById('prompt-mgmt-empty');
const promptMgmtSearchEl = document.getElementById('prompt-mgmt-search');
const pmViewListBtn = document.getElementById('pm-view-list');
const pmViewCardBtn = document.getElementById('pm-view-card');
const pmViewCardGridBtn = document.getElementById('pm-view-card-grid');
const pmFilterAllBtn = document.getElementById('pm-filter-all');
const pmFilterFavouritesBtn = document.getElementById('pm-filter-favourites');
const pmFilterVersionHistoryBtn = document.getElementById('pm-filter-version-history');
const skillFilterAllBtn = document.getElementById('skill-filter-all');
const skillFilterFavouritesBtn = document.getElementById('skill-filter-favourites');
const skillFilterVersionHistoryBtn = document.getElementById('skill-filter-version-history');
const modalVersionHistory = document.getElementById('modal-version-history');
const versionHistoryListEl = document.getElementById('version-history-list');
const versionHistoryTitleEl = document.getElementById('modal-version-history-title');
const versionHistoryMetaEl = document.getElementById('version-history-meta');
const versionHistoryFieldsEl = document.getElementById('version-history-fields');
const versionHistoryContentEl = document.getElementById('version-history-content');
const versionHistorySingleView = document.getElementById('version-history-single-view');
const versionHistoryDiffView = document.getElementById('version-history-diff-view');
const versionDiffFromEl = document.getElementById('version-diff-from');
const versionDiffToEl = document.getElementById('version-diff-to');
const versionHistoryDiffOutput = document.getElementById('version-history-diff-output');
const versionHistoryRestoreBtn = document.getElementById('version-history-restore-btn');
const promptMgmtDangerSection = document.querySelector('#panel-prompt .prompt-mgmt-danger');
const skillMgmtDangerSection = document.querySelector('#panel-skills .prompt-mgmt-danger');
const promptMgmtSearchRowEl = document.querySelector('#panel-prompt .prompt-mgmt-search-row');
const promptMgmtListSectionEl = document.querySelector('#panel-prompt .prompt-mgmt-list-section');
const variableUsageModeEl = document.getElementById('variable-usage-mode');
const variablePlaceholderModeEl = document.getElementById('variable-placeholder-mode');
const variablePlaceholderCustomWrapEl = document.getElementById('variable-placeholder-custom-wrap');
const variablePlaceholderCustomEl = document.getElementById('variable-placeholder-custom');
const optionsTabVisibleSharepointEl = document.getElementById('options-tab-visible-sharepoint');
const optionsTabVisibleSkillsEl = document.getElementById('options-tab-visible-skills');
const optionsTabVisibleTagsEl = document.getElementById('options-tab-visible-tags');
const optionsTabVisibleProvidersEl = document.getElementById('options-tab-visible-providers');
const optionsTabVisibleProviderPromptsEl = document.getElementById('options-tab-visible-provider-prompts');
const optionsTabVisibleProviderSkillsEl = document.getElementById('options-tab-visible-provider-skills');
const optionsTabVisibleShortcutsEl = document.getElementById('options-tab-visible-shortcuts');
const optionsTabVisibleBackupEl = document.getElementById('options-tab-visible-backup');
const optionsTabVisibleFaqEl = document.getElementById('options-tab-visible-faq');
const optionsTabVisibleAboutEl = document.getElementById('options-tab-visible-about');
const optionsTabsSelectAllBtn = document.getElementById('options-tabs-select-all');
const optionsTabsDeselectAllBtn = document.getElementById('options-tabs-deselect-all');
const defaultAddBehaviorEl = document.getElementById('default-add-behavior');
const defaultEditBehaviorEl = document.getElementById('default-edit-behavior');
const defaultViewBehaviorEl = document.getElementById('default-view-behavior');
const skillsEnabledEl = document.getElementById('skills-enabled');
const providersListEl = document.getElementById('providers-list');
const providersListEmptyEl = document.getElementById('providers-list-empty');
const btnAddProvider = document.getElementById('btn-add-provider');
const btnAddProviderText = document.getElementById('btn-add-provider-text');
const providersTabPrompts = document.getElementById('providers-tab-prompts');
const providersTabSkills = document.getElementById('providers-tab-skills');
const providersSectionTitleEl = document.getElementById('providers-section-title');
const providersSectionHintEl = document.getElementById('providers-section-hint');
const modalProvider = document.getElementById('modal-provider');
const modalProviderTitleEl = document.getElementById('modal-provider-title');
const formProvider = document.getElementById('form-provider');
const providerIdEl = document.getElementById('provider-id');
const providerNameEl = document.getElementById('provider-name');
const providerPatternsEl = document.getElementById('provider-patterns');
const providerPatternsLabelEl = document.getElementById('provider-patterns-label');
const providerPatternsHintEl = document.getElementById('provider-patterns-hint');
const providerSelectorEl = document.getElementById('provider-selector');
const providerSelectorLabelEl = document.getElementById('provider-selector-label');
const providerSelectorHintEl = document.getElementById('provider-selector-hint');
const providerIconUrlEl = document.getElementById('provider-icon-url');
const providerIconFileEl = document.getElementById('provider-icon-file');
const providerIconPreviewWrapEl = document.getElementById('provider-icon-preview-wrap');
const providerIconPreviewEl = document.getElementById('provider-icon-preview');
const providerIconClearBtn = document.getElementById('provider-icon-clear');
const providerIconDarkUrlEl = document.getElementById('provider-icon-dark-url');
const providerIconDarkFileEl = document.getElementById('provider-icon-dark-file');
const providerIconDarkPreviewWrapEl = document.getElementById('provider-icon-dark-preview-wrap');
const providerIconDarkPreviewEl = document.getElementById('provider-icon-dark-preview');
const providerIconDarkClearBtn = document.getElementById('provider-icon-dark-clear');
const providerModalAdvancedToggleWrapEl = document.getElementById('provider-modal-advanced-toggle-wrap');
const providerModalAdvancedBtn = document.getElementById('provider-modal-advanced-btn');
const providerModalAdvancedSection = document.getElementById('provider-modal-advanced-section');
const providerModalAdvancedBtnText = document.getElementById('provider-modal-advanced-btn-text');
const providerPromptIframeFieldsEl = document.getElementById('provider-prompt-iframe-fields');
const providerIframeEnabledEl = document.getElementById('provider-iframe-enabled');
const providerIframePatternsEl = document.getElementById('provider-iframe-patterns');

/** When set, this data URL is used as the provider icon instead of the URL input (modal session only). */
let providerModalIconDataUrl = null;
/** Dark-mode variant; same semantics as `providerModalIconDataUrl`. */
let providerModalIconDarkDataUrl = null;
const providerModalCancelBtn = document.getElementById('provider-modal-cancel');
const providerModalSaveBtn = document.getElementById('provider-modal-save');
const modalEditPrompt = document.getElementById('modal-edit-prompt');
const formEditPrompt = document.getElementById('form-edit-prompt');
const tagListEl = document.getElementById('tag-list');
const tagListEmptyEl = document.getElementById('tag-list-empty');
const editPromptIdEl = document.getElementById('edit-prompt-id');
const editPromptTitleEl = document.getElementById('edit-prompt-title');
const editPromptDescEl = document.getElementById('edit-prompt-description');
const editPromptTagsContainerEl = document.getElementById('edit-prompt-tags-container');
const editPromptSkillsContainerEl = document.getElementById('edit-prompt-skills-container');
const editPromptTagNewEl = document.getElementById('edit-prompt-tag-new');
const editPromptTagAddBtn = document.getElementById('edit-prompt-tag-add');
const editPromptContentEl = document.getElementById('edit-prompt-content');
const editPromptInsertVariableBtn = document.getElementById('edit-prompt-insert-variable');
const editPromptVariableHintEl = document.getElementById('edit-prompt-variable-hint');
const editPromptCancelBtn = document.getElementById('edit-prompt-cancel');
const editPromptSaveBtn = document.getElementById('edit-prompt-save');
const editPromptDeleteBtn = document.getElementById('edit-prompt-delete');
const tagAddNameEl = document.getElementById('tag-add-name');
const tagAddPromptsTriggerEl = document.getElementById('tag-add-prompts-trigger');
const tagAddPromptsDropdownEl = document.getElementById('tag-add-prompts-dropdown');
const tagAddSkillsTriggerEl = document.getElementById('tag-add-skills-trigger');
const tagAddSkillsDropdownEl = document.getElementById('tag-add-skills-dropdown');
const tagAddBtn = document.getElementById('tag-add-btn');
const modalRenameTag = document.getElementById('modal-rename-tag');
const renameTagCurrentEl = document.getElementById('rename-tag-current');
const renameTagInputEl = document.getElementById('rename-tag-input');
const formRenameTag = document.getElementById('form-rename-tag');
const renameTagCancelBtn = document.getElementById('rename-tag-cancel');
const renameTagSubmitBtn = document.getElementById('rename-tag-submit');
const modalEditTag = document.getElementById('modal-edit-tag');
const editTagTitleEl = document.getElementById('edit-tag-title');
const editTagDescEl = document.getElementById('edit-tag-desc');
const editTagNameEl = document.getElementById('edit-tag-name');
const editTagListEl = document.getElementById('edit-tag-list');
const editTagSkillsListEl = document.getElementById('edit-tag-skills-list');
const editTagPromptsSectionEl = document.getElementById('edit-tag-prompts-section');
const editTagSkillsSectionEl = document.getElementById('edit-tag-skills-section');
const editTagPromptsEmptyEl = document.getElementById('edit-tag-prompts-empty');
const editTagSkillsEmptyEl = document.getElementById('edit-tag-skills-empty');
const editTagTabPromptsBtn = document.getElementById('edit-tag-tab-prompts');
const editTagTabSkillsBtn = document.getElementById('edit-tag-tab-skills');
const editTagCancelBtn = document.getElementById('edit-tag-cancel');
const editTagSaveBtn = document.getElementById('edit-tag-save');
const btnBackupExport = document.getElementById('btn-backup-export');
const inputBackupImport = document.getElementById('input-backup-import');
const backupStatusEl = document.getElementById('backup-status');
const btnClearAll = document.getElementById('btn-clear-all');
const aboutVersionEl = document.getElementById('about-version');
const modalClearAll = document.getElementById('modal-clear-all');
const modalClearAllTitle = document.getElementById('modal-clear-all-title');
const modalClearAllDesc = document.getElementById('modal-clear-all-desc');
const modalClearAllMessage = document.getElementById('modal-clear-all-message');
const modalClearAllStep2 = document.getElementById('modal-clear-all-step2');
const modalClearAllInput = document.getElementById('modal-clear-all-input');
const modalClearAllCancel = document.getElementById('modal-clear-all-cancel');
const modalClearAllConfirm = document.getElementById('modal-clear-all-confirm');
/** 'all' | 'favourites' - which action the clear-all modal is for */
let clearAllModalMode = 'all';
const modalConfirm = document.getElementById('modal-confirm');
const modalConfirmTitleEl = document.getElementById('modal-confirm-title');
const modalConfirmDescEl = document.getElementById('modal-confirm-desc');
const modalConfirmCancelBtn = document.getElementById('modal-confirm-cancel');
const modalConfirmOkBtn = document.getElementById('modal-confirm-ok');
const modalCsvImport = document.getElementById('modal-csv-import');
const csvMapTitleEl = document.getElementById('csv-map-title');
const csvMapContentEl = document.getElementById('csv-map-content');
const csvMapDescriptionEl = document.getElementById('csv-map-description');
const csvMapTagsEl = document.getElementById('csv-map-tags');
const csvImportCountEl = document.getElementById('csv-import-count');
const csvImportExampleTextEl = document.getElementById('csv-import-example-text');
const csvImportUseFirstRowAsHeaderEl = document.getElementById('csv-import-use-first-row-as-header');
const modalCsvImportCancelBtn = document.getElementById('modal-csv-import-cancel');
const modalCsvImportConfirmBtn = document.getElementById('modal-csv-import-confirm');
const csvImportHintEl = document.getElementById('csv-import-hint');
const btnPromptImport = document.getElementById('btn-prompt-import');
const modalPromptImportSource = document.getElementById('modal-prompt-import-source');
const btnImportLocalFile = document.getElementById('btn-import-local-file');
const btnImportWebXlsx = document.getElementById('btn-import-web-xlsx');
const modalPromptImportSourceCancel = document.getElementById('modal-prompt-import-source-cancel');
const modalWebXlsxImport = document.getElementById('modal-web-xlsx-import');
const webXlsxUrlEl = document.getElementById('web-xlsx-url');
const webXlsxErrorEl = document.getElementById('web-xlsx-error');
const modalWebXlsxBack = document.getElementById('modal-web-xlsx-back');
const modalWebXlsxCancel = document.getElementById('modal-web-xlsx-cancel');
const modalWebXlsxLoad = document.getElementById('modal-web-xlsx-load');
const modalImportConflicts = document.getElementById('modal-import-conflicts');
const importConflictsSummaryEl = document.getElementById('import-conflicts-summary');
const importConflictsBulkRow = document.getElementById('import-conflicts-bulk-row');
const importConflictsBulkAction = document.getElementById('import-conflicts-bulk-action');
const importConflictsTbody = document.getElementById('import-conflicts-tbody');
const modalImportConflictsCancel = document.getElementById('modal-import-conflicts-cancel');
const modalImportConflictsConfirm = document.getElementById('modal-import-conflicts-confirm');
const skillMgmtListEl = document.getElementById('skill-mgmt-list');
const skillMgmtEmptyEl = document.getElementById('skill-mgmt-empty');
const skillMgmtSearchEl = document.getElementById('skill-mgmt-search');
const skillViewListBtn = document.getElementById('skill-view-list');
const skillViewCardBtn = document.getElementById('skill-view-card');
const skillViewCardGridBtn = document.getElementById('skill-view-card-grid');
const btnAddSkill = document.getElementById('btn-add-skill');
const inputSkillImport = document.getElementById('input-skill-import');
const btnExportSkills = document.getElementById('btn-export-skills');
const modalExportSelect = document.getElementById('modal-export-select');
const modalExportSelectTitleEl = document.getElementById('modal-export-select-title');
const modalExportSelectHintEl = document.getElementById('modal-export-select-hint');
const modalExportSelectSearchEl = document.getElementById('modal-export-select-search');
const modalExportSelectListEl = document.getElementById('modal-export-select-list');
const modalExportSelectCountEl = document.getElementById('modal-export-select-count');
const modalExportSelectAllBtn = document.getElementById('modal-export-select-all');
const modalExportSelectNoneBtn = document.getElementById('modal-export-select-none');
const modalExportSelectCancelBtn = document.getElementById('modal-export-select-cancel');
const modalExportSelectConfirmBtn = document.getElementById('modal-export-select-confirm');
/** @type {'prompts' | 'skills' | null} */
let exportSelectKind = null;
const skillImportStatusEl = document.getElementById('skill-import-status');
const btnClearAllSkills = document.getElementById('btn-clear-all-skills');
const modalEditSkill = document.getElementById('modal-edit-skill');
const formEditSkill = document.getElementById('form-edit-skill');
const editSkillIdEl = document.getElementById('edit-skill-id');
const editSkillTitleEl = document.getElementById('edit-skill-title');
const editSkillDescriptionEl = document.getElementById('edit-skill-description');
const editSkillTagsContainerEl = document.getElementById('edit-skill-tags-container');
const editSkillTagNewEl = document.getElementById('edit-skill-tag-new');
const editSkillTagAddBtn = document.getElementById('edit-skill-tag-add');
const editSkillFileEl = document.getElementById('edit-skill-file');
const editSkillContentEl = document.getElementById('edit-skill-content');
const editSkillCancelBtn = document.getElementById('edit-skill-cancel');
const editSkillDeleteBtn = document.getElementById('edit-skill-delete');
const editSkillSaveBtn = document.getElementById('edit-skill-save');

if (aboutVersionEl && chrome.runtime?.getManifest) {
  const manifest = chrome.runtime.getManifest();
  aboutVersionEl.textContent = `v${manifest.version || '0.2.0'}`;
}

/** Prompt Management tab: 'list' | 'card' */
let promptMgmtViewMode = 'card';
/** Prompt Management sub-filter: 'all' | 'favourites' | 'version-history' | 'variable-usage' */
let promptMgmtFilter = 'all';
let promptMgmtPrompts = [];
/** @type {string[]} */
let promptMgmtFavourites = [];
/** @type {Record<string, string>} */
let promptMgmtTagColors = {};
let skillMgmtViewMode = 'card';
/** Skills Management filter: 'all' | 'favourites' | 'version-history' */
let skillMgmtFilter = 'all';
let skillMgmtSkills = [];
/** @type {string[]} */
let skillMgmtFavourites = [];
const SKILL_MODAL_STATE_KEY = 'skillFormState';
/** Carries analytics `source` for the next **new** skill saved from the Options modal (e.g. context-menu handoff). Cleared on close or when opening edit. */
let skillModalAddAnalyticsSource = '';
const SKILL_MODAL_ADD_ANALYTICS_SOURCES = new Set(['float-ui', 'popup', 'context-menu', 'options']);

function setSkillModalAddSourceFromHandoff(analyticsSource) {
  skillModalAddAnalyticsSource =
    analyticsSource && SKILL_MODAL_ADD_ANALYTICS_SOURCES.has(analyticsSource) ? analyticsSource : '';
}

function resolveSkillModalAddedAnalyticsSource() {
  return skillModalAddAnalyticsSource && SKILL_MODAL_ADD_ANALYTICS_SOURCES.has(skillModalAddAnalyticsSource)
    ? skillModalAddAnalyticsSource
    : 'options';
}

let currentSkillFileMetadata = null;
let activeProviderType = 'prompt';

const OPTIONS_TAB_VISIBILITY_MAP = {
  skills: { buttonId: 'tab-skills', panelId: 'panel-skills', input: () => optionsTabVisibleSkillsEl },
  tags: { buttonId: 'tab-tags', panelId: 'panel-tags', input: () => optionsTabVisibleTagsEl },
  providers: { buttonId: 'tab-providers', panelId: 'panel-providers', input: () => optionsTabVisibleProvidersEl },
  sharepoint: { buttonId: 'tab-sharepoint', panelId: 'panel-sharepoint', input: () => optionsTabVisibleSharepointEl },
  shortcuts: { buttonId: 'tab-shortcuts', panelId: 'panel-shortcuts', input: () => optionsTabVisibleShortcutsEl },
  backup: { buttonId: 'tab-backup', panelId: 'panel-backup', input: () => optionsTabVisibleBackupEl },
  faq: { buttonId: 'tab-faq', panelId: 'panel-faq', input: () => optionsTabVisibleFaqEl },
  about: { buttonId: 'tab-about', panelId: 'panel-about', input: () => optionsTabVisibleAboutEl },
};

function resolveTheme(pref) {
  if (pref === 'dark' || pref === 'light') return pref;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

async function injectCustomThemeStyle() {
  const [customLight, customDark] = await Promise.all([getCustomThemeLight(), getCustomThemeDark()]);
  applyCustomThemeStyle(customLight, customDark);
}

async function applyTheme(preset, variantPref) {
  const pre = preset ?? themePresetEl?.value ?? DEFAULT_THEME_PRESET;
  const resolved = resolveTheme(variantPref ?? themeEl?.value);
  document.documentElement.dataset.themePreset = pre;
  document.documentElement.dataset.theme = resolved;
  if (pre === 'custom') {
    await injectCustomThemeStyle();
  } else {
    removeCustomThemeStyle();
  }
}

function showStatus(message, success = true) {
  statusEl.textContent = message;
  statusEl.className = 'status ' + (success ? 'success' : '');
  if (message) setTimeout(() => { statusEl.textContent = ''; statusEl.className = 'status'; }, 3000);
}

function showImportStatus(message, success = true) {
  importStatusEl.textContent = message;
  importStatusEl.className = 'hint status-inline ' + (success ? 'success' : '');
  if (message) setTimeout(() => { importStatusEl.textContent = ''; importStatusEl.className = 'hint status-inline'; }, 4000);
}

function showSkillImportStatus(message, success = true) {
  if (!skillImportStatusEl) return;
  skillImportStatusEl.textContent = message;
  skillImportStatusEl.className = 'hint status-inline ' + (success ? 'success' : '');
  if (message) setTimeout(() => { skillImportStatusEl.textContent = ''; skillImportStatusEl.className = 'hint status-inline'; }, 4000);
}

function showBackupStatus(message, success = true) {
  if (!backupStatusEl) return;
  backupStatusEl.textContent = message;
  backupStatusEl.className = 'hint status-inline ' + (success ? 'success' : '');
  if (message) setTimeout(() => { backupStatusEl.textContent = ''; backupStatusEl.className = 'hint status-inline'; }, 5000);
}

function getOptionsVisibleTabsFromForm() {
  return {
    ...DEFAULT_OPTIONS_VISIBLE_TABS,
    sharepoint: optionsTabVisibleSharepointEl ? optionsTabVisibleSharepointEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.sharepoint,
    skills: optionsTabVisibleSkillsEl ? optionsTabVisibleSkillsEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.skills,
    tags: optionsTabVisibleTagsEl ? optionsTabVisibleTagsEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.tags,
    providers: optionsTabVisibleProvidersEl ? optionsTabVisibleProvidersEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.providers,
    providerPrompts: optionsTabVisibleProviderPromptsEl ? optionsTabVisibleProviderPromptsEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.providerPrompts,
    providerSkills: optionsTabVisibleProviderSkillsEl ? optionsTabVisibleProviderSkillsEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.providerSkills,
    shortcuts: optionsTabVisibleShortcutsEl ? optionsTabVisibleShortcutsEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.shortcuts,
    backup: optionsTabVisibleBackupEl ? optionsTabVisibleBackupEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.backup,
    faq: optionsTabVisibleFaqEl ? optionsTabVisibleFaqEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.faq,
    about: optionsTabVisibleAboutEl ? optionsTabVisibleAboutEl.checked : DEFAULT_OPTIONS_VISIBLE_TABS.about,
  };
}

function setOptionsVisibleTabsForm(values) {
  const next = { ...DEFAULT_OPTIONS_VISIBLE_TABS, ...(values || {}) };
  if (optionsTabVisibleSharepointEl) optionsTabVisibleSharepointEl.checked = next.sharepoint !== false;
  if (optionsTabVisibleSkillsEl) optionsTabVisibleSkillsEl.checked = next.skills !== false;
  if (optionsTabVisibleTagsEl) optionsTabVisibleTagsEl.checked = next.tags !== false;
  if (optionsTabVisibleProvidersEl) optionsTabVisibleProvidersEl.checked = next.providers !== false;
  if (optionsTabVisibleProviderPromptsEl) optionsTabVisibleProviderPromptsEl.checked = next.providerPrompts !== false;
  if (optionsTabVisibleProviderSkillsEl) optionsTabVisibleProviderSkillsEl.checked = next.providerSkills !== false;
  if (optionsTabVisibleShortcutsEl) optionsTabVisibleShortcutsEl.checked = next.shortcuts !== false;
  if (optionsTabVisibleBackupEl) optionsTabVisibleBackupEl.checked = next.backup !== false;
  if (optionsTabVisibleFaqEl) optionsTabVisibleFaqEl.checked = next.faq !== false;
  if (optionsTabVisibleAboutEl) optionsTabVisibleAboutEl.checked = next.about !== false;
}

function setAllOptionsVisibleTabs(visible) {
  Object.values(OPTIONS_TAB_VISIBILITY_MAP).forEach((cfg) => {
    const input = cfg.input();
    if (input) input.checked = visible;
  });
  if (optionsTabVisibleProviderPromptsEl) optionsTabVisibleProviderPromptsEl.checked = visible;
  if (optionsTabVisibleProviderSkillsEl) optionsTabVisibleProviderSkillsEl.checked = visible;
  applyOptionsTabVisibility();
}

async function persistOptionsTabVisibility() {
  await setOptionsVisibleTabs(getOptionsVisibleTabsFromForm());
}

function setDefaultFormBehaviorsForm(values) {
  const next = values && typeof values === 'object' ? values : {};
  if (defaultAddBehaviorEl) defaultAddBehaviorEl.value = FORM_BEHAVIOR_OPTIONS.includes(next.add) ? next.add : DEFAULT_ADD_BEHAVIOR;
  if (defaultEditBehaviorEl) defaultEditBehaviorEl.value = FORM_BEHAVIOR_OPTIONS.includes(next.edit) ? next.edit : DEFAULT_EDIT_BEHAVIOR;
  if (defaultViewBehaviorEl) defaultViewBehaviorEl.value = FORM_BEHAVIOR_OPTIONS.includes(next.view) ? next.view : DEFAULT_VIEW_BEHAVIOR;
}

function getDefaultFormBehaviorsFromForm() {
  return {
    add: defaultAddBehaviorEl && FORM_BEHAVIOR_OPTIONS.includes(defaultAddBehaviorEl.value) ? defaultAddBehaviorEl.value : DEFAULT_ADD_BEHAVIOR,
    edit: defaultEditBehaviorEl && FORM_BEHAVIOR_OPTIONS.includes(defaultEditBehaviorEl.value) ? defaultEditBehaviorEl.value : DEFAULT_EDIT_BEHAVIOR,
    view: defaultViewBehaviorEl && FORM_BEHAVIOR_OPTIONS.includes(defaultViewBehaviorEl.value) ? defaultViewBehaviorEl.value : DEFAULT_VIEW_BEHAVIOR,
  };
}

function applyOptionsTabVisibility() {
  const prefs = getOptionsVisibleTabsFromForm();
  Object.entries(OPTIONS_TAB_VISIBILITY_MAP).forEach(([key, cfg]) => {
    const btn = document.getElementById(cfg.buttonId);
    if (!btn) return;
    const hiddenForUser = prefs[key] === false;
    btn.classList.toggle('hidden', hiddenForUser);
  });

  const providersVisible = prefs.providers !== false;
  if (optionsTabVisibleProviderPromptsEl) optionsTabVisibleProviderPromptsEl.disabled = !providersVisible;
  if (optionsTabVisibleProviderSkillsEl) optionsTabVisibleProviderSkillsEl.disabled = !providersVisible;

  document.querySelectorAll('.options-tab-sub-label').forEach((lbl) => {
    lbl.classList.toggle('is-disabled', !providersVisible);
  });

  if (providersTabPrompts) providersTabPrompts.classList.toggle('hidden', !providersVisible || prefs.providerPrompts === false);
  if (providersTabSkills) providersTabSkills.classList.toggle('hidden', !providersVisible || prefs.providerSkills === false);

  if (providersVisible) {
    const promptsHidden = prefs.providerPrompts === false;
    const skillsHidden = prefs.providerSkills === false;
    if (promptsHidden && !skillsHidden && activeProviderType === 'prompt') {
      switchProviderType('skill');
    } else if (skillsHidden && !promptsHidden && activeProviderType === 'skill') {
      switchProviderType('prompt');
    } else if (promptsHidden && skillsHidden) {
      switchProviderType('prompt');
    }
  }

  const activeTab = document.querySelector('nav.tabs .tab.active');
  if (activeTab && activeTab.classList.contains('hidden')) {
    switchTab('panel-display');
  }
}

/** Generate a URL-safe id from heading text; optional suffix for deduplication. */
function slugify(text, usedIds = new Set()) {
  const base = String(text)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'section';
  let id = base;
  let n = 0;
  while (usedIds.has(id)) {
    n++;
    id = base + '-' + n;
  }
  usedIds.add(id);
  return id;
}

/** Scroll the options page so a FAQ guide heading sits near the top (window scroll; avoids scrollIntoView quirks in flex layouts). */
function scrollFaqHeadingIntoView(headingEl) {
  if (!headingEl || typeof headingEl.getBoundingClientRect !== 'function') return;
  const offset = 12;
  const y = headingEl.getBoundingClientRect().top + window.pageYOffset - offset;
  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
}

function queryFaqHeadingByHashFragment(contentRoot, id) {
  if (!contentRoot || !id) return null;
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    try {
      return contentRoot.querySelector('#' + CSS.escape(id));
    } catch (_) {
      /* invalid selector */
    }
  }
  return document.getElementById(id);
}

// FAQ: simple markdown → HTML (headings, lists, images, bold, code, hr, paragraphs). Headings get id attributes for TOC links.
function renderMarkdown(md) {
  const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines = md.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const out = [];
  const usedIds = new Set();
  let inList = false;
  const flushList = () => {
    if (inList) { out.push('</ul>'); inList = false; }
  };
  const inline = (text) => {
    return escape(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  };
  const stripInline = (text) => String(text).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').trim();
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (trimmed === '---' || trimmed === '***') {
      flushList();
      out.push('<hr />');
      continue;
    }
    const imgLine = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgLine) {
      flushList();
      let src = imgLine[2].trim();
      if (!/^https?:\/\//i.test(src) && typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function') {
        src = chrome.runtime.getURL(src.replace(/^\//, ''));
      }
      out.push(
        '<p class="faq-guide-img-wrap"><img src="' +
          escape(src) +
          '" alt="' +
          escape(imgLine[1]) +
          '" class="faq-guide-img" loading="lazy" /></p>',
      );
      continue;
    }
    if (/^###\s/.test(trimmed)) {
      flushList();
      const text = trimmed.slice(3).trim();
      const id = slugify(stripInline(text), usedIds);
      out.push('<h3 id="' + escape(id) + '">' + inline(text) + '</h3>');
      continue;
    }
    if (/^##\s/.test(trimmed)) {
      flushList();
      const text = trimmed.slice(2).trim();
      const id = slugify(stripInline(text), usedIds);
      out.push('<h2 id="' + escape(id) + '">' + inline(text) + '</h2>');
      continue;
    }
    if (/^#\s/.test(trimmed)) {
      flushList();
      const text = trimmed.slice(1).trim();
      const id = slugify(stripInline(text), usedIds);
      out.push('<h1 id="' + escape(id) + '">' + inline(text) + '</h1>');
      continue;
    }
    if (/^-\s+/.test(trimmed)) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push('<li>' + inline(trimmed.slice(2).trim()) + '</li>');
      continue;
    }
    if (trimmed === '') {
      flushList();
      continue;
    }
    flushList();
    out.push('<p>' + inline(trimmed) + '</p>');
  }
  flushList();
  return out.join('\n');
}

/** Build and populate the FAQ table of contents from the rendered content. */
function buildFaqToc() {
  const toc = document.getElementById('faq-guide-toc');
  const content = document.getElementById('faq-guide-content');
  if (!toc || !content) return;
  const headings = content.querySelectorAll('h1, h2, h3');
  if (headings.length === 0) return;
  const ul = document.createElement('ul');
  ul.className = 'faq-guide-toc-list';
  headings.forEach((h) => {
    const id = h.id;
    if (!id) return;
    const li = document.createElement('li');
    li.className = 'faq-guide-toc-item faq-guide-toc-' + h.tagName.toLowerCase();
    const a = document.createElement('a');
    a.href = '#' + id;
    a.textContent = h.textContent || '';
    a.className = 'faq-guide-toc-link';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      scrollFaqHeadingIntoView(h);
      if (history.replaceState) {
        const path = window.location.pathname + window.location.search + '#' + id;
        history.replaceState(null, '', path);
      }
    });
    li.appendChild(a);
    ul.appendChild(li);
  });
  toc.innerHTML = '';
  toc.appendChild(ul);
  toc.hidden = false;
}

async function loadShortcutsPanel() {
  const sel1 = document.getElementById('shortcut-slot-1');
  const sel2 = document.getElementById('shortcut-slot-2');
  const sel3 = document.getElementById('shortcut-slot-3');
  const sel4 = document.getElementById('shortcut-slot-4');
  if (!sel1 || !sel2 || !sel3 || !sel4) return;
  const [prompts, slots] = await Promise.all([getPrompts(), getShortcutSlots()]);
  const optionsHtml = prompts.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.title || 'Untitled')}</option>`).join('');
  const fill = (sel, value) => {
    const first = sel.options[0] ? sel.options[0].outerHTML : '<option value="">— None —</option>';
    sel.innerHTML = first + optionsHtml;
    sel.value = value || '';
  };
  fill(sel1, slots.slot1);
  fill(sel2, slots.slot2);
  fill(sel3, slots.slot3);
  fill(sel4, slots.slot4);
}

function escapeHtml(s) {
  if (s == null) return '';
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

let faqGuideLoaded = false;
async function loadFaqGuide() {
  if (faqGuideLoaded) return;
  const wrap = document.getElementById('faq-guide-wrap');
  const loading = document.getElementById('faq-guide-loading');
  const content = document.getElementById('faq-guide-content');
  const body = document.getElementById('faq-guide-body');
  const errEl = document.getElementById('faq-guide-error');
  if (!wrap || !content) return;
  try {
    const url = chrome.runtime.getURL('USER_GUIDE.md');
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    content.innerHTML = renderMarkdown(text);
    buildFaqToc();
    if (body) body.hidden = false;
    if (window.location.hash && window.location.hash.length > 1) {
      const id = window.location.hash.slice(1);
      const target = queryFaqHeadingByHashFragment(content, id);
      if (target) setTimeout(() => scrollFaqHeadingIntoView(target), 120);
    }
    if (loading) loading.hidden = true;
    if (errEl) errEl.hidden = true;
    faqGuideLoaded = true;
  } catch (e) {
    if (loading) loading.hidden = true;
    if (errEl) {
      errEl.textContent = 'Could not load user guide.';
      errEl.hidden = false;
    }
  }
}

// Tab switching — query DOM each time so it works even if initial refs were empty
function switchTab(panelId) {
  if (!panelId || typeof panelId !== 'string') return;
  const nav = document.querySelector('nav.tabs');
  const tabs = nav ? nav.querySelectorAll('.tab[data-panel]') : [];
  const main = document.querySelector('main');
  const panelEls = main ? main.querySelectorAll('.tab-panel') : [];
  tabs.forEach((btn) => {
    const isActive = btn.getAttribute('data-panel') === panelId;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  panelEls.forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== panelId);
  });
  if (actionsFooterEl) {
    const showSaveFooter = panelId === 'panel-display' || panelId === 'panel-sharepoint';
    actionsFooterEl.hidden = !showSaveFooter;
  }
  if (panelId === 'panel-tags') {
    loadTagAddPrompts();
    loadTagAddSkills();
    loadTagList();
  }
  if (panelId === 'panel-prompt') {
    loadPromptManagementList();
    updateClearAllButtonLabel();
  }
  if (panelId === 'panel-skills') {
    loadSkillsManagementList();
  }
  if (panelId === 'panel-faq') {
    loadFaqGuide();
  }
  if (panelId === 'panel-shortcuts') {
    loadShortcutsPanel();
  }
  if (panelId === 'panel-providers') {
    loadProvidersList();
  }
  if (panelId === 'panel-display') {
    loadFloatingMenuProvidersList();
  }
  if (panelId === 'panel-sharepoint') {
    loadSharePointListsPanel();
  }
}

// Tab clicks: delegate on document so tabs work even if nav wasn’t ready at load
document.body.addEventListener('click', (e) => {
  const tab = e.target.closest('nav.tabs .tab[data-panel]');
  if (tab) switchTab(tab.getAttribute('data-panel'));
});

const SHAREPOINT_LIST_ICON =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>';

/** Display tab: show Assign lists only when SharePoint menu (Save to library) is enabled. */
function updateSharePointMenuDetailVisibility() {
  if (!sharepointMenuDetailEl || !sharepointMenuEnabledEl) return;
  sharepointMenuDetailEl.hidden = !sharepointMenuEnabledEl.checked;
}

function sharePointListDisplayTitle(cfg, index) {
  if (cfg?.name && String(cfg.name).trim()) return String(cfg.name).trim();
  if (cfg?.id === 'default') return 'Default';
  return `List ${index + 1}`;
}

function getSharePointActiveListIdsFromDom() {
  if (!sharepointActiveListsChipsEl) return [];
  return Array.from(sharepointActiveListsChipsEl.querySelectorAll('[data-list-config-id]'))
    .map((el) => el.getAttribute('data-list-config-id'))
    .filter(Boolean);
}

function refreshSharePointActiveListDropdown(configs, selectedIds) {
  if (!sharepointActiveListSelectEl) return;
  const selectedSet = new Set(selectedIds);
  sharepointActiveListSelectEl.innerHTML = '<option value="">Select from list to add…</option>';
  const sorted = [...configs].sort((a, b) =>
    sharePointListDisplayTitle(a, configs.indexOf(a)).localeCompare(
      sharePointListDisplayTitle(b, configs.indexOf(b)),
      undefined,
      { sensitivity: 'base' },
    ),
  );
  sorted.forEach((c) => {
    if (selectedSet.has(c.id)) return;
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = sharePointListDisplayTitle(c, configs.indexOf(c));
    sharepointActiveListSelectEl.appendChild(o);
  });
}

function loadSharePointAssignListsUI(configs, activeIdsRaw) {
  if (!sharepointActiveListsChipsEl || !sharepointActiveListSelectEl) return;
  const list = Array.isArray(configs) ? configs : [];
  const byId = new Map(list.map((c) => [c.id, c]));
  const selectedIds = Array.isArray(activeIdsRaw) ? activeIdsRaw.filter((id) => byId.has(id)) : [];

  sharepointActiveListsChipsEl.innerHTML = '';
  selectedIds.forEach((id) => {
    const cfg = byId.get(id);
    if (!cfg) return;
    const title = sharePointListDisplayTitle(cfg, list.indexOf(cfg));
    const chip = document.createElement('div');
    chip.className = 'floating-menu-provider-chip';
    chip.setAttribute('data-list-config-id', cfg.id);
    chip.setAttribute('role', 'listitem');
    chip.innerHTML = `
      <span class="floating-menu-provider-chip-icon">${SHAREPOINT_LIST_ICON}</span>
      <span class="floating-menu-provider-chip-name">${escapeHtml(title)}</span>
      <button type="button" class="floating-menu-provider-chip-remove" aria-label="Remove ${escapeAttr(title)}" title="Remove">×</button>
    `;
    chip.querySelector('.floating-menu-provider-chip-remove')?.addEventListener('click', (e) => {
      e.preventDefault();
      chip.remove();
      refreshSharePointActiveListDropdown(list, getSharePointActiveListIdsFromDom());
    });
    sharepointActiveListsChipsEl.appendChild(chip);
  });
  refreshSharePointActiveListDropdown(list, getSharePointActiveListIdsFromDom());
  sharepointActiveListSelectEl.onchange = () => {
    const id = sharepointActiveListSelectEl.value;
    if (!id) return;
    const cfg = list.find((c) => c.id === id);
    if (!cfg) return;
    const title = sharePointListDisplayTitle(cfg, list.indexOf(cfg));
    const chip = document.createElement('div');
    chip.className = 'floating-menu-provider-chip';
    chip.setAttribute('data-list-config-id', cfg.id);
    chip.setAttribute('role', 'listitem');
    chip.innerHTML = `
      <span class="floating-menu-provider-chip-icon">${SHAREPOINT_LIST_ICON}</span>
      <span class="floating-menu-provider-chip-name">${escapeHtml(title)}</span>
      <button type="button" class="floating-menu-provider-chip-remove" aria-label="Remove ${escapeAttr(title)}" title="Remove">×</button>
    `;
    chip.querySelector('.floating-menu-provider-chip-remove')?.addEventListener('click', (e) => {
      e.preventDefault();
      chip.remove();
      refreshSharePointActiveListDropdown(list, getSharePointActiveListIdsFromDom());
    });
    sharepointActiveListsChipsEl.appendChild(chip);
    sharepointActiveListSelectEl.value = '';
    refreshSharePointActiveListDropdown(list, getSharePointActiveListIdsFromDom());
  };
}

async function loadSharePointAssignLists() {
  const [configs, activeIds] = await Promise.all([getSharePointListConfigs(), getSharePointActiveListIds()]);
  loadSharePointAssignListsUI(configs, activeIds);
}

function renderSharePointListsList(configs) {
  if (!sharepointListsListEl) return;
  const list = Array.isArray(configs) ? configs : [];
  sharepointListsListEl.innerHTML = '';
  if (sharepointListsEmptyEl) {
    sharepointListsEmptyEl.hidden = list.length > 0;
  }
  const canDelete = list.length > 1;
  list.forEach((cfg, i) => {
    const li = document.createElement('li');
    li.className = 'providers-list-item providers-list-item--with-actions';
    li.setAttribute('role', 'listitem');
    const nPatterns = (cfg.patterns || []).length;
    const sub = nPatterns ? `${nPatterns} URL prefix(es)` : 'No URL prefixes (Save will not appear)';
    li.innerHTML = `
      <span class="providers-list-item-icon">${SHAREPOINT_LIST_ICON}</span>
      <div class="providers-list-item-main" role="button" tabindex="0" data-spl-id="${escapeAttr(cfg.id)}">
        <span class="providers-list-item-name">${escapeHtml(sharePointListDisplayTitle(cfg, i))}</span>
        <span class="providers-list-item-patterns hint">${escapeHtml(sub)}</span>
      </div>
      <button type="button" class="btn btn-ghost btn-icon-only btn-sharepoint-list-delete" data-spl-id="${escapeAttr(cfg.id)}"
        aria-label="Remove list" title="Remove" ${canDelete ? '' : 'disabled'}>×</button>
    `;
    const main = li.querySelector('.providers-list-item-main');
    const openEdit = () => {
      openSharePointListModal(cfg);
    };
    main?.addEventListener('click', openEdit);
    main?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEdit();
      }
    });
    li.querySelector('.btn-sharepoint-list-delete')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!canDelete) return;
      removeSharePointListConfig(cfg.id);
    });
    sharepointListsListEl.appendChild(li);
  });
}

async function refreshAllSharePointListsUi(configs) {
  const list = Array.isArray(configs) ? configs : await getSharePointListConfigs();
  renderSharePointListsList(list);
}

async function loadSharePointListsPanel() {
  await refreshAllSharePointListsUi(await getSharePointListConfigs());
}

function openSharePointListModal(cfg) {
  if (!modalSharepointList || !formSharepointList) return;
  if (cfg) {
    if (modalSharepointListTitleEl) modalSharepointListTitleEl.textContent = 'Edit list';
    if (splIdEl) splIdEl.value = cfg.id || '';
    if (splNameEl) splNameEl.value = cfg.name || '';
    if (splPatternsEl) splPatternsEl.value = (cfg.patterns || []).join('\n');
    const cm = cfg.columnMap || {};
    if (splColTitleEl) splColTitleEl.value = cm.title || '';
    if (splColDescriptionEl) splColDescriptionEl.value = cm.description ?? '';
    if (splColContentEl) splColContentEl.value = cm.content || '';
    if (splColTagsEl) splColTagsEl.value = (cm.tagFields || []).join('\n');
  } else {
    if (modalSharepointListTitleEl) modalSharepointListTitleEl.textContent = 'Add list';
    if (splIdEl) splIdEl.value = '';
    if (splNameEl) splNameEl.value = '';
    if (splPatternsEl) splPatternsEl.value = '';
    if (splColTitleEl) splColTitleEl.value = DEFAULT_COLUMN_MAP.title;
    if (splColDescriptionEl) splColDescriptionEl.value = DEFAULT_COLUMN_MAP.description ?? '';
    if (splColContentEl) splColContentEl.value = DEFAULT_COLUMN_MAP.content;
    if (splColTagsEl) splColTagsEl.value = (DEFAULT_COLUMN_MAP.tagFields || []).join('\n');
  }
  modalSharepointList.showModal();
}

function closeSharePointListModal() {
  if (modalSharepointList) modalSharepointList.close();
}

async function saveSharePointListFromModal() {
  if (!splIdEl || !splNameEl || !splPatternsEl || !splColTitleEl || !splColDescriptionEl || !splColContentEl || !splColTagsEl) return;
  const existingId = splIdEl.value.trim();
  const name = splNameEl.value.trim();
  const patternsRaw = splPatternsEl.value || '';
  const patterns = patternsRaw
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (patterns.length === 0) {
    showStatus('Add at least one URL prefix so this list can match a SharePoint view.', false);
    return;
  }
  const title = splColTitleEl.value.trim() || DEFAULT_COLUMN_MAP.title;
  const description = splColDescriptionEl.value.trim() ?? DEFAULT_COLUMN_MAP.description;
  const content = splColContentEl.value.trim() || DEFAULT_COLUMN_MAP.content;
  const tagFields = parseSharePointTagFieldLines(splColTagsEl.value);
  const record = {
    id: existingId || newSharePointConfigId(),
    name,
    patterns,
    columnMap: { title, description, content, tagFields },
  };
  const configs = await getSharePointListConfigs();
  let next;
  if (existingId) {
    const idx = configs.findIndex((c) => c.id === existingId);
    next = [...configs];
    if (idx >= 0) next[idx] = record;
    else next.push(record);
  } else {
    next = [...configs, record];
  }
  await setSharePointListConfigs(next);
  closeSharePointListModal();
  await refreshAllSharePointListsUi(await getSharePointListConfigs());
  await loadSharePointAssignLists();
  showStatus('SharePoint list saved.');
}

async function removeSharePointListConfig(id) {
  if (!id) return;
  const configs = await getSharePointListConfigs();
  if (configs.length <= 1) return;
  const next = configs.filter((c) => c.id !== id);
  await setSharePointListConfigs(next);
  await refreshAllSharePointListsUi(await getSharePointListConfigs());
  await loadSharePointAssignLists();
  showStatus('List removed.');
}

if (sharepointMenuEnabledEl) {
  sharepointMenuEnabledEl.addEventListener('change', () => {
    updateSharePointMenuDetailVisibility();
    if (sharepointMenuEnabledEl.checked) void loadSharePointAssignLists();
  });
}

if (btnAddSharepointList) {
  btnAddSharepointList.addEventListener('click', () => openSharePointListModal(null));
}

if (modalSharepointList) {
  modalSharepointList.querySelector('.modal-sharepoint-list-close')?.addEventListener('click', closeSharePointListModal);
  modalSharepointList.addEventListener('cancel', closeSharePointListModal);
}
if (splModalCancelBtn) splModalCancelBtn.addEventListener('click', closeSharePointListModal);
if (formSharepointList) {
  formSharepointList.addEventListener('submit', (e) => {
    e.preventDefault();
    saveSharePointListFromModal();
  });
}
if (skillsEnabledEl) skillsEnabledEl.addEventListener('change', () => setSkillsEnabled(skillsEnabledEl.checked));

const persistBehaviors = () => setDefaultFormBehaviors(getDefaultFormBehaviorsFromForm());
if (defaultAddBehaviorEl) defaultAddBehaviorEl.addEventListener('change', persistBehaviors);
if (defaultEditBehaviorEl) defaultEditBehaviorEl.addEventListener('change', persistBehaviors);
if (defaultViewBehaviorEl) defaultViewBehaviorEl.addEventListener('change', persistBehaviors);

// Add prompt: open side panel (handled by background)
if (linkAddPrompt) {
  linkAddPrompt.href = '#';
  linkAddPrompt.addEventListener('click', async (e) => {
    e.preventDefault();
    const behavior = await new Promise((resolve) =>
      chrome.storage.local.get(STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR, (r) => resolve(r?.[STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR]))
    );
    const b = normalizedStoredFormBehavior(behavior);
    if (b === 'modal') {
      showPromptDialog(null);
    } else if (b === 'extended') {
      chrome.windows.getCurrent((currentWindow) => {
        chrome.runtime.sendMessage({
          type: 'OPEN_PROMPT_PANEL',
          state: { itemType: 'prompt', chooseType: false, surfacePreference: 'extended', analyticsSource: 'options' },
          windowId: currentWindow?.id,
        });
      });
    } else {
      chrome.windows.getCurrent((currentWindow) => {
        chrome.runtime.sendMessage({
          type: 'OPEN_PROMPT_PANEL',
          state: { itemType: 'prompt', chooseType: false, surfacePreference: 'sidepanel', analyticsSource: 'options' },
          windowId: currentWindow?.id,
        });
      });
    }
  });
}

// Prompt Management: list/card view toggle
function setPromptMgmtView(mode) {
  promptMgmtViewMode = mode;
  if (pmViewListBtn) pmViewListBtn.classList.toggle('active', mode === 'list');
  if (pmViewCardBtn) pmViewCardBtn.classList.toggle('active', mode === 'card');
  if (pmViewCardGridBtn) pmViewCardGridBtn.classList.toggle('active', mode === 'card-grid');
  renderPromptManagementList();
}

function filterPromptsBySearch(prompts, query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return prompts;
  return prompts.filter((p) => {
    const title = (p.title || '').toLowerCase();
    const desc = (p.description || '').toLowerCase();
    const content = (p.content || '').toLowerCase();
    const tags = (p.tags || []).map((t) => t.toLowerCase()).join(' ');
    return title.includes(q) || desc.includes(q) || content.includes(q) || tags.includes(q);
  });
}

if (pmViewListBtn) pmViewListBtn.addEventListener('click', () => setPromptMgmtView('list'));
if (pmViewCardBtn) pmViewCardBtn.addEventListener('click', () => setPromptMgmtView('card'));
if (pmViewCardGridBtn) pmViewCardGridBtn.addEventListener('click', () => setPromptMgmtView('card-grid'));
if (skillViewListBtn) skillViewListBtn.addEventListener('click', () => setSkillMgmtView('list'));
if (skillViewCardBtn) skillViewCardBtn.addEventListener('click', () => setSkillMgmtView('card'));
if (skillViewCardGridBtn) skillViewCardGridBtn.addEventListener('click', () => setSkillMgmtView('card-grid'));

function updateClearAllButtonLabel() {
  if (!btnClearAll) return;
  const isFavourites = promptMgmtFilter === 'favourites';
  const isVersionHistory = promptMgmtFilter === 'version-history';
  if (promptMgmtDangerSection) promptMgmtDangerSection.hidden = isVersionHistory;
  const label = isFavourites ? 'Clear all favourites' : 'Clear all prompts';
  const icon = btnClearAll.querySelector('.btn-icon');
  btnClearAll.innerHTML = (icon ? icon.outerHTML : '') + ' ' + label;
  btnClearAll.setAttribute('aria-label', label);
  btnClearAll.setAttribute('title', label);
}
function setPromptMgmtFilter(filter) {
  promptMgmtFilter = filter;
  if (pmFilterAllBtn) pmFilterAllBtn.classList.toggle('active', filter === 'all');
  if (pmFilterFavouritesBtn) pmFilterFavouritesBtn.classList.toggle('active', filter === 'favourites');
  if (pmFilterVersionHistoryBtn) pmFilterVersionHistoryBtn.classList.toggle('active', filter === 'version-history');
  if (pmFilterAllBtn) pmFilterAllBtn.setAttribute('aria-selected', String(filter === 'all'));
  if (pmFilterFavouritesBtn) pmFilterFavouritesBtn.setAttribute('aria-selected', String(filter === 'favourites'));
  if (pmFilterVersionHistoryBtn) pmFilterVersionHistoryBtn.setAttribute('aria-selected', String(filter === 'version-history'));
  updateClearAllButtonLabel();
  const showList = filter === 'all' || filter === 'favourites' || filter === 'version-history';
  if (promptMgmtSearchRowEl) promptMgmtSearchRowEl.hidden = !showList;
  if (promptMgmtListSectionEl) promptMgmtListSectionEl.hidden = !showList;
  renderPromptManagementList();
}
if (pmFilterAllBtn) pmFilterAllBtn.addEventListener('click', () => setPromptMgmtFilter('all'));
if (pmFilterFavouritesBtn) pmFilterFavouritesBtn.addEventListener('click', () => setPromptMgmtFilter('favourites'));
if (pmFilterVersionHistoryBtn) pmFilterVersionHistoryBtn.addEventListener('click', () => setPromptMgmtFilter('version-history'));

if (promptMgmtSearchEl) {
  promptMgmtSearchEl.addEventListener('input', () => renderPromptManagementList());
  promptMgmtSearchEl.addEventListener('search', () => renderPromptManagementList());
}
if (skillMgmtSearchEl) {
  skillMgmtSearchEl.addEventListener('input', () => renderSkillsManagementList());
  skillMgmtSearchEl.addEventListener('search', () => renderSkillsManagementList());
}
function setSkillMgmtFilter(filter) {
  skillMgmtFilter = filter === 'favourites' || filter === 'version-history' ? filter : 'all';
  if (skillFilterAllBtn) skillFilterAllBtn.classList.toggle('active', skillMgmtFilter === 'all');
  if (skillFilterFavouritesBtn) skillFilterFavouritesBtn.classList.toggle('active', skillMgmtFilter === 'favourites');
  if (skillFilterVersionHistoryBtn) skillFilterVersionHistoryBtn.classList.toggle('active', skillMgmtFilter === 'version-history');
  if (skillFilterAllBtn) skillFilterAllBtn.setAttribute('aria-selected', String(skillMgmtFilter === 'all'));
  if (skillFilterFavouritesBtn) skillFilterFavouritesBtn.setAttribute('aria-selected', String(skillMgmtFilter === 'favourites'));
  if (skillFilterVersionHistoryBtn) skillFilterVersionHistoryBtn.setAttribute('aria-selected', String(skillMgmtFilter === 'version-history'));
  renderSkillsManagementList();
}
if (skillFilterAllBtn) skillFilterAllBtn.addEventListener('click', () => setSkillMgmtFilter('all'));
if (skillFilterFavouritesBtn) skillFilterFavouritesBtn.addEventListener('click', () => setSkillMgmtFilter('favourites'));
if (skillFilterVersionHistoryBtn) skillFilterVersionHistoryBtn.addEventListener('click', () => setSkillMgmtFilter('version-history'));

function preview(text, maxLen = 100) {
  const t = (text || '').trim().replace(/\s+/g, ' ');
  return t.length <= maxLen ? t : t.slice(0, maxLen) + '…';
}

const copyIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const checkIconSvg =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

/** @type {WeakMap<HTMLButtonElement, ReturnType<typeof setTimeout>>} */
const mgmtCopyFeedbackTimeouts = new WeakMap();

/**
 * Brief in-button feedback for Prompt / Skills management Copy actions.
 * @param {EventTarget | null} target - event.currentTarget from the click handler
 * @param {boolean} success
 */
function showMgmtListCopyFeedback(target, success) {
  const button = target instanceof HTMLButtonElement ? target : null;
  if (!button || !button.classList.contains('btn-copy')) return;
  const prev = mgmtCopyFeedbackTimeouts.get(button);
  if (prev != null) clearTimeout(prev);
  if (!button.dataset.copyDefaultHtml) {
    button.dataset.copyDefaultHtml = button.innerHTML;
    button.dataset.copyDefaultTitle = button.getAttribute('title') || '';
    button.dataset.copyDefaultAria = button.getAttribute('aria-label') || '';
  }
  button.classList.remove('btn-copy--done', 'btn-copy--error');
  if (success) {
    button.classList.add('btn-copy--done');
    button.innerHTML = `${checkIconSvg} Copied!`;
    button.setAttribute('aria-label', 'Copied to clipboard');
    button.setAttribute('title', 'Copied to clipboard');
  } else {
    button.classList.add('btn-copy--error');
    button.innerHTML = `${copyIconSvg} Failed`;
    button.setAttribute('aria-label', 'Copy failed');
    button.setAttribute('title', 'Copy failed');
  }
  const t = setTimeout(() => {
    button.innerHTML = button.dataset.copyDefaultHtml;
    const t0 = button.dataset.copyDefaultTitle;
    const a0 = button.dataset.copyDefaultAria;
    if (t0) button.setAttribute('title', t0);
    else button.removeAttribute('title');
    if (a0) button.setAttribute('aria-label', a0);
    else button.removeAttribute('aria-label');
    button.classList.remove('btn-copy--done', 'btn-copy--error');
    mgmtCopyFeedbackTimeouts.delete(button);
  }, 2000);
  mgmtCopyFeedbackTimeouts.set(button, t);
}
const editIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
const deleteIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
const renameIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2H2v10l9.29 9.29c.94.94 2.46.94 3.4 0l6.6-6.6c.94-.94.94-2.46 0-3.4L12 2Z"/><path d="M7 7h.01"/></svg>';
const listEditIconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>';
const starOutlineSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const starFilledSvg = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

async function copyPromptContent(p, e) {
  await copyComposedPromptContent(p, e);
}

function stopCardActionClick(e) {
  if (!e) return;
  e.preventDefault();
  e.stopPropagation();
}

async function confirmRemovePrompt(p) {
  const name = (p.title || 'Untitled').slice(0, 50) + (p.title && p.title.length > 50 ? '…' : '');
  const confirmed = await showConfirmModal({
    title: 'Delete prompt',
    message: `Delete "${name}"? This cannot be undone.`,
  });
  if (!confirmed) return;
  const ok = await removePrompt(p.id);
  if (ok) {
    promptMgmtPrompts = await getPrompts();
    renderPromptManagementList();
    showStatus('Prompt deleted.');
  }
}

function renderPromptManagementList() {
  if (!promptMgmtListEl) return;
  if (promptMgmtFilter === 'variable-usage') {
    promptMgmtListEl.innerHTML = '';
    if (promptMgmtEmptyEl) promptMgmtEmptyEl.hidden = true;
    return;
  }
  promptMgmtListEl.innerHTML = '';
  promptMgmtListEl.classList.toggle('view-list', promptMgmtViewMode === 'list');
  promptMgmtListEl.classList.toggle('view-card', promptMgmtViewMode === 'card');
  promptMgmtListEl.classList.toggle('view-card-grid', promptMgmtViewMode === 'card-grid');

  if (promptMgmtDangerSection) promptMgmtDangerSection.hidden = promptMgmtFilter === 'version-history';

  let filtered = promptMgmtPrompts;
  if (promptMgmtFilter === 'favourites') {
    const favSet = new Set(promptMgmtFavourites);
    filtered = filtered.filter((p) => favSet.has(p.id));
  }
  const query = promptMgmtSearchEl ? promptMgmtSearchEl.value : '';
  filtered = filterPromptsBySearch(filtered, query);

  if (filtered.length === 0) {
    promptMgmtEmptyEl.hidden = false;
    if (promptMgmtFilter === 'favourites') {
      promptMgmtEmptyEl.textContent = promptMgmtFavourites.length === 0 ? 'No favourites yet. Star prompts to add them here.' : 'No favourites match your search.';
    } else if (promptMgmtFilter === 'version-history') {
      promptMgmtEmptyEl.textContent = promptMgmtPrompts.length === 0 ? 'No prompts yet. Add one or import.' : 'No prompts match your search.';
    } else {
      promptMgmtEmptyEl.textContent = promptMgmtPrompts.length === 0 ? 'No prompts yet. Add one or import.' : 'No prompts match your search.';
    }
    return;
  }
  promptMgmtEmptyEl.hidden = true;

  filtered.forEach((p) => {
    const isFav = promptMgmtFavourites.includes(p.id);
    const item = document.createElement('div');
    item.className = 'prompt-mgmt-item';
    item.setAttribute('role', 'listitem');
    const title = p.title || 'Untitled';
    const desc = p.description ? preview(p.description, 80) : '';
    const contentPreview = preview(p.content, 120);
    const tags = (p.tags || []).filter(Boolean);
    const hasDesc = !!desc;
    const pillsHtml =
      promptMgmtViewMode !== 'list'
        ? `<div class="prompt-mgmt-card-tags">${(tags || []).map((t) => {
            const color = promptMgmtTagColors[t] || DEFAULT_TAG_COLOR;
            return `<span class="tag-pill" style="background:${escapeAttr(color)};color:#fff">${escapeHtml(t)}</span>`;
          }).join('')}</div>`
        : '';
    const descriptionRowHtml =
      promptMgmtViewMode !== 'list' && (hasDesc || tags.length)
        ? `<div class="prompt-mgmt-description-row">
            ${hasDesc ? `<p class="prompt-mgmt-item-desc">${escapeHtml(desc)}</p>` : '<p class="prompt-mgmt-item-desc"></p>'}
            ${pillsHtml}
          </div>`
        : '';
    const listTagsHtml =
      promptMgmtViewMode === 'list' && tags.length
        ? tags.map((t) => {
            const color = promptMgmtTagColors[t] || DEFAULT_TAG_COLOR;
            return `<span class="tag-pill" style="background:${escapeAttr(color)};color:#fff">${escapeHtml(t)}</span>`;
          }).join('')
        : '';
    const starIcon = isFav ? starFilledSvg : starOutlineSvg;
    const starTitle = isFav ? 'Remove from favourites' : 'Add to favourites';
    const actionsHtml =
      promptMgmtViewMode === 'list'
        ? `<div class="prompt-mgmt-item-actions">
            <button type="button" class="btn btn-pm-card btn-icon-only btn-favourite ${isFav ? 'is-favourite' : ''}" data-id="${escapeAttr(p.id)}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starIcon}</button>
            <button type="button" class="btn btn-pm-card btn-copy" data-id="${escapeAttr(p.id)}" title="Copy prompt to clipboard" aria-label="Copy">${copyIconSvg} Copy</button>
            <button type="button" class="btn btn-pm-card btn-icon-only btn-edit" data-id="${escapeAttr(p.id)}" title="Edit this prompt" aria-label="Edit">${editIconSvg}</button>
            <button type="button" class="btn btn-pm-card btn-icon-only btn-delete" data-id="${escapeAttr(p.id)}" title="Delete this prompt" aria-label="Delete">${deleteIconSvg}</button>
          </div>`
        : `
      <div class="prompt-mgmt-item-actions">
        <button type="button" class="btn btn-pm-card btn-icon-only btn-favourite ${isFav ? 'is-favourite' : ''}" data-id="${escapeAttr(p.id)}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starIcon}</button>
        <button type="button" class="btn btn-pm-card btn-copy" data-id="${escapeAttr(p.id)}" title="Copy prompt to clipboard" aria-label="Copy">${copyIconSvg} Copy</button>
        <button type="button" class="btn btn-pm-card btn-icon-only btn-edit" data-id="${escapeAttr(p.id)}" title="Edit this prompt" aria-label="Edit">${editIconSvg}</button>
        <button type="button" class="btn btn-pm-card btn-icon-only btn-delete" data-id="${escapeAttr(p.id)}" title="Delete this prompt" aria-label="Delete">${deleteIconSvg}</button>
      </div>`;
    item.innerHTML =
      promptMgmtViewMode === 'list'
        ? `
      <div class="prompt-mgmt-item-main">
        <div class="prompt-mgmt-item-head">
          <span class="prompt-mgmt-item-title">${escapeHtml(title)}</span>
          ${listTagsHtml ? `<span class="prompt-mgmt-item-tags">${listTagsHtml}</span>` : ''}
        </div>
        ${desc ? `<p class="prompt-mgmt-item-desc">${escapeHtml(desc)}</p>` : ''}
      </div>
      ${actionsHtml}
    `
        : `
      <div class="prompt-mgmt-item-main">
        <span class="prompt-mgmt-item-title">${escapeHtml(title)}</span>
        ${descriptionRowHtml}
        <p class="prompt-mgmt-item-preview">${escapeHtml(contentPreview)}</p>
      </div>
      ${actionsHtml}
    `;
    item.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('.prompt-mgmt-item-actions')) return;
      if (promptMgmtFilter === 'version-history') {
        openVersionHistoryModal(p);
      } else {
        openPromptDetails(p);
      }
    });
    const copyBtn = item.querySelector('.btn-copy');
    const editBtn = item.querySelector('.btn-edit');
    const deleteBtn = item.querySelector('.btn-delete');
    const favouriteBtn = item.querySelector('.btn-favourite');
    if (copyBtn) copyBtn.addEventListener('click', (e) => {
      stopCardActionClick(e);
      copyPromptContent(p, e);
    });
    if (editBtn) editBtn.addEventListener('click', (e) => {
      stopCardActionClick(e);
      openEditPromptModal(p);
    });
    if (deleteBtn) deleteBtn.addEventListener('click', (e) => {
      stopCardActionClick(e);
      confirmRemovePrompt(p);
    });
    if (favouriteBtn) favouriteBtn.addEventListener('click', async (e) => {
      stopCardActionClick(e);
      await toggleFavourite(p.id);
      promptMgmtFavourites = await getFavourites();
      renderPromptManagementList();
    });
    promptMgmtListEl.appendChild(item);
  });
}

async function loadPromptManagementList() {
  [promptMgmtPrompts, promptMgmtTagColors, promptMgmtFavourites] = await Promise.all([
    getPrompts(),
    getTagColors(),
    getFavourites(),
  ]);
  renderPromptManagementList();
}

function setSkillMgmtView(mode) {
  skillMgmtViewMode = mode;
  if (skillViewListBtn) skillViewListBtn.classList.toggle('active', mode === 'list');
  if (skillViewCardBtn) skillViewCardBtn.classList.toggle('active', mode === 'card');
  if (skillViewCardGridBtn) skillViewCardGridBtn.classList.toggle('active', mode === 'card-grid');
  renderSkillsManagementList();
}

function parseSkillMarkdown(text, fallbackName = 'Imported skill') {
  const normalized = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const frontMatterMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?/);
  const frontMatter = {};
  let body = normalized;
  if (frontMatterMatch) {
    body = normalized.slice(frontMatterMatch[0].length).trim();
    frontMatterMatch[1].split('\n').forEach((line) => {
      const match = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/);
      if (!match) return;
      frontMatter[match[1].trim().toLowerCase()] = match[2].trim();
    });
  }
  const lines = body.split('\n');
  const titleLine = lines.find((line) => /^#\s+/.test(line.trim()));
  const title = frontMatter.name || (titleLine ? titleLine.replace(/^#\s+/, '').trim() : fallbackName);
  let description = frontMatter.description || '';
  for (const line of lines) {
    if (description) break;
    const trimmed = line.trim();
    if (!trimmed || /^#{1,6}\s+/.test(trimmed)) continue;
    if (/^- /.test(trimmed)) continue;
    description = trimmed;
    break;
  }
  let content = body;
  const promptTextHeading = body.match(/^###\s+PromptText\s*$/im);
  if (promptTextHeading && typeof promptTextHeading.index === 'number') {
    content = body.slice(promptTextHeading.index + promptTextHeading[0].length).trim();
  }
  const metadata = Object.fromEntries(
    Object.entries(frontMatter).filter(([key]) => key !== 'name' && key !== 'description')
  );
  return {
    title: title || fallbackName,
    description,
    content,
    metadata,
  };
}

async function copyComposedPromptContent(prompt, e) {
  if (e) e.stopPropagation();
  const copyButton = e?.currentTarget ?? null;
  try {
    const allSkills = await getSkills();
    const attachedSkills = allSkills.filter((skill) => Array.isArray(prompt.skillIds) && prompt.skillIds.includes(skill.id));
    await navigator.clipboard.writeText(composePromptOutput(prompt, attachedSkills, 'copy'));
    trackEvent(ANALYTICS_EVENTS.PROMPT_COPIED, { source: 'options' });
    showMgmtListCopyFeedback(copyButton, true);
    showStatus('Prompt copied to clipboard');
  } catch {
    showMgmtListCopyFeedback(copyButton, false);
    showStatus('Copy failed', false);
  }
}

async function copySkillContent(skill, e) {
  if (e) e.stopPropagation();
  const copyButton = e?.currentTarget ?? null;
  try {
    await navigator.clipboard.writeText(composePromptOutput({ content: '' }, [skill], 'copy'));
    trackEvent(ANALYTICS_EVENTS.SKILL_COPIED, { source: 'options' });
    showMgmtListCopyFeedback(copyButton, true);
    showStatus('Skill copied to clipboard');
  } catch {
    showMgmtListCopyFeedback(copyButton, false);
    showStatus('Copy failed', false);
  }
}

async function useSkillContent(skill, e) {
  if (e) e.stopPropagation();
  try {
    await navigator.clipboard.writeText(composePromptOutput({ content: '' }, [skill], 'use'));
    showStatus('Skill copied for use');
  } catch {
    showStatus('Copy failed', false);
  }
}

function updateEditSkillTriggerSummary(containerEl, selectedLabel, emptyLabel, selectedNoun) {
  if (!containerEl) return;
  const trigger = containerEl.querySelector('.tag-multiselect-trigger');
  const dropdown = containerEl.querySelector('.tag-multiselect-dropdown');
  if (!trigger || !dropdown) return;
  const labelEl = trigger.querySelector('.tag-multiselect-trigger-label');
  const countEl = trigger.querySelector('.tag-multiselect-trigger-count');
  const selectedCount = dropdown.querySelectorAll('.tag-pill-selectable.selected').length;
  if (labelEl) labelEl.textContent = selectedCount ? selectedLabel : emptyLabel;
  if (countEl) countEl.textContent = selectedCount ? `${selectedCount} selected` : `No ${selectedNoun} selected`;
}

async function populateSelectablePills(containerEl, items, selectedValues, getKey, getLabel, getColor) {
  if (!containerEl) return;
  const selectedSet = new Set((selectedValues || []).filter(Boolean));
  containerEl.innerHTML = '';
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

  items.forEach((item) => {
    const key = getKey(item);
    const selected = selectedSet.has(key);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `tag-pill tag-pill-selectable ${selected ? 'selected' : ''}`;
    pill.dataset.value = key;
    pill.style.background = getColor(item);
    pill.style.color = '#fff';
    pill.textContent = getLabel(item);
    pill.setAttribute('aria-pressed', String(selected));
    pill.addEventListener('click', () => {
      const on = pill.classList.toggle('selected');
      pill.setAttribute('aria-pressed', String(on));
    });
    dropdown.appendChild(pill);
  });

  trigger.addEventListener('click', () => {
    const isOpen = containerEl.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(isOpen));
  });

  containerEl.appendChild(trigger);
  containerEl.appendChild(dropdown);
}

function getSelectedSelectablePills(containerEl) {
  if (!containerEl) return [];
  return Array.from(containerEl.querySelectorAll('.tag-pill-selectable.selected')).map((el) => el.dataset.value).filter(Boolean);
}

async function populateEditSkillTags(selectedTagNames) {
  if (!editSkillTagsContainerEl) return;
  const [allTags, tagColors] = await Promise.all([getAllTags(), getTagColors()]);
  const tagsToShow = [...new Set([...(selectedTagNames || []), ...allTags].filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  );
  await populateSelectablePills(
    editSkillTagsContainerEl,
    tagsToShow,
    selectedTagNames,
    (tag) => tag,
    (tag) => tag,
    (tag) => tagColors[tag] || DEFAULT_TAG_COLOR
  );
  updateEditSkillTriggerSummary(editSkillTagsContainerEl, 'Tags selected', 'Select tags', 'tags');
  editSkillTagsContainerEl.querySelectorAll('.tag-pill-selectable').forEach((pill) => {
    pill.addEventListener('click', () => updateEditSkillTriggerSummary(editSkillTagsContainerEl, 'Tags selected', 'Select tags', 'tags'));
  });
}

function getSelectedSkillTags() {
  return getSelectedSelectablePills(editSkillTagsContainerEl);
}

async function openSkillForm(skill, { readOnly = false } = {}) {
  const behavior = await new Promise((resolve) =>
    chrome.storage.local.get(STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, (r) => resolve(r?.[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]))
  );
  const b = normalizedStoredFormBehavior(behavior);
  if (b === 'modal') {
    openSkillModal(skill, { readOnly });
    return;
  }
  if (b === 'extended') {
    chrome.windows.getCurrent((currentWindow) => {
      chrome.runtime.sendMessage({
        type: 'OPEN_PROMPT_PANEL',
        state: {
          editId: skill?.id || null,
          itemType: 'skill',
          chooseType: false,
          readOnly,
          surfacePreference: 'extended',
          analyticsSource: 'options',
        },
        windowId: currentWindow?.id,
      });
    });
    return;
  }
  chrome.windows.getCurrent((currentWindow) => {
    chrome.runtime.sendMessage({
      type: 'OPEN_PROMPT_PANEL',
      state: {
        editId: skill?.id || null,
        itemType: 'skill',
        chooseType: false,
        readOnly,
        surfacePreference: 'sidepanel',
        analyticsSource: 'options',
      },
      windowId: currentWindow?.id,
    });
  });
}

async function openSkillModal(skill = null, { readOnly = false } = {}) {
  if (!modalEditSkill) return;
  if (skill) {
    skillModalAddAnalyticsSource = '';
  }
  currentSkillFileMetadata = skill?.metadata && typeof skill.metadata === 'object' ? { ...skill.metadata } : null;
  editSkillIdEl.value = skill?.id || '';
  if (editSkillTitleEl) { editSkillTitleEl.value = skill?.title || ''; editSkillTitleEl.readOnly = readOnly; }
  if (editSkillDescriptionEl) { editSkillDescriptionEl.value = skill?.description || ''; editSkillDescriptionEl.readOnly = readOnly; }
  if (editSkillContentEl) { editSkillContentEl.value = skill?.content || ''; editSkillContentEl.readOnly = readOnly; }
  if (editSkillFileEl) { editSkillFileEl.value = ''; editSkillFileEl.closest('.form-field').hidden = readOnly; }
  editSkillDeleteBtn.hidden = !skill || readOnly;
  if (editSkillSaveBtn) editSkillSaveBtn.hidden = readOnly;
  if (editSkillCancelBtn) editSkillCancelBtn.textContent = readOnly ? 'Close' : 'Cancel';
  const tagNewRow = editSkillTagNewEl?.closest('.tag-selection-new');
  if (tagNewRow) tagNewRow.hidden = readOnly;
  await populateEditSkillTags(Array.isArray(skill?.tags) ? skill.tags : []);
  const skillTitleEl = document.getElementById('modal-edit-skill-title');
  if (skillTitleEl) skillTitleEl.textContent = readOnly ? 'View skill' : (skill ? 'Edit skill' : 'Add skill');
  if (readOnly) {
    const container = document.getElementById('edit-skill-tags-container');
    container?.querySelector('.tag-multiselect-trigger')?.setAttribute('disabled', '');
  }
  modalEditSkill.showModal();
}

function closeSkillModal() {
  if (!modalEditSkill) return;
  skillModalAddAnalyticsSource = '';
  if (editSkillTitleEl) editSkillTitleEl.readOnly = false;
  if (editSkillDescriptionEl) editSkillDescriptionEl.readOnly = false;
  if (editSkillContentEl) editSkillContentEl.readOnly = false;
  if (editSkillFileEl) editSkillFileEl.closest('.form-field').hidden = false;
  if (editSkillDeleteBtn) editSkillDeleteBtn.hidden = false;
  if (editSkillSaveBtn) editSkillSaveBtn.hidden = false;
  if (editSkillCancelBtn) editSkillCancelBtn.textContent = 'Cancel';
  const tagNewRow = editSkillTagNewEl?.closest('.tag-selection-new');
  if (tagNewRow) tagNewRow.hidden = false;
  const container = document.getElementById('edit-skill-tags-container');
  container?.querySelector('.tag-multiselect-trigger')?.removeAttribute('disabled');
  modalEditSkill.close();
}

function filterSkillsBySearch(skills, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return skills;
  return skills.filter((skill) => {
    const title = (skill.title || '').toLowerCase();
    const desc = (skill.description || '').toLowerCase();
    const content = (skill.content || '').toLowerCase();
    const tags = Array.isArray(skill.tags) ? skill.tags.join(' ').toLowerCase() : '';
    return title.includes(q) || desc.includes(q) || content.includes(q) || tags.includes(q);
  });
}

function renderSkillsManagementList() {
  if (!skillMgmtListEl) return;
  if (skillMgmtDangerSection) skillMgmtDangerSection.hidden = skillMgmtFilter === 'version-history';
  const query = skillMgmtSearchEl?.value || '';
  let filtered = skillMgmtSkills;
  if (skillMgmtFilter === 'favourites') {
    const favSet = new Set(skillMgmtFavourites);
    filtered = filtered.filter((skill) => favSet.has(skill.id));
  }
  filtered = filterSkillsBySearch(filtered, query);
  skillMgmtListEl.innerHTML = '';
  skillMgmtListEl.classList.toggle('view-list', skillMgmtViewMode === 'list');
  skillMgmtListEl.classList.toggle('view-card', skillMgmtViewMode === 'card');
  skillMgmtListEl.classList.toggle('view-card-grid', skillMgmtViewMode === 'card-grid');

  if (filtered.length === 0) {
    if (skillMgmtEmptyEl) {
      skillMgmtEmptyEl.hidden = false;
      if (skillMgmtFilter === 'favourites') {
        skillMgmtEmptyEl.textContent = skillMgmtFavourites.length === 0 ? 'No favourite skills yet. Star skills to add them here.' : 'No favourite skills match your search.';
      } else if (skillMgmtFilter === 'version-history') {
        skillMgmtEmptyEl.textContent = skillMgmtSkills.length === 0 ? 'No skills yet. Add one or import a markdown file.' : 'No skills match your search.';
      } else {
        skillMgmtEmptyEl.textContent = skillMgmtSkills.length === 0 ? 'No skills yet. Add one or import a markdown file.' : 'No skills match your search.';
      }
    }
    return;
  }
  if (skillMgmtEmptyEl) skillMgmtEmptyEl.hidden = true;

  filtered.forEach((skill) => {
    const isFav = skillMgmtFavourites.includes(skill.id);
    const item = document.createElement('div');
    item.className = 'prompt-mgmt-item';
    item.setAttribute('role', 'listitem');
    const tags = Array.isArray(skill.tags) ? skill.tags.filter(Boolean) : [];
    const desc = skill.description ? preview(skill.description, 80) : '';
    const contentPreview = preview(skill.content, 120);
    const pillsHtml = tags.map((tag) => {
      const color = promptMgmtTagColors[tag] || DEFAULT_TAG_COLOR;
      return `<span class="tag-pill" style="background:${escapeAttr(color)};color:#fff">${escapeHtml(tag)}</span>`;
    }).join('');
    const starIcon = isFav ? starFilledSvg : starOutlineSvg;
    const starTitle = isFav ? 'Remove from favourites' : 'Add to favourites';
    item.innerHTML = skillMgmtViewMode === 'list'
      ? `
        <div class="prompt-mgmt-item-main">
          <div class="prompt-mgmt-item-head">
            <span class="prompt-mgmt-item-title">${escapeHtml(skill.title || 'Untitled')}</span>
            ${pillsHtml ? `<span class="prompt-mgmt-item-tags">${pillsHtml}</span>` : ''}
          </div>
          ${desc ? `<p class="prompt-mgmt-item-desc">${escapeHtml(desc)}</p>` : ''}
        </div>
        <div class="prompt-mgmt-item-actions">
          <button type="button" class="btn btn-pm-card btn-icon-only btn-favourite ${isFav ? 'is-favourite' : ''}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starIcon}</button>
          <button type="button" class="btn btn-pm-card btn-copy" title="Copy skill to clipboard" aria-label="Copy skill to clipboard">${copyIconSvg} Copy</button>
          <button type="button" class="btn btn-pm-card btn-icon-only btn-edit" title="Edit this skill" aria-label="Edit">${editIconSvg}</button>
          <button type="button" class="btn btn-pm-card btn-icon-only btn-delete" title="Delete this skill" aria-label="Delete">${deleteIconSvg}</button>
        </div>`
      : `
        <div class="prompt-mgmt-item-main">
          <span class="prompt-mgmt-item-title">${escapeHtml(skill.title || 'Untitled')}</span>
          ${(desc || pillsHtml) ? `<div class="prompt-mgmt-description-row">${desc ? `<p class="prompt-mgmt-item-desc">${escapeHtml(desc)}</p>` : '<p class="prompt-mgmt-item-desc"></p>'}<div class="prompt-mgmt-card-tags">${pillsHtml}</div></div>` : ''}
          <p class="prompt-mgmt-item-preview">${escapeHtml(contentPreview)}</p>
        </div>
        <div class="prompt-mgmt-item-actions">
          <button type="button" class="btn btn-pm-card btn-icon-only btn-favourite ${isFav ? 'is-favourite' : ''}" title="${escapeAttr(starTitle)}" aria-label="${escapeAttr(starTitle)}">${starIcon}</button>
          <button type="button" class="btn btn-pm-card btn-copy" title="Copy skill to clipboard" aria-label="Copy skill to clipboard">${copyIconSvg} Copy</button>
          <button type="button" class="btn btn-pm-card btn-icon-only btn-edit" title="Edit this skill" aria-label="Edit">${editIconSvg}</button>
          <button type="button" class="btn btn-pm-card btn-icon-only btn-delete" title="Delete this skill" aria-label="Delete">${deleteIconSvg}</button>
        </div>`;
    item.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('.prompt-mgmt-item-actions')) return;
      if (skillMgmtFilter === 'version-history') openVersionHistoryModal(skill, 'skill');
      else openSkillForm(skill, { readOnly: true });
    });
    item.querySelector('.btn-copy')?.addEventListener('click', (e) => {
      stopCardActionClick(e);
      copySkillContent(skill, e);
    });
    item.querySelector('.btn-favourite')?.addEventListener('click', async (e) => {
      stopCardActionClick(e);
      await toggleSkillFavourite(skill.id);
      skillMgmtFavourites = await getSkillFavourites();
      renderSkillsManagementList();
    });
    item.querySelector('.btn-edit')?.addEventListener('click', (e) => {
      stopCardActionClick(e);
      openSkillForm(skill);
    });
    item.querySelector('.btn-delete')?.addEventListener('click', async (e) => {
      stopCardActionClick(e);
      const confirmed = await showConfirmModal({
        title: 'Delete skill',
        message: `Delete "${skill.title || 'Untitled'}"? This cannot be undone.`,
      });
      if (!confirmed) return;
      const ok = await removeSkill(skill.id);
      if (!ok) return;
      await loadSkillsManagementList();
      showStatus('Skill deleted.');
    });
    skillMgmtListEl.appendChild(item);
  });
}

async function loadSkillsManagementList() {
  [skillMgmtSkills, promptMgmtTagColors, skillMgmtFavourites] = await Promise.all([getSkills(), getTagColors(), getSkillFavourites()]);
  if (skillFilterAllBtn) skillFilterAllBtn.classList.toggle('active', skillMgmtFilter === 'all');
  if (skillFilterFavouritesBtn) skillFilterFavouritesBtn.classList.toggle('active', skillMgmtFilter === 'favourites');
  if (skillFilterVersionHistoryBtn) skillFilterVersionHistoryBtn.classList.toggle('active', skillMgmtFilter === 'version-history');
  if (skillFilterAllBtn) skillFilterAllBtn.setAttribute('aria-selected', String(skillMgmtFilter === 'all'));
  if (skillFilterFavouritesBtn) skillFilterFavouritesBtn.setAttribute('aria-selected', String(skillMgmtFilter === 'favourites'));
  if (skillFilterVersionHistoryBtn) skillFilterVersionHistoryBtn.setAttribute('aria-selected', String(skillMgmtFilter === 'version-history'));
  renderSkillsManagementList();
}

async function consumePendingSkillModalState() {
  try {
    const session = await new Promise((resolve) => chrome.storage.session.get([SKILL_MODAL_STATE_KEY], resolve));
    const state = session[SKILL_MODAL_STATE_KEY];
    if (!state || typeof state !== 'object') return;
    await new Promise((resolve) => chrome.storage.session.remove(SKILL_MODAL_STATE_KEY, resolve));
    await loadSkillsManagementList();
    switchTab('panel-skills');
    setSkillModalAddSourceFromHandoff(state.analyticsSource);
    const parsed = parseSkillMarkdown(state.prefill || '', state.title || 'New skill');
    await openSkillModal(null);
    if (editSkillTitleEl) editSkillTitleEl.value = state.title || parsed.title || '';
    if (editSkillDescriptionEl) editSkillDescriptionEl.value = state.description || parsed.description || '';
    if (editSkillContentEl) editSkillContentEl.value = state.prefill || parsed.content || '';
  } catch (_) {
    // ignore session handoff failures
  }
}

function openAddItemChoiceDialog({ prefill = '' } = {}) {
  const dlg = document.getElementById('modal-add-item-choice');
  const promptBtn = document.getElementById('modal-add-item-prompt-btn');
  const skillBtn = document.getElementById('modal-add-item-skill-btn');
  const cancelBtn = document.getElementById('modal-add-item-cancel-btn');
  if (!dlg || !promptBtn || !skillBtn || !cancelBtn) return;

  const cleanup = () => {
    promptBtn.onclick = null;
    skillBtn.onclick = null;
    cancelBtn.onclick = null;
  };

  promptBtn.onclick = async () => {
    cleanup();
    dlg.close();
    await loadPromptManagementList();
    switchTab('panel-prompt');
    await showPromptDialog(null);
    if (editPromptContentEl && prefill) editPromptContentEl.value = prefill;
  };
  skillBtn.onclick = async () => {
    cleanup();
    dlg.close();
    await loadSkillsManagementList();
    switchTab('panel-skills');
    skillModalAddAnalyticsSource = '';
    await openSkillModal(null);
    if (editSkillContentEl && prefill) editSkillContentEl.value = prefill;
  };
  cancelBtn.onclick = () => {
    cleanup();
    dlg.close();
  };
  dlg.showModal();
}

async function consumePendingInlineFormIntent() {
  try {
    const key = STORAGE_KEYS.OPTIONS_INLINE_FORM_INTENT;
    const formSnapKey = STORAGE_KEYS.PROMPT_FORM_STATE;
    const session = await new Promise((resolve) => chrome.storage.session.get([key], resolve));
    const intent = session[key];
    if (!intent || typeof intent !== 'object') return;
    await new Promise((resolve) => chrome.storage.session.remove(key, resolve));

    const readPrefillFromSession = async () => {
      if (typeof intent.prefill === 'string' && intent.prefill.length > 0) return intent.prefill;
      const snap = await new Promise((resolve) => chrome.storage.session.get([formSnapKey], resolve));
      const st = snap[formSnapKey];
      return (st && typeof st.prefill === 'string' && st.prefill) ? st.prefill : '';
    };

    let prefill = await readPrefillFromSession();
    if ((!prefill || !prefill.length) && intent.fromClipboard) {
      for (let i = 0; i < 6 && (!prefill || !prefill.length); i++) {
        await new Promise((r) => setTimeout(r, 90));
        prefill = await readPrefillFromSession();
      }
    }

    if (intent.chooseType) {
      switchTab('panel-prompt');
      openAddItemChoiceDialog({ prefill });
      return;
    }

    if (intent.itemType === 'skill') {
      await loadSkillsManagementList();
      switchTab('panel-skills');
      if (intent.editId) {
        const skills = await getSkills();
        const skill = skills.find((s) => s.id === intent.editId);
        if (skill) await openSkillModal(skill, { readOnly: !!intent.readOnly });
        else showStatus('Skill not found.', false);
      } else {
        setSkillModalAddSourceFromHandoff(intent.analyticsSource);
        await openSkillModal(null);
        if (editSkillContentEl && prefill) editSkillContentEl.value = prefill;
      }
      return;
    }

    await loadPromptManagementList();
    switchTab('panel-prompt');
    if (intent.editId) {
      const prompts = await getPrompts();
      const p = prompts.find((x) => x.id === intent.editId);
      if (p) await showPromptDialog(p, { readOnly: !!intent.readOnly });
      else showStatus('Prompt not found.', false);
    } else {
      await showPromptDialog(null);
      if (editPromptContentEl && prefill) editPromptContentEl.value = prefill;
    }
  } catch (_) {
    // ignore session handoff failures
  }
}

// --- Variable Usage (Prompt Management sub-tab) ---
let variableUsageLoadPending = false;
async function loadVariableUsageSettings() {
  if (!variableUsageModeEl || variableUsageLoadPending) return;
  variableUsageLoadPending = true;
  try {
    const mode = await getVariableUsageMode();
    // Back-compat: if unknown, fallback to modal.
    variableUsageModeEl.value = VARIABLE_USAGE_MODES.includes(mode) ? mode : DEFAULT_VARIABLE_USAGE_MODE;

    if (variablePlaceholderModeEl) {
      const placeholderMode = await getVariablePlaceholderMode();
      variablePlaceholderModeEl.value = VARIABLE_PLACEHOLDER_MODES.includes(placeholderMode) ? placeholderMode : DEFAULT_VARIABLE_PLACEHOLDER_MODE;
      if (variablePlaceholderCustomWrapEl) {
        variablePlaceholderCustomWrapEl.hidden = placeholderMode !== 'custom';
      }
    }

    if (variablePlaceholderCustomEl) {
      const customText = await getVariablePlaceholderCustomText();
      variablePlaceholderCustomEl.value = typeof customText === 'string' ? customText : '';
    }
  } finally {
    variableUsageLoadPending = false;
  }
}

if (variablePlaceholderModeEl) {
  variablePlaceholderModeEl.addEventListener('change', () => {
    const next = variablePlaceholderModeEl.value;
    if (variablePlaceholderCustomWrapEl) variablePlaceholderCustomWrapEl.hidden = next !== 'custom';
  });
}

// --- Providers tab ---
const DEFAULT_PROVIDER_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>';

function providerIconHtml(p) {
  if (p.iconUrl && p.iconUrl.trim()) {
    return `<img src="${escapeAttr(p.iconUrl)}" alt="" class="provider-icon-img" width="24" height="24" /><span class="provider-icon-fallback" aria-hidden="true">${DEFAULT_PROVIDER_ICON_SVG}</span>`;
  }
  return `<span class="provider-icon-fallback" aria-hidden="true">${DEFAULT_PROVIDER_ICON_SVG}</span>`;
}

function getActiveProvidersCopy() {
  if (activeProviderType === 'skill') {
    return {
      sectionTitle: 'Skill providers',
      sectionHint: 'Skill providers define trusted sources for skill files. A skill is considered available when the URL matches the provider and contains the configured marker, such as SKILL.md.',
      addButton: 'Add skill provider',
      modalAddTitle: 'Add skill provider',
      modalEditTitle: 'Edit skill provider',
      patternsLabel: 'Trusted URL patterns',
      patternsHint: 'One pattern per line (e.g. <code>*://github.com/*</code>). Matching pages are treated as trusted skill sources.',
      selectorLabel: 'Skill URL marker',
      selectorHint: 'Text that must appear in the URL for a skill to be detected, for example <code>SKILL.md</code>.',
      selectorPlaceholder: 'SKILL.md',
      emptyText: 'No skill providers. Add one above or restore defaults from System Backup.',
      saveSuccess: 'Skill provider saved.',
      requiredMessage: 'Title and skill URL marker are required.',
    };
  }
  return {
    sectionTitle: 'Prompt providers',
    sectionHint:
      'Providers define URL patterns and the chat input for "Use here". Under <strong>Display</strong>, use <strong>Assign prompt providers</strong> to choose which providers this browser may run on (and where the floating menu can appear when enabled).',
    addButton: 'Add prompt provider',
    modalAddTitle: 'Add prompt provider',
    modalEditTitle: 'Edit prompt provider',
    patternsLabel: 'URL patterns',
    patternsHint: 'One pattern per line (e.g. <code>*://example.com/chat/*</code>). The floating menu and "Use here" use these to match the site.',
    selectorLabel: 'Chat input selector',
    selectorHint: 'CSS selector for the chat input (e.g. <code>#prompt-textarea</code> or <code>textarea[data-testid="chat-input"]</code>).',
    selectorPlaceholder: 'textarea, #prompt-textarea',
    emptyText: 'No prompt providers. Add one above or restore defaults from System Backup.',
    saveSuccess: 'Prompt provider saved.',
    requiredMessage: 'Title and chat input selector are required.',
  };
}

async function getActiveProviders() {
  return activeProviderType === 'skill' ? getSkillProviders() : getProviders();
}

async function setActiveProviders(providers) {
  if (activeProviderType === 'skill') {
    await setSkillProviders(providers);
    return;
  }
  await setProviders(providers);
}

function updateProvidersUiCopy() {
  const copy = getActiveProvidersCopy();
  if (providersSectionTitleEl) providersSectionTitleEl.lastChild.textContent = ` ${copy.sectionTitle}`;
  if (providersSectionHintEl) providersSectionHintEl.innerHTML = copy.sectionHint;
  if (btnAddProviderText) btnAddProviderText.textContent = copy.addButton;
  if (providersListEmptyEl) providersListEmptyEl.textContent = copy.emptyText;
  if (providerPatternsLabelEl) providerPatternsLabelEl.textContent = copy.patternsLabel;
  if (providerPatternsHintEl) providerPatternsHintEl.innerHTML = copy.patternsHint;
  if (providerSelectorLabelEl) providerSelectorLabelEl.textContent = copy.selectorLabel;
  if (providerSelectorHintEl) providerSelectorHintEl.innerHTML = copy.selectorHint;
  if (providerSelectorEl) providerSelectorEl.placeholder = copy.selectorPlaceholder;
  if (providerSelectorEl) providerSelectorEl.setAttribute('aria-label', copy.selectorLabel);
  if (providersTabPrompts) {
    const promptsActive = activeProviderType === 'prompt';
    providersTabPrompts.classList.toggle('is-active', promptsActive);
    providersTabPrompts.setAttribute('aria-selected', String(promptsActive));
  }
  if (providersTabSkills) {
    const skillsActive = activeProviderType === 'skill';
    providersTabSkills.classList.toggle('is-active', skillsActive);
    providersTabSkills.setAttribute('aria-selected', String(skillsActive));
  }
}

async function switchProviderType(type) {
  activeProviderType = type === 'skill' ? 'skill' : 'prompt';
  updateProvidersUiCopy();
  await loadProvidersList();
}

/**
 * Provider list/chips use `&lt;img src="…"&gt;` from `providerIconHtml` only — no `fetch()`.
 * Fetch from `chrome-extension://` triggers CORS on most favicon/CDN URLs and spams the console even when
 * a plain image load would succeed (extension CSP allows `img-src https:` / `http:`).
 */

/** Revoke any blob URLs created for provider icons in the container (call before re-rendering to avoid leaks). */
function revokeProviderIconObjectUrls(container) {
  if (!container) return;
  container.querySelectorAll('.provider-icon-img').forEach((img) => {
    if (img._objectUrl) {
      URL.revokeObjectURL(img._objectUrl);
      img._objectUrl = null;
    }
  });
}

/** Attach error handlers to provider icon imgs so failed loads show fallback (CSP-safe, no inline onerror). */
function attachProviderIconErrorHandlers(container) {
  if (!container) return;
  container.querySelectorAll('.provider-icon-img').forEach((img) => {
    img.addEventListener('error', () => {
      if (img._objectUrl) {
        URL.revokeObjectURL(img._objectUrl);
        img._objectUrl = null;
      }
      img.remove();
    });
  });
}

async function loadProvidersList() {
  if (!providersListEl) return;
  const providers = await getActiveProviders();
  revokeProviderIconObjectUrls(providersListEl);
  const sorted = [...providers].sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
  providersListEmptyEl.hidden = sorted.length > 0;
  providersListEl.innerHTML = '';
  sorted.forEach((p) => {
    const li = document.createElement('li');
    li.className = 'providers-list-item';
    li.innerHTML = `
      <span class="providers-list-item-icon">${providerIconHtml(p)}</span>
      <span class="providers-list-item-name">${escapeHtml(p.name)}</span>
      <span class="providers-list-item-patterns hint">${(p.patterns || []).length} pattern(s)</span>
    `;
    li.addEventListener('click', () => openProviderModal(p));
    providersListEl.appendChild(li);
  });
  attachProviderIconErrorHandlers(providersListEl);
}

function openProviderModal(provider) {
  if (!modalProvider || !formProvider) return;
  const copy = getActiveProvidersCopy();
  providerModalIconDataUrl = null;
  providerModalIconDarkDataUrl = null;
  if (providerIconFileEl) providerIconFileEl.value = '';
  if (providerIconDarkFileEl) providerIconDarkFileEl.value = '';
  if (providerIconPreviewWrapEl) providerIconPreviewWrapEl.hidden = true;
  if (providerIconDarkPreviewWrapEl) providerIconDarkPreviewWrapEl.hidden = true;
  if (providerIconPreviewEl) {
    providerIconPreviewEl.removeAttribute('src');
    providerIconPreviewEl.onload = null;
    providerIconPreviewEl.onerror = null;
    if (providerIconPreviewEl._objectUrl) {
      URL.revokeObjectURL(providerIconPreviewEl._objectUrl);
      providerIconPreviewEl._objectUrl = null;
    }
  }
  if (providerIconDarkPreviewEl) {
    providerIconDarkPreviewEl.removeAttribute('src');
    providerIconDarkPreviewEl.onload = null;
    providerIconDarkPreviewEl.onerror = null;
    if (providerIconDarkPreviewEl._objectUrl) {
      URL.revokeObjectURL(providerIconDarkPreviewEl._objectUrl);
      providerIconDarkPreviewEl._objectUrl = null;
    }
  }
  if (provider) {
    modalProviderTitleEl.textContent = copy.modalEditTitle;
    providerIdEl.value = provider.id;
    providerNameEl.value = provider.name || '';
    providerPatternsEl.value = (provider.patterns || []).join('\n');
    providerSelectorEl.value = activeProviderType === 'skill' ? (provider.skill_url_contains || 'SKILL.md') : (provider.element_selector || '');
    if (provider.iconUrl && provider.iconUrl.trim()) {
      if (provider.iconUrl.startsWith('data:')) {
        providerModalIconDataUrl = provider.iconUrl;
        if (providerIconUrlEl) providerIconUrlEl.value = '';
      } else {
        if (providerIconUrlEl) providerIconUrlEl.value = provider.iconUrl;
      }
      if (providerIconPreviewEl && providerIconPreviewWrapEl) {
        providerIconPreviewWrapEl.hidden = true;
        const showPreviewOnLoad = () => { providerIconPreviewWrapEl.hidden = false; };
        const clearPreviewOnError = () => {
          if (provider.iconUrl.startsWith('data:')) providerModalIconDataUrl = null;
          providerIconPreviewWrapEl.hidden = true;
          providerIconPreviewEl.removeAttribute('src');
          providerIconPreviewEl.onload = null;
          providerIconPreviewEl.onerror = null;
          if (providerIconPreviewEl._objectUrl) {
            URL.revokeObjectURL(providerIconPreviewEl._objectUrl);
            providerIconPreviewEl._objectUrl = null;
          }
        };
        providerIconPreviewEl.onload = showPreviewOnLoad;
        providerIconPreviewEl.onerror = clearPreviewOnError;
        providerIconPreviewEl.src = provider.iconUrl;
      }
    } else {
      if (providerIconUrlEl) providerIconUrlEl.value = '';
    }
    if (provider.iconUrlDark && provider.iconUrlDark.trim()) {
      if (provider.iconUrlDark.startsWith('data:')) {
        providerModalIconDarkDataUrl = provider.iconUrlDark;
        if (providerIconDarkUrlEl) providerIconDarkUrlEl.value = '';
      } else {
        if (providerIconDarkUrlEl) providerIconDarkUrlEl.value = provider.iconUrlDark;
      }
      if (providerIconDarkPreviewEl && providerIconDarkPreviewWrapEl) {
        providerIconDarkPreviewWrapEl.hidden = true;
        const showDarkPreviewOnLoad = () => { providerIconDarkPreviewWrapEl.hidden = false; };
        const clearDarkPreviewOnError = () => {
          if (provider.iconUrlDark.startsWith('data:')) providerModalIconDarkDataUrl = null;
          providerIconDarkPreviewWrapEl.hidden = true;
          providerIconDarkPreviewEl.removeAttribute('src');
          providerIconDarkPreviewEl.onload = null;
          providerIconDarkPreviewEl.onerror = null;
          if (providerIconDarkPreviewEl._objectUrl) {
            URL.revokeObjectURL(providerIconDarkPreviewEl._objectUrl);
            providerIconDarkPreviewEl._objectUrl = null;
          }
        };
        providerIconDarkPreviewEl.onload = showDarkPreviewOnLoad;
        providerIconDarkPreviewEl.onerror = clearDarkPreviewOnError;
        providerIconDarkPreviewEl.src = provider.iconUrlDark;
      }
    } else {
      if (providerIconDarkUrlEl) providerIconDarkUrlEl.value = '';
    }
    if (activeProviderType === 'prompt' && providerIframeEnabledEl && providerIframePatternsEl) {
      providerIframeEnabledEl.checked = provider.iframe_embed_support === true;
      providerIframePatternsEl.value = (provider.iframe_url_patterns || []).join('\n');
      providerIframePatternsEl.disabled = !providerIframeEnabledEl.checked;
    }
  } else {
    modalProviderTitleEl.textContent = copy.modalAddTitle;
    providerIdEl.value = '';
    providerNameEl.value = '';
    providerPatternsEl.value = '';
    providerSelectorEl.value = activeProviderType === 'skill' ? 'SKILL.md' : '';
    if (providerIconUrlEl) providerIconUrlEl.value = '';
    if (providerIconDarkUrlEl) providerIconDarkUrlEl.value = '';
    if (providerIframeEnabledEl && providerIframePatternsEl) {
      providerIframeEnabledEl.checked = false;
      providerIframePatternsEl.value = '';
      providerIframePatternsEl.disabled = true;
    }
  }
  if (activeProviderType === 'skill' && providerIframeEnabledEl && providerIframePatternsEl) {
    providerIframeEnabledEl.checked = false;
    providerIframePatternsEl.value = '';
    providerIframePatternsEl.disabled = true;
  }
  if (providerPromptIframeFieldsEl) {
    providerPromptIframeFieldsEl.hidden = activeProviderType !== 'prompt';
  }
  if (activeProviderType === 'skill') {
    if (providerModalAdvancedToggleWrapEl) providerModalAdvancedToggleWrapEl.classList.add('hidden');
    setProviderModalAdvancedOpen(true);
  } else if (provider) {
    if (providerModalAdvancedToggleWrapEl) providerModalAdvancedToggleWrapEl.classList.remove('hidden');
    setProviderModalAdvancedOpen(false);
  } else {
    if (providerModalAdvancedToggleWrapEl) providerModalAdvancedToggleWrapEl.classList.add('hidden');
    setProviderModalAdvancedOpen(true);
  }
  modalProvider.showModal();
}

function setProviderModalAdvancedOpen(open) {
  if (!providerModalAdvancedSection || !providerModalAdvancedBtn || !providerModalAdvancedBtnText) return;
  providerModalAdvancedSection.classList.toggle('hidden', !open);
  providerModalAdvancedBtn.setAttribute('aria-expanded', String(open));
  providerModalAdvancedBtnText.textContent = open ? 'Hide advanced' : 'Advanced';
}

async function saveProviderFromModal() {
  if (!formProvider || !providerNameEl || !providerPatternsEl || !providerSelectorEl) return;
  const copy = getActiveProvidersCopy();
  const name = providerNameEl.value.trim();
  const patternsText = providerPatternsEl.value.trim();
  const patterns = patternsText ? patternsText.split(/\n/).map((s) => s.trim()).filter(Boolean) : [];
  const selectorValue = providerSelectorEl.value.trim();
  const iconUrl = providerModalIconDataUrl || (providerIconUrlEl && providerIconUrlEl.value ? providerIconUrlEl.value.trim() : '');
  const iconUrlDark = providerModalIconDarkDataUrl || (providerIconDarkUrlEl && providerIconDarkUrlEl.value ? providerIconDarkUrlEl.value.trim() : '');
  if (!name || !selectorValue) {
    showStatus(copy.requiredMessage, false);
    return;
  }
  let iframe_embed_support = false;
  let iframe_url_patterns = [];
  if (activeProviderType === 'prompt' && providerIframeEnabledEl && providerIframePatternsEl) {
    iframe_embed_support = !!providerIframeEnabledEl.checked;
    if (iframe_embed_support) {
      const iframeRaw = providerIframePatternsEl.value || '';
      iframe_url_patterns = iframeRaw.split(/\n/).map((s) => s.trim()).filter(Boolean);
      if (iframe_url_patterns.length === 0) {
        showStatus('When iframe embed is enabled, add at least one iframe URL pattern.', false);
        return;
      }
    }
  }
  const providers = await getActiveProviders();
  const existingId = providerIdEl.value.trim();
  const providerRecord = activeProviderType === 'skill'
    ? { name, patterns, skill_url_contains: selectorValue, iconUrl, iconUrlDark }
    : { name, patterns, element_selector: selectorValue, iconUrl, iconUrlDark, iframe_embed_support, iframe_url_patterns };
  let next;
  if (existingId) {
    const idx = providers.findIndex((p) => p.id === existingId);
    if (idx >= 0) {
      next = [...providers];
      next[idx] = { id: existingId, ...providerRecord };
    } else {
      next = [...providers, { id: existingId, ...providerRecord }];
    }
  } else {
    const baseId = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'custom';
    let id = baseId;
    let n = 0;
    while (providers.some((p) => p.id === id)) {
      n++;
      id = baseId + '-' + n;
    }
    next = [...providers, { id, ...providerRecord }];
  }
  await setActiveProviders(next);
  modalProvider.close();
  providerModalIconDataUrl = null;
  providerModalIconDarkDataUrl = null;
  if (providerIconFileEl) providerIconFileEl.value = '';
  if (providerIconDarkFileEl) providerIconDarkFileEl.value = '';
  loadProvidersList();
  if (activeProviderType === 'prompt') loadFloatingMenuProvidersList();
  showStatus(copy.saveSuccess);
}

function closeProviderModal() {
  if (modalProvider) modalProvider.close();
}

if (btnAddProvider) btnAddProvider.addEventListener('click', () => openProviderModal(null));
providersTabPrompts?.addEventListener('click', () => switchProviderType('prompt'));
providersTabSkills?.addEventListener('click', () => switchProviderType('skill'));
if (providerModalAdvancedBtn) {
  providerModalAdvancedBtn.addEventListener('click', () => {
    const isOpen = providerModalAdvancedSection && !providerModalAdvancedSection.classList.contains('hidden');
    setProviderModalAdvancedOpen(!isOpen);
  });
}
if (providerIframeEnabledEl && providerIframePatternsEl) {
  providerIframeEnabledEl.addEventListener('change', () => {
    providerIframePatternsEl.disabled = !providerIframeEnabledEl.checked;
  });
}
if (modalProvider) {
  modalProvider.querySelector('.modal-provider-close')?.addEventListener('click', closeProviderModal);
  modalProvider.addEventListener('cancel', closeProviderModal);
}
if (formProvider) formProvider.addEventListener('submit', (e) => { e.preventDefault(); saveProviderFromModal(); });
if (providerModalCancelBtn) providerModalCancelBtn.addEventListener('click', closeProviderModal);

if (providerIconFileEl) {
  providerIconFileEl.addEventListener('change', () => {
    const file = providerIconFileEl.files && providerIconFileEl.files[0];
    if (!file || !file.type.startsWith('image/')) {
      providerModalIconDataUrl = null;
      if (providerIconPreviewWrapEl) providerIconPreviewWrapEl.hidden = true;
      if (providerIconPreviewEl) providerIconPreviewEl.removeAttribute('src');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      providerModalIconDataUrl = reader.result;
      if (providerIconUrlEl) providerIconUrlEl.value = '';
      if (providerIconPreviewEl && providerIconPreviewWrapEl) {
        providerIconPreviewWrapEl.hidden = true;
        providerIconPreviewEl.onload = () => { providerIconPreviewWrapEl.hidden = false; };
        providerIconPreviewEl.onerror = () => {
          providerModalIconDataUrl = null;
          providerIconPreviewWrapEl.hidden = true;
          providerIconPreviewEl.removeAttribute('src');
          providerIconPreviewEl.onload = null;
          providerIconPreviewEl.onerror = null;
        };
        providerIconPreviewEl.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  });
}
if (providerIconClearBtn) {
  providerIconClearBtn.addEventListener('click', () => {
    providerModalIconDataUrl = null;
    if (providerIconFileEl) providerIconFileEl.value = '';
    if (providerIconPreviewEl) providerIconPreviewEl.removeAttribute('src');
    if (providerIconPreviewWrapEl) providerIconPreviewWrapEl.hidden = true;
  });
}
if (providerIconDarkFileEl) {
  providerIconDarkFileEl.addEventListener('change', () => {
    const file = providerIconDarkFileEl.files && providerIconDarkFileEl.files[0];
    if (!file || !file.type.startsWith('image/')) {
      providerModalIconDarkDataUrl = null;
      if (providerIconDarkPreviewWrapEl) providerIconDarkPreviewWrapEl.hidden = true;
      if (providerIconDarkPreviewEl) providerIconDarkPreviewEl.removeAttribute('src');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      providerModalIconDarkDataUrl = reader.result;
      if (providerIconDarkUrlEl) providerIconDarkUrlEl.value = '';
      if (providerIconDarkPreviewEl && providerIconDarkPreviewWrapEl) {
        providerIconDarkPreviewWrapEl.hidden = true;
        providerIconDarkPreviewEl.onload = () => { providerIconDarkPreviewWrapEl.hidden = false; };
        providerIconDarkPreviewEl.onerror = () => {
          providerModalIconDarkDataUrl = null;
          providerIconDarkPreviewWrapEl.hidden = true;
          providerIconDarkPreviewEl.removeAttribute('src');
          providerIconDarkPreviewEl.onload = null;
          providerIconDarkPreviewEl.onerror = null;
        };
        providerIconDarkPreviewEl.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  });
}
if (providerIconDarkClearBtn) {
  providerIconDarkClearBtn.addEventListener('click', () => {
    providerModalIconDarkDataUrl = null;
    if (providerIconDarkFileEl) providerIconDarkFileEl.value = '';
    if (providerIconDarkPreviewEl) providerIconDarkPreviewEl.removeAttribute('src');
    if (providerIconDarkPreviewWrapEl) providerIconDarkPreviewWrapEl.hidden = true;
  });
}
if (providerIconUrlEl) {
  providerIconUrlEl.addEventListener('input', () => {
    if (providerIconUrlEl.value.trim()) {
      providerModalIconDataUrl = null;
      if (providerIconFileEl) providerIconFileEl.value = '';
      if (providerIconPreviewWrapEl) providerIconPreviewWrapEl.hidden = true;
      if (providerIconPreviewEl) providerIconPreviewEl.removeAttribute('src');
    }
  });
}
if (providerIconDarkUrlEl) {
  providerIconDarkUrlEl.addEventListener('input', () => {
    if (providerIconDarkUrlEl.value.trim()) {
      providerModalIconDarkDataUrl = null;
      if (providerIconDarkFileEl) providerIconDarkFileEl.value = '';
      if (providerIconDarkPreviewWrapEl) providerIconDarkPreviewWrapEl.hidden = true;
      if (providerIconDarkPreviewEl) providerIconDarkPreviewEl.removeAttribute('src');
    }
  });
}
if (providerIconPreviewEl) {
  providerIconPreviewEl.addEventListener('error', () => {
    providerModalIconDataUrl = null;
    providerIconPreviewEl.removeAttribute('src');
    if (providerIconPreviewWrapEl) providerIconPreviewWrapEl.hidden = true;
  });
}
if (providerIconDarkPreviewEl) {
  providerIconDarkPreviewEl.addEventListener('error', () => {
    providerModalIconDarkDataUrl = null;
    providerIconDarkPreviewEl.removeAttribute('src');
    if (providerIconDarkPreviewWrapEl) providerIconDarkPreviewWrapEl.hidden = true;
  });
}

function getFloatingMenuSelectedProviderIds() {
  if (!floatingMenuProvidersListEl) return [];
  return Array.from(floatingMenuProvidersListEl.querySelectorAll('.floating-menu-provider-chip[data-provider-id]'))
    .map((el) => el.getAttribute('data-provider-id'))
    .filter(Boolean);
}

function refreshFloatingMenuProviderDropdown(providers, selectedIds) {
  if (!floatingMenuProviderSelectEl) return;
  const selectedSet = new Set(selectedIds);
  const placeholder = floatingMenuProviderSelectEl.querySelector('option[value=""]');
  floatingMenuProviderSelectEl.innerHTML = '';
  if (placeholder) floatingMenuProviderSelectEl.appendChild(placeholder);
  const sorted = [...providers].sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
  sorted.forEach((p) => {
    if (selectedSet.has(p.id)) return;
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    floatingMenuProviderSelectEl.appendChild(opt);
  });
}

function refreshFloatingMenuUrlsFromChips(providers, selectedIds) {
  if (!floatingMenuUrlsEl) return;
  const idSet = new Set(selectedIds);
  const urls = [];
  providers.filter((p) => idSet.has(p.id) && Array.isArray(p.patterns)).forEach((p) => p.patterns.forEach((pat) => urls.push(pat)));
  floatingMenuUrlsEl.value = urls.join('\n');
}

async function loadFloatingMenuProvidersList() {
  if (!floatingMenuProvidersListEl) return;
  let [providers, enabledIds] = await Promise.all([getProviders(), getFloatingMenuProviderIds()]);
  // Legacy: URL patterns existed before floatingMenuProviderIds. Infer chips for the UI only — do not write storage
  // here (user must use Save on Display / SharePoint so persistence matches the footer button).
  if (enabledIds.length === 0) {
    const urls = await getFloatingMenuUrls();
    if (urls.length > 0) {
      const urlSet = new Set(urls);
      const matched = providers.filter((p) => Array.isArray(p.patterns) && p.patterns.some((pat) => urlSet.has(pat))).map((p) => p.id);
      if (matched.length > 0) enabledIds = matched;
    }
  }
  const enabledSet = new Set(enabledIds);
  revokeProviderIconObjectUrls(floatingMenuProvidersListEl);
  floatingMenuProvidersListEl.innerHTML = '';
  enabledIds.forEach((id) => {
    const p = providers.find((pr) => pr.id === id);
    if (!p) return;
    const chip = document.createElement('div');
    chip.className = 'floating-menu-provider-chip';
    chip.setAttribute('data-provider-id', p.id);
    chip.setAttribute('role', 'listitem');
    chip.innerHTML = `
      <span class="floating-menu-provider-chip-icon">${providerIconHtml(p)}</span>
      <span class="floating-menu-provider-chip-name">${escapeHtml(p.name)}</span>
      <button type="button" class="floating-menu-provider-chip-remove" aria-label="Remove ${escapeAttr(p.name)}" title="Remove">×</button>
    `;
    const removeBtn = chip.querySelector('.floating-menu-provider-chip-remove');
    if (removeBtn) {
      removeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        chip.remove();
        const ids = getFloatingMenuSelectedProviderIds();
        refreshFloatingMenuProviderDropdown(providers, ids);
        refreshFloatingMenuUrlsFromChips(providers, ids);
      });
    }
    floatingMenuProvidersListEl.appendChild(chip);
  });
  attachProviderIconErrorHandlers(floatingMenuProvidersListEl);
  refreshFloatingMenuProviderDropdown(providers, enabledIds);
  refreshFloatingMenuUrlsFromChips(providers, enabledIds);
  if (floatingMenuProviderSelectEl) {
    floatingMenuProviderSelectEl.onchange = () => {
      const id = floatingMenuProviderSelectEl.value;
      if (!id) return;
      const p = providers.find((pr) => pr.id === id);
      if (!p) return;
      const chip = document.createElement('div');
      chip.className = 'floating-menu-provider-chip';
      chip.setAttribute('data-provider-id', p.id);
      chip.setAttribute('role', 'listitem');
      chip.innerHTML = `
        <span class="floating-menu-provider-chip-icon">${providerIconHtml(p)}</span>
        <span class="floating-menu-provider-chip-name">${escapeHtml(p.name)}</span>
        <button type="button" class="floating-menu-provider-chip-remove" aria-label="Remove ${escapeAttr(p.name)}" title="Remove">×</button>
      `;
      const removeBtn = chip.querySelector('.floating-menu-provider-chip-remove');
      if (removeBtn) {
        removeBtn.addEventListener('click', (e) => {
          e.preventDefault();
          chip.remove();
          const ids = getFloatingMenuSelectedProviderIds();
          refreshFloatingMenuProviderDropdown(providers, ids);
          refreshFloatingMenuUrlsFromChips(providers, ids);
        });
      }
      floatingMenuProvidersListEl.appendChild(chip);
      attachProviderIconErrorHandlers(chip);
      const ids = getFloatingMenuSelectedProviderIds();
      refreshFloatingMenuProviderDropdown(providers, ids);
      refreshFloatingMenuUrlsFromChips(providers, ids);
      floatingMenuProviderSelectEl.value = '';
    };
  }
}

function parseTagsInput(value) {
  return value
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

async function showPromptDialog(p, { readOnly = false } = {}) {
  if (!modalEditPrompt) return;
  const skillsOn = await getSkillsEnabled();
  const skillsFieldRow = editPromptSkillsContainerEl?.closest('.form-field');
  if (skillsFieldRow) skillsFieldRow.hidden = !skillsOn;
  const titleEl = document.getElementById('modal-edit-prompt-title');
  if (titleEl) titleEl.textContent = readOnly ? 'View prompt' : (p ? 'Edit prompt' : 'Add prompt');
  if (editPromptIdEl) editPromptIdEl.value = p?.id || '';
  if (editPromptTitleEl) { editPromptTitleEl.value = p?.title || ''; editPromptTitleEl.readOnly = readOnly; }
  if (editPromptDescEl) { editPromptDescEl.value = p?.description || ''; editPromptDescEl.readOnly = readOnly; }
  if (editPromptContentEl) { editPromptContentEl.value = p?.content || ''; editPromptContentEl.readOnly = readOnly; }
  if (editPromptInsertVariableBtn) editPromptInsertVariableBtn.hidden = readOnly;
  if (editPromptVariableHintEl) editPromptVariableHintEl.hidden = readOnly;
  if (editPromptDeleteBtn) editPromptDeleteBtn.hidden = !p || readOnly;
  if (editPromptSaveBtn) editPromptSaveBtn.hidden = readOnly;
  if (editPromptCancelBtn) editPromptCancelBtn.textContent = readOnly ? 'Close' : 'Cancel';
  const tagNewRow = editPromptTagNewEl?.closest('.tag-selection-new');
  if (tagNewRow) tagNewRow.hidden = readOnly;
  await populateEditModalTags(Array.isArray(p?.tags) ? p.tags : []);
  if (skillsOn) await populateEditModalSkills(Array.isArray(p?.skillIds) ? p.skillIds : []);
  if (readOnly) {
    editPromptTagsContainerEl?.querySelector('.tag-multiselect-trigger')?.setAttribute('disabled', '');
    if (skillsOn) editPromptSkillsContainerEl?.querySelector('.tag-multiselect-trigger')?.setAttribute('disabled', '');
  }
  modalEditPrompt.showModal();
}

async function openEditPromptModal(p) {
  const behavior = await new Promise((resolve) =>
    chrome.storage.local.get(STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR, (r) => resolve(r?.[STORAGE_KEYS.DEFAULT_EDIT_BEHAVIOR]))
  );
  const b = normalizedStoredFormBehavior(behavior);
  if (b === 'modal') {
    showPromptDialog(p);
    return;
  }
  if (b === 'extended') {
    chrome.windows.getCurrent((currentWindow) => {
      chrome.runtime.sendMessage({
        type: 'OPEN_PROMPT_PANEL',
        state: { editId: p?.id, surfacePreference: 'extended', analyticsSource: 'options' },
        windowId: currentWindow?.id,
      });
    });
    return;
  }
  chrome.windows.getCurrent((currentWindow) => {
    chrome.runtime.sendMessage({
      type: 'OPEN_PROMPT_PANEL',
      state: { editId: p?.id, surfacePreference: 'sidepanel', analyticsSource: 'options' },
      windowId: currentWindow?.id,
    });
  });
}

function openPromptDetails(p) {
  chrome.storage.local.get(STORAGE_KEYS.DEFAULT_VIEW_BEHAVIOR, (result) => {
    const b = normalizedStoredFormBehavior(result?.[STORAGE_KEYS.DEFAULT_VIEW_BEHAVIOR]);
    if (b === 'modal') {
      showPromptDialog(p, { readOnly: true });
      return;
    }
    if (b === 'extended') {
      chrome.windows.getCurrent((currentWindow) => {
        chrome.runtime.sendMessage({
          type: 'OPEN_PROMPT_PANEL',
          state: { editId: p.id, readOnly: true, surfacePreference: 'extended', analyticsSource: 'options' },
          windowId: currentWindow?.id,
        });
      });
      return;
    }
    chrome.windows.getCurrent((currentWindow) => {
      chrome.runtime.sendMessage({
        type: 'OPEN_PROMPT_PANEL',
        state: { editId: p.id, readOnly: true, surfacePreference: 'sidepanel', analyticsSource: 'options' },
        windowId: currentWindow?.id,
      });
    });
  });
}

/** Version history modal state: { itemType: 'prompt'|'skill', item, versions: [{ title, content, description, tags, skillIds, savedAt, isCurrent }], selectedIndex, skillNameById } */
let versionHistoryState = null;

function formatVersionDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Simple line-based diff for unified view. Returns array of { type: 'same'|'add'|'remove', value: string }. */
function lineDiff(oldStr, newStr) {
  const linesA = (oldStr || '').split('\n');
  const linesB = (newStr || '').split('\n');
  const result = [];
  let i = 0;
  let j = 0;
  while (i < linesA.length || j < linesB.length) {
    if (i < linesA.length && j < linesB.length && linesA[i] === linesB[j]) {
      result.push({ type: 'same', value: linesA[i] });
      i++;
      j++;
    } else if (j < linesB.length && (i >= linesA.length || linesA[i] !== linesB[j])) {
      result.push({ type: 'add', value: linesB[j] });
      j++;
    } else if (i < linesA.length) {
      result.push({ type: 'remove', value: linesA[i] });
      i++;
    }
  }
  return result;
}

function formatVersionHistorySkillNames(skillIds, skillNameById = new Map()) {
  if (!Array.isArray(skillIds) || skillIds.length === 0) return [];
  return skillIds.map((id) => skillNameById.get(id) || `Unknown skill (${id})`);
}

async function openVersionHistoryModal(item, itemType = 'prompt') {
  const skills = itemType === 'prompt' ? await getSkills() : [];
  const skillNameById = new Map(skills.map((skill) => [skill.id, skill.title || 'Untitled']));
  const current = {
    title: item.title || '',
    content: item.content || '',
    description: item.description ?? '',
    tags: Array.isArray(item.tags) ? [...item.tags] : [],
    skillIds: Array.isArray(item.skillIds) ? [...item.skillIds] : [],
    savedAt: item.updatedAt || Date.now(),
    isCurrent: true,
  };
  const history = Array.isArray(item.versionHistory) ? [...item.versionHistory] : [];
  const versions = [current, ...history.reverse()];
  versionHistoryState = { itemType, item, versions, selectedIndex: 0, skillNameById };

  if (versionHistoryTitleEl) versionHistoryTitleEl.textContent = (item.title || 'Untitled') + ' — Version history';
  if (versionHistoryListEl) {
    versionHistoryListEl.innerHTML = '';
    versions.forEach((v, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'version-history-item' + (idx === 0 ? ' current' : '') + (idx === 0 ? ' selected' : '');
      btn.setAttribute('data-index', String(idx));
      btn.innerHTML = idx === 0 ? 'Current' : `<span>Version ${versions.length - idx}</span><span class="version-history-item-date">${formatVersionDate(v.savedAt)}</span>`;
      btn.addEventListener('click', () => selectVersionHistoryIndex(idx));
      li.appendChild(btn);
      versionHistoryListEl.appendChild(li);
    });
  }

  if (versionDiffFromEl && versionDiffToEl) {
    versionDiffFromEl.innerHTML = versions.map((v, i) => `<option value="${i}">${i === 0 ? 'Current' : formatVersionDate(v.savedAt)}</option>`).join('');
    versionDiffToEl.innerHTML = versions.map((v, i) => `<option value="${i}">${i === 0 ? 'Current' : formatVersionDate(v.savedAt)}</option>`).join('');
    versionDiffFromEl.value = '0';
    versionDiffToEl.value = '0';
    if (versions.length > 1) {
      versionDiffFromEl.value = '1';
      versionDiffToEl.value = '0';
    }
  }

  renderVersionHistorySingleView();
  renderVersionHistoryDiffView();
  if (versionHistoryRestoreBtn) versionHistoryRestoreBtn.disabled = true;
  if (versionHistorySingleView) versionHistorySingleView.hidden = false;
  if (versionHistoryDiffView) versionHistoryDiffView.hidden = true;
  modalVersionHistory?.showModal();
}

function selectVersionHistoryIndex(idx) {
  if (!versionHistoryState || idx < 0 || idx >= versionHistoryState.versions.length) return;
  versionHistoryState.selectedIndex = idx;
  versionHistoryListEl?.querySelectorAll('.version-history-item').forEach((el, i) => {
    el.classList.toggle('selected', i === idx);
  });
  renderVersionHistorySingleView();
  if (versionHistoryRestoreBtn) versionHistoryRestoreBtn.disabled = idx === 0;
}

function renderVersionHistorySingleView() {
  if (!versionHistoryState || !versionHistoryMetaEl || !versionHistoryContentEl) return;
  const v = versionHistoryState.versions[versionHistoryState.selectedIndex];
  versionHistoryMetaEl.textContent = versionHistoryState.selectedIndex === 0
    ? 'Current version'
    : `Saved ${formatVersionDate(v.savedAt)}`;
  if (versionHistoryFieldsEl) {
    const title = escapeHtml((v.title || '').trim() || '—');
    const desc = escapeHtml((v.description ?? '').trim() || '—');
    const tagsStr = Array.isArray(v.tags) && v.tags.length > 0 ? v.tags.map((t) => escapeHtml(t)).join(', ') : '—';
    const skillNames = formatVersionHistorySkillNames(v.skillIds, versionHistoryState.skillNameById);
    const skillsStr = versionHistoryState.itemType === 'prompt'
      ? (skillNames.length > 0 ? skillNames.map((name) => escapeHtml(name)).join(', ') : '—')
      : '';
    versionHistoryFieldsEl.innerHTML = versionHistoryState.itemType === 'prompt'
      ? `<div class="version-history-field"><strong>Title</strong> ${title}</div><div class="version-history-field"><strong>Description</strong> ${desc}</div><div class="version-history-field"><strong>Tags</strong> ${tagsStr}</div><div class="version-history-field"><strong>Skills</strong> ${skillsStr}</div>`
      : `<div class="version-history-field"><strong>Title</strong> ${title}</div><div class="version-history-field"><strong>Description</strong> ${desc}</div><div class="version-history-field"><strong>Tags</strong> ${tagsStr}</div>`;
    versionHistoryFieldsEl.hidden = false;
  }
  versionHistoryContentEl.textContent = v.content || '';
}

/** Render a single diff section (heading + diff lines). */
function renderDiffSection(title, fromStr, toStr) {
  const diff = lineDiff(fromStr || '', toStr || '');
  const lines = diff
    .map(({ type, value }) => {
      const escaped = escapeHtml(value || '');
      const cls = type === 'add' ? 'diff-add' : type === 'remove' ? 'diff-remove' : '';
      const prefix = type === 'add' ? '+ ' : type === 'remove' ? '- ' : '  ';
      return `<p class="diff-line ${cls}">${prefix}${escaped}</p>`;
    })
    .join('');
  return `<div class="version-diff-section"><h3 class="version-diff-section-title">${escapeHtml(title)}</h3><div class="version-diff-section-body">${lines || '<p class="diff-line">(no change)</p>'}</div></div>`;
}

function renderVersionHistoryDiffView() {
  if (!versionHistoryState || !versionDiffFromEl || !versionDiffToEl || !versionHistoryDiffOutput) return;
  const fromIdx = parseInt(versionDiffFromEl.value, 10) || 0;
  const toIdx = parseInt(versionDiffToEl.value, 10) || 0;
  const fromV = versionHistoryState.versions[fromIdx];
  const toV = versionHistoryState.versions[toIdx];
  if (!fromV || !toV) return;
  const fromTitle = fromV.title ?? '';
  const toTitle = toV.title ?? '';
  const fromDesc = fromV.description ?? '';
  const toDesc = toV.description ?? '';
  const fromTagsStr = Array.isArray(fromV.tags) ? fromV.tags.join('\n') : '';
  const toTagsStr = Array.isArray(toV.tags) ? toV.tags.join('\n') : '';
  const fromSkillsStr = versionHistoryState.itemType === 'prompt'
    ? formatVersionHistorySkillNames(fromV.skillIds, versionHistoryState.skillNameById).join('\n')
    : '';
  const toSkillsStr = versionHistoryState.itemType === 'prompt'
    ? formatVersionHistorySkillNames(toV.skillIds, versionHistoryState.skillNameById).join('\n')
    : '';
  const sections = [
    renderDiffSection('Title', fromTitle, toTitle),
    renderDiffSection('Description', fromDesc, toDesc),
    renderDiffSection('Tags', fromTagsStr, toTagsStr),
    ...(versionHistoryState.itemType === 'prompt' ? [renderDiffSection('Skills', fromSkillsStr, toSkillsStr)] : []),
    renderDiffSection(versionHistoryState.itemType === 'skill' ? 'Skill content' : 'Prompt text', fromV.content || '', toV.content || ''),
  ];
  versionHistoryDiffOutput.innerHTML = sections.join('');
}

function closeVersionHistoryModal() {
  modalVersionHistory?.close();
  versionHistoryState = null;
}

async function restoreVersionHistory() {
  if (!versionHistoryState || versionHistoryState.selectedIndex === 0) return;
  const v = versionHistoryState.versions[versionHistoryState.selectedIndex];
  const item = versionHistoryState.item;
  const itemType = versionHistoryState.itemType;
  if (itemType === 'skill') {
    await updateSkill(item.id, {
      title: v.title,
      content: v.content,
      description: v.description ?? '',
      tags: v.tags || [],
    });
  } else {
    await updatePrompt(item.id, {
      title: v.title,
      content: v.content,
      description: v.description ?? '',
      tags: v.tags || [],
      skillIds: Array.isArray(v.skillIds) ? v.skillIds : [],
    });
  }
  closeVersionHistoryModal();
  if (itemType === 'skill') {
    await loadSkillsManagementList();
    showStatus('Skill version restored.');
  } else {
    promptMgmtPrompts = await getPrompts();
    renderPromptManagementList();
    showStatus('Version restored.');
  }
}

if (modalVersionHistory) {
  modalVersionHistory.querySelector('.modal-version-history-close')?.addEventListener('click', closeVersionHistoryModal);
  modalVersionHistory.addEventListener('cancel', closeVersionHistoryModal);
}
if (versionHistoryRestoreBtn) versionHistoryRestoreBtn.addEventListener('click', restoreVersionHistory);

// View / Compare tabs: listener on tablist so clicks always switch panels
const versionHistoryViewTabsEl = document.getElementById('version-history-view-tabs');
if (versionHistoryViewTabsEl) {
  versionHistoryViewTabsEl.addEventListener('click', (e) => {
    const tab = e.target && typeof e.target.closest === 'function' ? e.target.closest('.version-view-tab') : null;
    if (!tab || !tab.dataset.view) return;
    e.preventDefault();
    e.stopPropagation();
    const view = tab.dataset.view === 'diff' ? 'diff' : 'single';
    versionHistoryViewTabsEl.querySelectorAll('.version-view-tab').forEach((t) => {
      t.classList.toggle('active', t === tab);
      t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
    });
    if (versionHistorySingleView) {
      if (view === 'single') versionHistorySingleView.removeAttribute('hidden');
      else versionHistorySingleView.setAttribute('hidden', '');
    }
    if (versionHistoryDiffView) {
      if (view === 'diff') versionHistoryDiffView.removeAttribute('hidden');
      else versionHistoryDiffView.setAttribute('hidden', '');
    }
    if (view === 'diff') renderVersionHistoryDiffView();
  });
}
if (versionDiffFromEl) versionDiffFromEl.addEventListener('change', renderVersionHistoryDiffView);
if (versionDiffToEl) versionDiffToEl.addEventListener('change', renderVersionHistoryDiffView);

function updateEditTagTriggerSummary() {
  if (!editPromptTagsContainerEl) return;
  const trigger = editPromptTagsContainerEl.querySelector('.tag-multiselect-trigger');
  const dropdown = editPromptTagsContainerEl.querySelector('.tag-multiselect-dropdown');
  if (!trigger || !dropdown) return;
  const labelEl = trigger.querySelector('.tag-multiselect-trigger-label');
  const countEl = trigger.querySelector('.tag-multiselect-trigger-count');
  const selectedCount = dropdown.querySelectorAll('.tag-pill-selectable.selected').length;
  if (labelEl) labelEl.textContent = selectedCount ? 'Tags selected' : 'Select tags';
  if (countEl) countEl.textContent = selectedCount ? `${selectedCount} selected` : 'No tags selected';
}

/** @param {string[]} selectedTagNames */
async function populateEditModalTags(selectedTagNames) {
  if (!editPromptTagsContainerEl) return;
  const [allTags, tagColors] = await Promise.all([getAllTags(), getTagColors()]);
  const selectedSet = new Set(selectedTagNames.filter(Boolean));
  const tagsToShow = [...new Set([...allTags, ...selectedTagNames].filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  );
  editPromptTagsContainerEl.innerHTML = '';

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
    const color = tagColors[tag] || DEFAULT_TAG_COLOR;
    const selected = selectedSet.has(tag);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `tag-pill tag-pill-selectable ${selected ? 'selected' : ''}`;
    pill.dataset.tag = tag;
    pill.style.background = color;
    pill.style.color = '#fff';
    pill.textContent = tag;
    pill.setAttribute('aria-pressed', String(selected));
    pill.addEventListener('click', () => {
      const on = pill.classList.toggle('selected');
      pill.setAttribute('aria-pressed', String(on));
      updateEditTagTriggerSummary();
    });
    dropdown.appendChild(pill);
  });

  trigger.addEventListener('click', () => {
    const isOpen = editPromptTagsContainerEl.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(isOpen));
  });

  editPromptTagsContainerEl.appendChild(trigger);
  editPromptTagsContainerEl.appendChild(dropdown);
  updateEditTagTriggerSummary();
}

async function populateEditModalSkills(selectedSkillIds) {
  if (!editPromptSkillsContainerEl) return;
  const skills = await getSkills();
  await populateSelectablePills(
    editPromptSkillsContainerEl,
    skills,
    selectedSkillIds,
    (s) => s.id,
    (s) => s.title || 'Untitled',
    () => '#6366f1',
  );
  updateEditSkillTriggerSummary(editPromptSkillsContainerEl, 'Skills', 'No skills', 'skills');
}

function getSelectedEditSkillIds() {
  if (!editPromptSkillsContainerEl) return [];
  return Array.from(editPromptSkillsContainerEl.querySelectorAll('.tag-pill-selectable.selected')).map(
    (el) => el.dataset.value
  );
}

function getSelectedEditTags() {
  if (!editPromptTagsContainerEl) return [];
  return Array.from(editPromptTagsContainerEl.querySelectorAll('.tag-pill-selectable.selected')).map(
    (el) => el.dataset.tag
  );
}

function closeEditPromptModal() {
  if (!modalEditPrompt) return;
  if (editPromptTitleEl) editPromptTitleEl.readOnly = false;
  if (editPromptDescEl) editPromptDescEl.readOnly = false;
  if (editPromptContentEl) editPromptContentEl.readOnly = false;
  if (editPromptDeleteBtn) editPromptDeleteBtn.hidden = false;
  if (editPromptSaveBtn) editPromptSaveBtn.hidden = false;
  if (editPromptCancelBtn) editPromptCancelBtn.textContent = 'Cancel';
  const tagNewRow = editPromptTagNewEl?.closest('.tag-selection-new');
  if (tagNewRow) tagNewRow.hidden = false;
  editPromptTagsContainerEl?.querySelector('.tag-multiselect-trigger')?.removeAttribute('disabled');
  editPromptSkillsContainerEl?.querySelector('.tag-multiselect-trigger')?.removeAttribute('disabled');
  modalEditPrompt.close();
}

function insertVariableInEditPromptModal() {
  const el = editPromptContentEl;
  if (!el || el.readOnly) return;
  el.focus();
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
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

if (editPromptInsertVariableBtn) {
  editPromptInsertVariableBtn.addEventListener('click', () => insertVariableInEditPromptModal());
}

if (formEditPrompt) {
  formEditPrompt.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = editPromptIdEl?.value;
    const title = editPromptTitleEl?.value?.trim();
    const content = editPromptContentEl?.value?.trim();
    if (!title || !content) return;
    if (editPromptSaveBtn) editPromptSaveBtn.disabled = true;
    const description = editPromptDescEl?.value?.trim() ?? '';
    const tags = getSelectedEditTags();
    const skillIds = getSelectedEditSkillIds();
    if (id) {
      await updatePrompt(id, { title, description, tags, skillIds, content });
    } else {
      const addResult = await addPrompt(createPrompt({ title, description, tags, skillIds, content, source: 'custom' }));
      if (addResult.added) {
        trackEvent(ANALYTICS_EVENTS.PROMPT_ADDED, { type: 'adhoc', source: 'options', surface: 'inline' });
      }
    }
    if (editPromptSaveBtn) editPromptSaveBtn.disabled = false;
    closeEditPromptModal();
    promptMgmtPrompts = await getPrompts();
    renderPromptManagementList();
    showStatus(id ? 'Prompt updated.' : 'Prompt added.');
  });
}
if (editPromptCancelBtn) editPromptCancelBtn.addEventListener('click', closeEditPromptModal);
if (modalEditPrompt) modalEditPrompt.addEventListener('cancel', closeEditPromptModal);

async function addNewTagInEditModal() {
  const name = editPromptTagNewEl.value.trim();
  if (!name) return;
  if (!editPromptTagsContainerEl) return;
  const existing = Array.from(editPromptTagsContainerEl.querySelectorAll('.tag-pill-selectable')).find(
    (el) => el.dataset.tag === name
  );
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
      const on = pill.classList.toggle('selected');
      pill.setAttribute('aria-pressed', String(on));
      updateEditTagTriggerSummary();
    });
    const dropdown = editPromptTagsContainerEl.querySelector('.tag-multiselect-dropdown');
    (dropdown || editPromptTagsContainerEl).appendChild(pill);
  }
  editPromptTagNewEl.value = '';
  updateEditTagTriggerSummary();
}

if (editPromptTagAddBtn) editPromptTagAddBtn.addEventListener('click', () => addNewTagInEditModal());
if (editPromptTagNewEl) editPromptTagNewEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addNewTagInEditModal();
  }
});

if (editPromptDeleteBtn) editPromptDeleteBtn.addEventListener('click', async () => {
  const id = editPromptIdEl.value;
  if (!id) return;
  const confirmed = await showConfirmModal({
    title: 'Delete prompt',
    message: 'Delete this prompt? This cannot be undone.',
  });
  if (!confirmed) return;
  const ok = await removePrompt(id);
  closeEditPromptModal();
  if (ok) {
    promptMgmtPrompts = await getPrompts();
    renderPromptManagementList();
    showStatus('Prompt deleted.');
  }
});

if (btnAddSkill) {
  btnAddSkill.addEventListener('click', async () => {
    const behavior = await new Promise((resolve) =>
      chrome.storage.local.get(STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR, (r) => resolve(r?.[STORAGE_KEYS.DEFAULT_ADD_BEHAVIOR]))
    );
    const b = normalizedStoredFormBehavior(behavior);
    if (b === 'modal') {
      skillModalAddAnalyticsSource = '';
      openSkillModal(null);
    } else if (b === 'extended') {
      chrome.windows.getCurrent((currentWindow) => {
        chrome.runtime.sendMessage({
          type: 'OPEN_PROMPT_PANEL',
          state: { itemType: 'skill', chooseType: false, surfacePreference: 'extended', analyticsSource: 'options' },
          windowId: currentWindow?.id,
        });
      });
    } else {
      chrome.windows.getCurrent((currentWindow) => {
        chrome.runtime.sendMessage({
          type: 'OPEN_PROMPT_PANEL',
          state: { itemType: 'skill', chooseType: false, surfacePreference: 'sidepanel', analyticsSource: 'options' },
          windowId: currentWindow?.id,
        });
      });
    }
  });
}

if (inputSkillImport) {
  inputSkillImport.addEventListener('change', async () => {
    const file = inputSkillImport.files && inputSkillImport.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSkillMarkdown(text, file.name.replace(/\.[^.]+$/, ''));
      const skill = createSkill({
        title: parsed.title,
        description: parsed.description,
        content: parsed.content,
        source: 'markdown-file',
        metadata: { filename: file.name, ...parsed.metadata },
      });
      const result = await addSkill(skill);
      await loadSkillsManagementList();
      if (result.added) {
        trackEvent(ANALYTICS_EVENTS.SKILLS_IMPORTED, { count: 1, format: 'markdown-file', source: 'options' });
        trackEvent(ANALYTICS_EVENTS.SKILL_ADDED, { type: 'import', source: 'options', surface: 'extended' });
      }
      showSkillImportStatus(result.added ? 'Skill imported.' : 'Matching skill already exists.', result.added);
    } catch {
      showSkillImportStatus('Skill import failed.', false);
    } finally {
      inputSkillImport.value = '';
    }
  });
}

if (btnExportSkills) {
  btnExportSkills.addEventListener('click', () => void openExportSelectModal('skills'));
}

if (formEditSkill) {
  formEditSkill.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = editSkillIdEl?.value?.trim();
    const title = editSkillTitleEl?.value?.trim();
    const content = editSkillContentEl?.value?.trim();
    if (!title || !content) return;
    if (editSkillSaveBtn) editSkillSaveBtn.disabled = true;
    try {
      if (id) {
        await updateSkill(id, {
          title,
          description: editSkillDescriptionEl?.value?.trim() ?? '',
          tags: getSelectedSkillTags(),
          content,
          metadata: currentSkillFileMetadata || undefined,
        });
      } else {
        const createdFromFile = !!editSkillFileEl?.files?.[0];
        const addResult = await addSkill(createSkill({
          title,
          description: editSkillDescriptionEl?.value?.trim() ?? '',
          tags: getSelectedSkillTags(),
          content,
          source: createdFromFile ? 'markdown-file' : 'custom',
          metadata: createdFromFile ? { filename: editSkillFileEl.files[0].name, ...(currentSkillFileMetadata || {}) } : undefined,
        }));
        if (addResult?.added) {
          trackEvent(ANALYTICS_EVENTS.SKILL_ADDED, {
            type: createdFromFile ? 'import' : 'adhoc',
            source: resolveSkillModalAddedAnalyticsSource(),
            surface: 'inline',
          });
        }
      }
      closeSkillModal();
      await loadSkillsManagementList();
      showStatus('Skill saved.');
    } finally {
      if (editSkillSaveBtn) editSkillSaveBtn.disabled = false;
    }
  });
}

if (editSkillCancelBtn) editSkillCancelBtn.addEventListener('click', closeSkillModal);
if (modalEditSkill) modalEditSkill.addEventListener('cancel', closeSkillModal);

if (editSkillTagAddBtn) {
  editSkillTagAddBtn.addEventListener('click', async () => {
    const name = editSkillTagNewEl?.value?.trim();
    if (!name) return;
    await setTagColor(name, DEFAULT_TAG_COLOR);
    const selected = new Set(getSelectedSkillTags());
    selected.add(name);
    await populateEditSkillTags(Array.from(selected));
    if (editSkillTagNewEl) editSkillTagNewEl.value = '';
  });
}

if (editSkillTagNewEl) {
  editSkillTagNewEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      editSkillTagAddBtn?.click();
    }
  });
}

if (editSkillFileEl) {
  editSkillFileEl.addEventListener('change', async () => {
    const file = editSkillFileEl.files && editSkillFileEl.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSkillMarkdown(text, file.name.replace(/\.[^.]+$/, ''));
      currentSkillFileMetadata = { filename: file.name, ...parsed.metadata };
      if (editSkillTitleEl && !editSkillTitleEl.value.trim()) editSkillTitleEl.value = parsed.title;
      if (editSkillDescriptionEl && !editSkillDescriptionEl.value.trim()) editSkillDescriptionEl.value = parsed.description;
      if (editSkillContentEl) editSkillContentEl.value = parsed.content;
    } catch {
      showStatus('Could not read the markdown file.', false);
    }
  });
}

if (editSkillDeleteBtn) {
  editSkillDeleteBtn.addEventListener('click', async () => {
    const id = editSkillIdEl?.value?.trim();
    if (!id) return;
    const confirmed = await showConfirmModal({
      title: 'Delete skill',
      message: 'Delete this skill? This cannot be undone.',
    });
    if (!confirmed) return;
    const ok = await removeSkill(id);
    closeSkillModal();
    if (ok) {
      await loadSkillsManagementList();
      showStatus('Skill deleted.');
    }
  });
}

if (btnClearAllSkills) {
  btnClearAllSkills.addEventListener('click', async () => {
    if (skillMgmtSkills.length === 0) {
      showStatus('No skills to clear.', false);
      return;
    }
    const proceed = await showConfirmModal({
      title: 'Clear all skills',
      message: `Clear all ${skillMgmtSkills.length} skills? This also removes them from attached prompts.`,
    });
    if (!proceed) return;
    await clearSkills();
    await loadSkillsManagementList();
    showStatus('All skills cleared.');
  });
}

// Clear all prompts (or clear all favourites when Favourites tab is selected)
function openClearAllModal() {
  const isFavourites = promptMgmtFilter === 'favourites';
  clearAllModalMode = isFavourites ? 'favourites' : 'all';
  const count = isFavourites ? promptMgmtFavourites.length : promptMgmtPrompts.length;
  if (count === 0) {
    showStatus(isFavourites ? 'No favourites to clear.' : 'No prompts to clear.', false);
    return;
  }
  if (modalClearAllTitle) modalClearAllTitle.textContent = isFavourites ? 'Clear all favourites' : 'Clear all prompts';
  if (modalClearAllDesc) modalClearAllDesc.textContent = isFavourites
    ? 'They will be removed from your favourites list. Your prompts are not deleted.'
    : 'This cannot be undone.';
  if (modalClearAllMessage) modalClearAllMessage.textContent = isFavourites
    ? `Remove all ${count} from favourites?`
    : `Clear all ${count} prompts? This cannot be undone.`;
  if (modalClearAllStep2) {
    modalClearAllStep2.hidden = isFavourites;
    if (modalClearAllInput) {
      modalClearAllInput.value = '';
      modalClearAllInput.setAttribute('aria-hidden', isFavourites ? 'true' : 'false');
    }
  }
  if (modalClearAllConfirm) modalClearAllConfirm.disabled = isFavourites ? false : true;
  modalClearAll?.showModal();
}

function closeClearAllModal() {
  modalClearAll?.close();
  if (modalClearAllStep2) modalClearAllStep2.hidden = true;
  if (modalClearAllInput) {
    modalClearAllInput.value = '';
    modalClearAllInput.setAttribute('aria-hidden', 'true');
  }
  if (modalClearAllConfirm) modalClearAllConfirm.disabled = false;
}

if (btnClearAll) {
  btnClearAll.addEventListener('click', openClearAllModal);
}
if (modalClearAllCancel) modalClearAllCancel.addEventListener('click', closeClearAllModal);
if (modalClearAllInput) {
  modalClearAllInput.addEventListener('input', () => {
    if (modalClearAllConfirm) modalClearAllConfirm.disabled = modalClearAllInput.value.trim().toLowerCase() !== 'clear';
  });
}
if (modalClearAllConfirm) {
  modalClearAllConfirm.addEventListener('click', async () => {
    if (clearAllModalMode === 'favourites') {
      closeClearAllModal();
      await setFavourites([]);
      promptMgmtFavourites = [];
      renderPromptManagementList();
      showStatus('Favourites cleared.');
      return;
    }
    if (!modalClearAllInput || modalClearAllInput.value.trim().toLowerCase() !== 'clear') return;
    closeClearAllModal();
    await clearPrompts();
    promptMgmtPrompts = await getPrompts();
    renderPromptManagementList();
    showStatus('All prompts cleared.');
  });
}
if (modalClearAll) modalClearAll.addEventListener('cancel', closeClearAllModal);

/**
 * Show a confirm modal (OK / Cancel). Returns a Promise<boolean> (true = OK, false = Cancel or close).
 * @param {{ title: string, message: string }} opts
 */
function showConfirmModal(opts) {
  if (!modalConfirm || !modalConfirmTitleEl || !modalConfirmDescEl) return Promise.resolve(false);
  modalConfirmTitleEl.textContent = opts.title ?? '';
  modalConfirmDescEl.textContent = opts.message ?? '';
  modalConfirm.showModal();
  return new Promise((resolve) => {
    const done = (value) => {
      modalConfirm.close();
      modalConfirmOkBtn?.removeEventListener('click', onOk);
      modalConfirmCancelBtn?.removeEventListener('click', onCancel);
      modalConfirm.removeEventListener('cancel', onCancel);
      resolve(value);
    };
    const onOk = () => done(true);
    const onCancel = () => done(false);
    modalConfirmOkBtn?.addEventListener('click', onOk);
    modalConfirmCancelBtn?.addEventListener('click', onCancel);
    modalConfirm.addEventListener('cancel', onCancel);
  });
}

// Tag Management tab: multi-select prompts
function getSelectedTagAddPromptIds() {
  if (!tagAddPromptsDropdownEl) return [];
  return Array.from(tagAddPromptsDropdownEl.querySelectorAll('input[type="checkbox"]:checked')).map(
    (cb) => cb.value
  );
}

function updateTagAddPromptsTriggerText() {
  if (!tagAddPromptsTriggerEl) return;
  const ids = getSelectedTagAddPromptIds();
  tagAddPromptsTriggerEl.textContent =
    ids.length === 0 ? 'Select prompts…' : ids.length === 1 ? '1 prompt selected' : `${ids.length} prompts selected`;
  tagAddPromptsTriggerEl.setAttribute('aria-expanded', String(!!tagAddPromptsDropdownEl && !tagAddPromptsDropdownEl.classList.contains('hidden')));
}

function closeTagAddPromptsDropdown() {
  if (tagAddPromptsDropdownEl) tagAddPromptsDropdownEl.classList.add('hidden');
  if (tagAddPromptsTriggerEl) tagAddPromptsTriggerEl.setAttribute('aria-expanded', 'false');
}

async function loadTagAddPrompts() {
  if (!tagAddPromptsDropdownEl || !tagAddPromptsTriggerEl) return;
  const prompts = await getPrompts();
  const selectedIds = new Set(getSelectedTagAddPromptIds());
  tagAddPromptsDropdownEl.innerHTML = '';
  if (prompts.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'tag-add-prompts-empty';
    empty.textContent = 'No prompts yet.';
    tagAddPromptsDropdownEl.appendChild(empty);
  } else {
    prompts.forEach((p) => {
      const label = document.createElement('label');
      label.className = 'tag-add-prompts-option';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = p.id;
      cb.checked = selectedIds.has(p.id);
      cb.addEventListener('change', updateTagAddPromptsTriggerText);
      label.appendChild(cb);
      label.appendChild(document.createTextNode(p.title || 'Untitled'));
      tagAddPromptsDropdownEl.appendChild(label);
    });
  }
  updateTagAddPromptsTriggerText();
}

// Tag Management tab: multi-select skills
function getSelectedTagAddSkillIds() {
  if (!tagAddSkillsDropdownEl) return [];
  return Array.from(tagAddSkillsDropdownEl.querySelectorAll('input[type="checkbox"]:checked')).map(
    (cb) => cb.value
  );
}

function updateTagAddSkillsTriggerText() {
  if (!tagAddSkillsTriggerEl) return;
  const ids = getSelectedTagAddSkillIds();
  tagAddSkillsTriggerEl.textContent =
    ids.length === 0 ? 'Select skills…' : ids.length === 1 ? '1 skill selected' : `${ids.length} skills selected`;
  tagAddSkillsTriggerEl.setAttribute('aria-expanded', String(!!tagAddSkillsDropdownEl && !tagAddSkillsDropdownEl.classList.contains('hidden')));
}

function closeTagAddSkillsDropdown() {
  if (tagAddSkillsDropdownEl) tagAddSkillsDropdownEl.classList.add('hidden');
  if (tagAddSkillsTriggerEl) tagAddSkillsTriggerEl.setAttribute('aria-expanded', 'false');
}

async function loadTagAddSkills() {
  if (!tagAddSkillsDropdownEl || !tagAddSkillsTriggerEl) return;
  const skills = await getSkills();
  const selectedIds = new Set(getSelectedTagAddSkillIds());
  tagAddSkillsDropdownEl.innerHTML = '';
  if (skills.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'tag-add-prompts-empty';
    empty.textContent = 'No skills yet.';
    tagAddSkillsDropdownEl.appendChild(empty);
  } else {
    skills.forEach((s) => {
      const label = document.createElement('label');
      label.className = 'tag-add-prompts-option';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = s.id;
      cb.checked = selectedIds.has(s.id);
      cb.addEventListener('change', updateTagAddSkillsTriggerText);
      label.appendChild(cb);
      label.appendChild(document.createTextNode(s.title || 'Untitled'));
      tagAddSkillsDropdownEl.appendChild(label);
    });
  }
  updateTagAddSkillsTriggerText();
}

if (tagAddPromptsTriggerEl) {
  tagAddPromptsTriggerEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!tagAddPromptsDropdownEl) return;
    const isOpen = !tagAddPromptsDropdownEl.classList.contains('hidden');
    if (isOpen) closeTagAddPromptsDropdown();
    else {
      closeTagAddSkillsDropdown();
      tagAddPromptsDropdownEl.classList.remove('hidden');
      tagAddPromptsTriggerEl.setAttribute('aria-expanded', 'true');
    }
  });
}

if (tagAddSkillsTriggerEl) {
  tagAddSkillsTriggerEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!tagAddSkillsDropdownEl) return;
    const isOpen = !tagAddSkillsDropdownEl.classList.contains('hidden');
    if (isOpen) closeTagAddSkillsDropdown();
    else {
      closeTagAddPromptsDropdown();
      tagAddSkillsDropdownEl.classList.remove('hidden');
      tagAddSkillsTriggerEl.setAttribute('aria-expanded', 'true');
    }
  });
}

document.addEventListener('click', (e) => {
  if (
    tagAddPromptsDropdownEl &&
    !tagAddPromptsDropdownEl.classList.contains('hidden') &&
    !tagAddPromptsTriggerEl.contains(e.target) &&
    !tagAddPromptsDropdownEl.contains(e.target)
  ) {
    closeTagAddPromptsDropdown();
  }
  if (
    tagAddSkillsDropdownEl &&
    !tagAddSkillsDropdownEl.classList.contains('hidden') &&
    !tagAddSkillsTriggerEl?.contains(e.target) &&
    !tagAddSkillsDropdownEl.contains(e.target)
  ) {
    closeTagAddSkillsDropdown();
  }
});

if (tagAddBtn) tagAddBtn.addEventListener('click', async () => {
  const name = (tagAddNameEl && tagAddNameEl.value.trim()) || '';
  const promptIds = getSelectedTagAddPromptIds();
  const skillIds = getSelectedTagAddSkillIds();
  if (!name) return;
  if (promptIds.length === 0 && skillIds.length === 0) {
    showStatus('Select at least one prompt or skill to add the tag to.', false);
    return;
  }
  const [prompts, skills] = await Promise.all([getPrompts(), getSkills()]);
  let added = 0;
  let skipped = 0;
  for (const id of promptIds) {
    const p = prompts.find((x) => x.id === id);
    if (!p) continue;
    const tags = [...(p.tags || [])];
    if (tags.includes(name)) { skipped++; continue; }
    tags.push(name);
    tags.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    await updatePrompt(id, { tags });
    added++;
  }
  for (const id of skillIds) {
    const s = skills.find((x) => x.id === id);
    if (!s) continue;
    const tags = [...(s.tags || [])];
    if (tags.includes(name)) { skipped++; continue; }
    tags.push(name);
    tags.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    await updateSkill(id, { tags });
    added++;
  }
  if (tagAddNameEl) tagAddNameEl.value = '';
  loadTagAddPrompts();
  loadTagAddSkills();
  loadTagList();
  if (added === 0 && skipped > 0) showStatus('That tag is already on all selected items.');
  else if (added === 1) showStatus(`Tag "${name}" added to 1 item.`);
  else showStatus(`Tag "${name}" added to ${added} item(s).`);
});

// Rename tag modal
function openRenameTagModal(currentTag) {
  if (!modalRenameTag || !renameTagCurrentEl || !renameTagInputEl) return;
  renameTagCurrentEl.value = currentTag;
  renameTagInputEl.value = currentTag;
  renameTagInputEl.select();
  modalRenameTag.showModal();
  renameTagInputEl.focus();
}

function closeRenameTagModal() {
  if (modalRenameTag) modalRenameTag.close();
}

formRenameTag.addEventListener('submit', async (e) => {
  e.preventDefault();
  const current = renameTagCurrentEl.value.trim();
  const newName = renameTagInputEl.value.trim();
  if (!current || !newName || newName === current) return;
  renameTagSubmitBtn.disabled = true;
  const count = await replaceTag(current, newName);
  renameTagSubmitBtn.disabled = false;
  closeRenameTagModal();
  loadTagList();
  showStatus(`Renamed in ${count} prompt(s).`);
});

renameTagCancelBtn.addEventListener('click', closeRenameTagModal);
modalRenameTag.addEventListener('cancel', closeRenameTagModal);

// Edit tag assignments modal
function switchEditTagTab(tab) {
  if (editTagPromptsSectionEl) editTagPromptsSectionEl.hidden = tab !== 'prompts';
  if (editTagSkillsSectionEl) editTagSkillsSectionEl.hidden = tab !== 'skills';
  if (editTagTabPromptsBtn) {
    editTagTabPromptsBtn.classList.toggle('active', tab === 'prompts');
    editTagTabPromptsBtn.setAttribute('aria-selected', String(tab === 'prompts'));
  }
  if (editTagTabSkillsBtn) {
    editTagTabSkillsBtn.classList.toggle('active', tab === 'skills');
    editTagTabSkillsBtn.setAttribute('aria-selected', String(tab === 'skills'));
  }
}

if (editTagTabPromptsBtn) editTagTabPromptsBtn.addEventListener('click', () => switchEditTagTab('prompts'));
if (editTagTabSkillsBtn) editTagTabSkillsBtn.addEventListener('click', () => switchEditTagTab('skills'));

async function openEditTagModal(tag) {
  if (!modalEditTag || !editTagTitleEl || !editTagNameEl || !editTagListEl) return;
  editTagNameEl.value = tag;
  editTagTitleEl.textContent = `Edit assignments for "${tag}"`;
  const [prompts, skills] = await Promise.all([getPrompts(), getSkills()]);
  const promptsWithTag = prompts.filter((p) => (p.tags || []).includes(tag));
  const skillsWithTag = skills.filter((s) => (s.tags || []).includes(tag));
  if (promptsWithTag.length === 0 && skillsWithTag.length === 0) {
    showStatus(`No prompts or skills have the tag "${tag}".`);
    return;
  }

  function buildItemRow(item) {
    const label = document.createElement('label');
    label.className = 'edit-tag-prompt-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = true;
    cb.value = item.id;
    label.appendChild(cb);
    const title = document.createElement('span');
    title.className = 'edit-tag-prompt-title';
    title.textContent = (item.title || '').trim() || 'Untitled';
    label.appendChild(title);
    return label;
  }

  editTagListEl.innerHTML = '';
  promptsWithTag.forEach((p) => editTagListEl.appendChild(buildItemRow(p)));
  if (editTagPromptsEmptyEl) editTagPromptsEmptyEl.hidden = promptsWithTag.length > 0;

  if (editTagSkillsListEl) {
    editTagSkillsListEl.innerHTML = '';
    skillsWithTag.forEach((s) => editTagSkillsListEl.appendChild(buildItemRow(s)));
    if (editTagSkillsEmptyEl) editTagSkillsEmptyEl.hidden = skillsWithTag.length > 0;
  }

  switchEditTagTab(promptsWithTag.length > 0 ? 'prompts' : 'skills');
  modalEditTag.showModal();
}

function closeEditTagModal() {
  if (modalEditTag) modalEditTag.close();
}

editTagCancelBtn?.addEventListener('click', closeEditTagModal);
modalEditTag?.addEventListener('cancel', closeEditTagModal);
editTagSaveBtn?.addEventListener('click', async () => {
  const tag = editTagNameEl?.value?.trim();
  if (!tag) return;
  const keepPromptIds = new Set(
    Array.from(editTagListEl?.querySelectorAll('input[type="checkbox"]:checked') || []).map((el) => el.value)
  );
  const keepSkillIds = new Set(
    Array.from(editTagSkillsListEl?.querySelectorAll('input[type="checkbox"]:checked') || []).map((el) => el.value)
  );
  const [prompts, skills] = await Promise.all([getPrompts(), getSkills()]);
  const promptsToUpdate = prompts.filter((p) => (p.tags || []).includes(tag) && !keepPromptIds.has(p.id));
  const skillsToUpdate = skills.filter((s) => (s.tags || []).includes(tag) && !keepSkillIds.has(s.id));
  editTagSaveBtn.disabled = true;
  for (const p of promptsToUpdate) {
    await updatePrompt(p.id, { tags: (p.tags || []).filter((t) => t !== tag) });
  }
  for (const s of skillsToUpdate) {
    await updateSkill(s.id, { tags: (s.tags || []).filter((t) => t !== tag) });
  }
  editTagSaveBtn.disabled = false;
  closeEditTagModal();
  loadTagList();
  const total = promptsToUpdate.length + skillsToUpdate.length;
  if (total === 0) showStatus('No changes made.');
  else if (total === 1) showStatus('Tag removed from 1 item.');
  else showStatus(`Tag removed from ${total} items.`);
});

async function loadTagList() {
  if (!tagListEl || !tagListEmptyEl) return;
  const [tags, tagColors] = await Promise.all([getAllTags(), getTagColors()]);
  // Clear after await: concurrent callers (e.g. Add tag + storage.onChanged) must not interleave
  // clear-then-await from two runs, or both passes append and duplicate every row.
  tagListEl.innerHTML = '';
  if (tags.length === 0) {
    tagListEmptyEl.hidden = false;
    return;
  }
  tagListEmptyEl.hidden = true;
  const colorOptions = TAG_COLOR_PRESETS.map((c) => `<option value="${escapeAttr(c.value)}">${escapeHtml(c.name)}</option>`).join('');
  tags.forEach((tag) => {
    const currentColor = tagColors[tag] || DEFAULT_TAG_COLOR;
    const presetMatch = TAG_COLOR_PRESETS.find((c) => c.value === currentColor);
    const row = document.createElement('div');
    row.className = 'tag-list-item';
    row.setAttribute('role', 'listitem');
    row.innerHTML = `
      <div class="tag-list-item-left">
        <span class="tag-list-item-name">${escapeHtml(tag)}</span>
        <span class="tag-list-item-pill" style="background:${escapeAttr(currentColor)};color:#fff;"></span>
        <select class="tag-color-select input" data-tag="${escapeAttr(tag)}" aria-label="Colour for ${escapeAttr(tag)}">
          <option value="${escapeAttr(DEFAULT_TAG_COLOR)}" ${!presetMatch ? 'selected' : ''}>Default</option>
          ${colorOptions}
        </select>
      </div>
      <div class="tag-list-item-spacer" aria-hidden="true"></div>
      <div class="tag-list-item-actions">
        <button type="button" class="btn btn-pm-card btn-icon-only btn-tag-edit" data-tag="${escapeAttr(tag)}" title="Edit which prompts and skills have this tag" aria-label="Edit assignments">${listEditIconSvg}</button>
        <button type="button" class="btn btn-pm-card btn-icon-only btn-tag-rename" data-tag="${escapeAttr(tag)}" title="Rename tag" aria-label="Rename">${renameIconSvg}</button>
        <button type="button" class="btn btn-pm-card btn-icon-only btn-tag-remove btn-delete" data-tag="${escapeAttr(tag)}" title="Remove from all prompts and skills" aria-label="Remove from all">${deleteIconSvg}</button>
      </div>
    `;
    const select = row.querySelector('.tag-color-select');
    if (select) {
      select.value = presetMatch ? presetMatch.value : DEFAULT_TAG_COLOR;
      select.addEventListener('change', async () => {
        await setTagColor(tag, select.value);
        const pill = row.querySelector('.tag-list-item-pill');
        if (pill) pill.style.background = select.value;
      });
    }
    row.querySelector('.btn-tag-edit').addEventListener('click', (e) => {
      e.stopPropagation();
      openEditTagModal(tag);
    });
    row.querySelector('.btn-tag-rename').addEventListener('click', (e) => {
      e.stopPropagation();
      openRenameTagModal(tag);
    });
    row.querySelector('.btn-tag-remove').addEventListener('click', async (e) => {
      e.stopPropagation();
      const proceed = await showConfirmModal({
        title: 'Remove tag from all items?',
        message: `Remove tag "${tag}" from every prompt and skill that has it? This cannot be undone.`,
      });
      if (!proceed) return;
      const count = await removeTagFromAll(tag);
      showStatus(`Removed from ${count} prompt(s).`);
      loadTagList();
    });
    tagListEl.appendChild(row);
  });
}

function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getExportSelectCheckedCount() {
  if (!modalExportSelectListEl) return 0;
  return modalExportSelectListEl.querySelectorAll('.export-select-cb:checked').length;
}

function updateExportSelectCount() {
  if (!modalExportSelectCountEl || !modalExportSelectListEl) return;
  const total = modalExportSelectListEl.querySelectorAll('.export-select-cb').length;
  const n = getExportSelectCheckedCount();
  if (total === 0) {
    modalExportSelectCountEl.textContent = '';
    return;
  }
  const nounPlural = exportSelectKind === 'skills' ? 'skills' : 'prompts';
  modalExportSelectCountEl.textContent = `${n} of ${total} ${nounPlural} selected`;
}

function filterExportSelectRows() {
  if (!modalExportSelectListEl || !modalExportSelectSearchEl) return;
  const q = modalExportSelectSearchEl.value.trim().toLowerCase();
  modalExportSelectListEl.querySelectorAll('.export-select-row').forEach((row) => {
    const hay = row.getAttribute('data-search-text') || '';
    row.hidden = q.length > 0 && !hay.includes(q);
  });
}

function closeExportSelectModal() {
  modalExportSelect?.close();
}

/**
 * @param {'prompts' | 'skills'} kind
 */
async function openExportSelectModal(kind) {
  if (!modalExportSelect || !modalExportSelectListEl) return;
  exportSelectKind = kind;
  const items =
    kind === 'prompts' ? await getPrompts() : await getSkills();
  if (!Array.isArray(items) || items.length === 0) {
    if (kind === 'prompts') {
      showImportStatus('No prompts to export.', false);
    } else {
      showSkillImportStatus('No skills to export.', false);
    }
    return;
  }
  if (modalExportSelectTitleEl) {
    modalExportSelectTitleEl.textContent = kind === 'prompts' ? 'Export prompts' : 'Export skills';
  }
  if (modalExportSelectHintEl) {
    modalExportSelectHintEl.textContent =
      kind === 'prompts'
        ? 'Choose which prompts to include in the JSON file. Select all checks every row that matches the filter (clear the filter to include the whole library).'
        : 'Choose which skills to include in Skills.md. Select all checks every row that matches the filter (clear the filter to include the whole library).';
  }
  if (modalExportSelectSearchEl) modalExportSelectSearchEl.value = '';
  modalExportSelectListEl.innerHTML = '';
  const sorted = [...items].sort((a, b) =>
    String(a.title || '').localeCompare(String(b.title || ''), undefined, { sensitivity: 'base' })
  );
  sorted.forEach((item) => {
    const id = item.id;
    if (!id) return;
    const title = (item.title || 'Untitled').trim() || 'Untitled';
    const row = document.createElement('label');
    row.className = 'export-select-row';
    row.setAttribute('data-search-text', title.toLowerCase());
    row.innerHTML = `<input type="checkbox" class="export-select-cb" data-export-id="${escapeAttr(id)}" />
      <span class="export-select-row-title">${escapeHtml(title)}</span>`;
    modalExportSelectListEl.appendChild(row);
  });
  filterExportSelectRows();
  updateExportSelectCount();
  modalExportSelect.showModal();
}

function confirmExportSelection() {
  if (!modalExportSelectListEl || !exportSelectKind) return;
  const ids = new Set();
  modalExportSelectListEl.querySelectorAll('.export-select-cb:checked').forEach((cb) => {
    const id = cb.getAttribute('data-export-id');
    if (id) ids.add(id);
  });
  if (ids.size === 0) {
    if (exportSelectKind === 'prompts') {
      showImportStatus('Select at least one prompt to export.', false);
    } else {
      showSkillImportStatus('Select at least one skill to export.', false);
    }
    return;
  }
  void (async () => {
    const kind = exportSelectKind;
    try {
      if (kind === 'prompts') {
        const all = await getPrompts();
        const selected = all.filter((p) => p.id && ids.has(p.id));
        if (selected.length === 0) {
          showImportStatus('No matching prompts to export.', false);
          return;
        }
        const exportable = all.filter((p) => p.id);
        const exportType =
          exportable.length > 0 && ids.size === exportable.length && exportable.every((p) => ids.has(p.id))
            ? 'all'
            : 'selected';
        const blob = new Blob([JSON.stringify(selected, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai-codex-prompts-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        trackEvent(ANALYTICS_EVENTS.PROMPTS_EXPORTED, {
          count: selected.length,
          format: 'json',
          source: 'options',
          type: exportType,
        });
        showImportStatus('Export started. Save the file when prompted.');
      } else {
        const all = await getSkills();
        const selected = all.filter((s) => s.id && ids.has(s.id));
        if (selected.length === 0) {
          showSkillImportStatus('No matching skills to export.', false);
          return;
        }
        const exportable = all.filter((s) => s.id);
        const exportType =
          exportable.length > 0 && ids.size === exportable.length && exportable.every((s) => ids.has(s.id))
            ? 'all'
            : 'selected';
        const markdown = buildSkillsAttachment(selected);
        if (!markdown) {
          showSkillImportStatus('Nothing to export.', false);
          return;
        }
        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Skills.md';
        a.click();
        URL.revokeObjectURL(url);
        trackEvent(ANALYTICS_EVENTS.SKILLS_EXPORTED, {
          count: selected.length,
          format: 'markdown-file',
          source: 'options',
          type: exportType,
        });
        showSkillImportStatus(`Exported ${selected.length} skill(s) to Skills.md.`);
      }
      closeExportSelectModal();
    } catch (_) {
      if (kind === 'prompts') showImportStatus('Export failed.', false);
      else showSkillImportStatus('Skill export failed.', false);
    }
  })();
}

if (modalExportSelectListEl) {
  modalExportSelectListEl.addEventListener('change', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('export-select-cb')) {
      updateExportSelectCount();
    }
  });
}
if (modalExportSelectSearchEl) {
  modalExportSelectSearchEl.addEventListener('input', () => {
    filterExportSelectRows();
    updateExportSelectCount();
  });
}
if (modalExportSelectAllBtn && modalExportSelectListEl) {
  modalExportSelectAllBtn.addEventListener('click', () => {
    modalExportSelectListEl.querySelectorAll('.export-select-row:not([hidden]) .export-select-cb').forEach((cb) => {
      cb.checked = true;
    });
    updateExportSelectCount();
  });
}
if (modalExportSelectNoneBtn && modalExportSelectListEl) {
  modalExportSelectNoneBtn.addEventListener('click', () => {
    modalExportSelectListEl.querySelectorAll('.export-select-cb').forEach((cb) => {
      cb.checked = false;
    });
    updateExportSelectCount();
  });
}
if (modalExportSelectCancelBtn) {
  modalExportSelectCancelBtn.addEventListener('click', () => closeExportSelectModal());
}
if (modalExportSelectConfirmBtn) {
  modalExportSelectConfirmBtn.addEventListener('click', () => confirmExportSelection());
}
if (modalExportSelect) {
  modalExportSelect.addEventListener('close', () => {
    exportSelectKind = null;
    if (modalExportSelectSearchEl) modalExportSelectSearchEl.value = '';
    if (modalExportSelectListEl) modalExportSelectListEl.innerHTML = '';
    if (modalExportSelectCountEl) modalExportSelectCountEl.textContent = '';
  });
}

// Export (opens selection modal)
if (btnExport) btnExport.addEventListener('click', () => void openExportSelectModal('prompts'));

/** Normalize tags from imported prompt to string[]. */
function normalizeImportedTags(tags) {
  if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof tags === 'string') return parseTagsInput(tags);
  return [];
}

/** Collect tag names that appear in prompts but are not in existingTags. */
function collectMissingTags(prompts, existingTags) {
  const set = new Set(existingTags);
  const missing = new Set();
  for (const p of prompts) {
    for (const t of p.tags || []) if (t && !set.has(t)) missing.add(t);
  }
  return Array.from(missing);
}

/** If createTags is false, remove missingTags from every prompt's tags. */
function applyMissingTagChoice(prompts, missingTags, createTags) {
  if (createTags || !missingTags.length) return prompts;
  const missingSet = new Set(missingTags);
  return prompts.map((p) => ({
    ...p,
    tags: (p.tags || []).filter((t) => !missingSet.has(t)),
  }));
}

/**
 * Parse one CSV line. Handles quoted fields with commas.
 * @param {string} line
 * @returns {string[]}
 */
function parseCSVLine(line) {
  const out = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] === '"') {
      let end = i + 1;
      const parts = [];
      while (end < line.length) {
        const next = line.indexOf('"', end);
        if (next === -1) {
          parts.push(line.slice(end));
          end = line.length;
          break;
        }
        if (line[next + 1] === '"') {
          parts.push(line.slice(end, next + 1));
          end = next + 2;
        } else {
          parts.push(line.slice(end, next));
          end = next + 1;
          break;
        }
      }
      out.push(parts.join('').replace(/""/g, '"'));
      i = end;
      const comma = line.indexOf(',', i);
      if (comma === -1) break;
      i = comma + 1;
    } else {
      const comma = line.indexOf(',', i);
      if (comma === -1) {
        out.push(line.slice(i).trim());
        break;
      }
      out.push(line.slice(i, comma).trim());
      i = comma + 1;
    }
  }
  return out;
}

/**
 * Parse CSV text into a row matrix (non-empty lines only). Used for import with optional header row.
 * @param {string} text
 * @returns {string[][]}
 */
function parseCSVToMatrix(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((line) => line.trim().length > 0);
  if (lines.length === 0) return [];
  return lines.map(parseCSVLine).filter((row) => row.some((cell) => String(cell).trim() !== ''));
}

/**
 * Make column labels unique so mapping selects stay one-to-one with column indices.
 * @param {string[]} labels
 * @returns {string[]}
 */
function dedupeColumnLabels(labels) {
  const counts = {};
  return labels.map((label) => {
    const c = (counts[label] = (counts[label] || 0) + 1);
    if (c === 1) return label;
    return `${label} (${c})`;
  });
}

/**
 * Dropdown labels always come from the first row’s cell text (blank cells → Column n).
 * @param {string[][]} matrix
 * @param {boolean} firstRowIsHeader if true, first row is not imported as data
 * @returns {{ headers: string[], rows: string[][] }}
 */
function deriveGridFromMatrix(matrix, firstRowIsHeader) {
  if (!matrix.length) return { headers: [], rows: [] };
  const width = Math.max(...matrix.map((r) => r.length), 0);
  const pad = (row) =>
    Array.from({ length: width }, (_, colIdx) => {
      const v = row[colIdx];
      if (v === undefined || v === null) return '';
      return String(v);
    });
  const padded = matrix.map(pad);
  const firstRow = padded[0];
  const rawLabels = Array.from({ length: width }, (_, colIdx) => {
    const t = String(firstRow[colIdx] ?? '').trim();
    return t || `Column ${colIdx + 1}`;
  });
  const headers = dedupeColumnLabels(rawLabels);
  if (firstRowIsHeader) {
    return { headers, rows: padded.slice(1) };
  }
  return { headers, rows: padded };
}

/**
 * @param {string | undefined} description
 */
function normalizePromptDescriptionForMatch(description) {
  if (description === undefined || description === null) return '';
  return String(description).trim();
}

/**
 * @param {string | undefined} title
 */
function normalizePromptTitleForMatch(title) {
  return String(title ?? '').trim();
}

/**
 * Match when title and description both equal (trimmed); used for web spreadsheet import conflicts.
 * @param {Awaited<ReturnType<typeof getPrompts>>} list
 * @param {{ title?: string, description?: string }} draft
 */
function findPromptMatchByTitleDescription(list, draft) {
  const nt = normalizePromptTitleForMatch(draft.title);
  const nd = normalizePromptDescriptionForMatch(draft.description);
  return list.find(
    (p) =>
      normalizePromptTitleForMatch(p.title) === nt && normalizePromptDescriptionForMatch(p.description) === nd
  );
}

/**
 * @param {URL} u
 * @returns {boolean}
 */
function isMicrosoft365WorkbookUrl(u) {
  const h = u.hostname.toLowerCase();
  return (
    h.includes('sharepoint.com') ||
    h.includes('sharepoint.us') ||
    h.includes('sharepoint.de') ||
    h === '1drv.ms' ||
    h.endsWith('.1drv.ms') ||
    h.includes('onedrive.com') ||
    h.includes('onedrive.live.com')
  );
}

/**
 * @param {string} href
 * @param {(p: URLSearchParams) => void} mut
 * @returns {string}
 */
function mutateUrlSearch(href, mut) {
  const x = new URL(href);
  mut(x.searchParams);
  return x.href;
}

/**
 * Direct `.xlsx` URLs with cache-busting or viewer query strings often work only without `?…`.
 * SharePoint/OneDrive links keep their query (e.g. `d=`, `e=`).
 * @param {URL} u
 * @returns {string | null} origin + pathname only, or null if no change
 */
function stripQueryAfterXlsxPath(u) {
  if (!/\.xlsx$/i.test(u.pathname)) return null;
  if (!u.search) return null;
  if (isMicrosoft365WorkbookUrl(u)) return null;
  return `${u.origin}${u.pathname}`;
}

/**
 * Ordered list of URLs to try (SharePoint "open in browser" links often return HTML unless download params are set).
 * @param {string} raw
 * @returns {string[]}
 */
function buildSpreadsheetFetchCandidates(raw) {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Enter a spreadsheet URL.');
  }
  let href = trimmed;
  if (!/^https?:\/\//i.test(href)) {
    href = `https://${href}`;
  }
  let u;
  try {
    u = new URL(href);
  } catch {
    throw new Error('Invalid URL.');
  }

  const host = u.hostname.toLowerCase();

  if (host === 'docs.google.com' || host.endsWith('.docs.google.com')) {
    const m = u.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (m) {
      let exportUrl = `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=xlsx`;
      const gid = u.searchParams.get('gid');
      if (gid) exportUrl += `&gid=${encodeURIComponent(gid)}`;
      return [exportUrl];
    }
  }

  if (isMicrosoft365WorkbookUrl(u)) {
    const base = u.href;
    /** @type {string[]} */
    const list = [];
    const pushUnique = (hrefToAdd) => {
      if (hrefToAdd && !list.includes(hrefToAdd)) list.push(hrefToAdd);
    };

    // Prefer file binary: drop Excel-web viewer flag, request download (keeps sharing id params like d=, e=)
    pushUnique(
      mutateUrlSearch(base, (p) => {
        p.delete('web');
        p.set('download', '1');
      })
    );
    pushUnique(
      mutateUrlSearch(base, (p) => {
        p.set('download', '1');
      })
    );
    pushUnique(
      mutateUrlSearch(base, (p) => {
        const w = p.get('web');
        if (w === '1' || w === 'true') p.set('web', '0');
      })
    );

    const pathAndQuery = `${u.pathname}${u.search}`;
    const origin = u.origin;
    pushUnique(`${origin}/_layouts/15/download.aspx?SourceUrl=${encodeURIComponent(pathAndQuery)}`);
    pushUnique(`${origin}/_layouts/15/download.aspx?SourceUrl=${encodeURIComponent(base)}`);

    pushUnique(base);
    return list;
  }

  const generic = [];
  const pushGen = (h) => {
    if (h && !generic.includes(h)) generic.push(h);
  };

  const stripped = stripQueryAfterXlsxPath(u);
  if (stripped) {
    pushGen(stripped);
    const withDlStripped = mutateUrlSearch(stripped, (p) => {
      p.set('download', '1');
    });
    if (withDlStripped !== stripped) pushGen(withDlStripped);
  }

  const withDl = mutateUrlSearch(u.href, (p) => {
    p.set('download', '1');
  });
  if (withDl !== u.href) pushGen(withDl);
  pushGen(u.href);
  return generic;
}

/**
 * Unique `origin/*` patterns for optional host permission before extension fetch (options page).
 * @param {string} displayUrl
 * @returns {string[]}
 */
function collectOriginPatternsForWebXlsxFetch(displayUrl) {
  const candidates = buildSpreadsheetFetchCandidates(displayUrl);
  const set = new Set();
  for (const href of candidates) {
    try {
      const u = new URL(href);
      if (u.protocol === 'http:' || u.protocol === 'https:') set.add(`${u.origin}/*`);
    } catch {
      /* skip bad candidate */
    }
  }
  return Array.from(set);
}

/**
 * @param {ArrayBuffer} ab
 * @returns {boolean}
 */
function isLikelyOfficeOpenXmlOrXlsBuffer(ab) {
  if (ab.byteLength < 4) return false;
  const u8 = new Uint8Array(ab);
  // .xlsx / .docx are ZIP (PK\x03\x04 or empty zip)
  if (u8[0] === 0x50 && u8[1] === 0x4b) return true;
  // Legacy .xls OLE
  if (u8[0] === 0xd0 && u8[1] === 0xcf && u8[2] === 0x11 && u8[3] === 0xe0) return true;
  return false;
}

/**
 * @param {ArrayBuffer} arrayBuffer
 * @returns {string[][]}
 */
function parseXlsxArrayBufferToMatrix(arrayBuffer) {
  const XLSX = globalThis.XLSX;
  if (!XLSX || typeof XLSX.read !== 'function') {
    throw new Error('Spreadsheet parser failed to load. Reload the options page and try again.');
  }
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    return [];
  }
  const sheet = wb.Sheets[sheetName];
  /** @type {unknown[][]} */
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
  if (!matrix.length) {
    return [];
  }
  const width = Math.max(...matrix.map((row) => (Array.isArray(row) ? row.length : 0)), 0);
  const padRow = (row) => {
    const r = Array.isArray(row) ? row : [];
    return Array.from({ length: width }, (_, colIdx) => {
      const v = r[colIdx];
      if (v === undefined || v === null) return '';
      return String(v);
    });
  };
  return matrix.map(padRow).filter((row) => row.some((cell) => String(cell).trim() !== ''));
}

/**
 * @param {string} displayUrl
 * @returns {Promise<string[][]>}
 */
async function fetchWebSpreadsheetAsGrid(displayUrl) {
  const candidates = buildSpreadsheetFetchCandidates(displayUrl);
  /** @type {Error|null} */
  let lastErr = null;

  for (const fetchUrl of candidates) {
    try {
      const res = await fetch(fetchUrl, {
        credentials: 'include',
        cache: 'no-store',
        redirect: 'follow',
      });
      if (!res.ok) {
        lastErr = new Error(
          `Could not download file (HTTP ${res.status}). If this is SharePoint, stay signed in in this browser and try again, or use Download → copy link.`
        );
        continue;
      }
      const buf = await res.arrayBuffer();
      if (!isLikelyOfficeOpenXmlOrXlsBuffer(buf)) {
        lastErr = new Error(
          'The server returned a web page instead of an Excel file. For SharePoint, we tried download parameters automatically; if it still fails, use the file’s Download action and paste that link, or open the file in Excel desktop and share a download URL.'
        );
        continue;
      }
      try {
        return parseXlsxArrayBufferToMatrix(buf);
      } catch (parseErr) {
        lastErr =
          parseErr instanceof Error
            ? parseErr
            : new Error('Could not read the spreadsheet. The file may be corrupted or not in XLSX format.');
        continue;
      }
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
    }
  }

  throw (
    lastErr ||
    new Error(
      'Could not load the spreadsheet. For SharePoint links, ensure you are signed in in this browser and the link opens the file (or use a download link).'
    )
  );
}

/** 'local-csv' | 'web-xlsx' — set when opening the column-mapping modal. */
let csvImportSource = 'local-csv';

/** When the import modal is open: full row matrix from CSV or XLSX. */
let csvImportData = null;

/** Draft prompts waiting for conflict modal confirm (web XLSX import). */
let pendingWebImportConflictPrompts = null;

function getCsvImportDerivedHeadersRows() {
  if (!csvImportData?.matrix?.length) return { headers: [], rows: [] };
  const firstRowIsHeader = csvImportUseFirstRowAsHeaderEl?.checked !== false;
  return deriveGridFromMatrix(csvImportData.matrix, firstRowIsHeader);
}

/**
 * Repopulate column mapping selects from the current matrix + “use first row as header” setting.
 * @param {boolean} resetDefaults Use automatic column guesses (e.g. when opening the modal).
 */
function syncCsvImportColumnSelects(resetDefaults) {
  const { headers } = getCsvImportDerivedHeadersRows();
  const emptyOpt = '<option value="">— Don\'t map —</option>';
  const headerOpts = headers.map((h) => `<option value="${escapeAttr(h)}">${escapeHtml(h)}</option>`).join('');

  const prevTitle = csvMapTitleEl?.value ?? '';
  const prevDesc = csvMapDescriptionEl?.value ?? '';
  const prevContent = csvMapContentEl?.value ?? '';
  const prevTags = csvMapTagsEl?.value ?? '';

  const resolveVal = (prev, indexFallback) => {
    if (!resetDefaults && prev && headers.includes(prev)) return prev;
    return headers[indexFallback] ?? '';
  };

  if (csvMapTitleEl) {
    csvMapTitleEl.innerHTML = emptyOpt + headerOpts;
    csvMapTitleEl.value = resolveVal(prevTitle, 0);
  }
  if (csvMapDescriptionEl) {
    csvMapDescriptionEl.innerHTML = emptyOpt + headerOpts;
    csvMapDescriptionEl.value = resolveVal(prevDesc, 1);
  }
  if (csvMapContentEl) {
    csvMapContentEl.innerHTML = emptyOpt + headerOpts;
    const contentFallback = headers[2] ?? headers[1] ?? headers[0] ?? '';
    if (!resetDefaults && prevContent && headers.includes(prevContent)) {
      csvMapContentEl.value = prevContent;
    } else {
      csvMapContentEl.value = contentFallback;
    }
  }
  if (csvMapTagsEl) {
    csvMapTagsEl.innerHTML = emptyOpt + headerOpts;
    if (!resetDefaults && prevTags && headers.includes(prevTags)) {
      csvMapTagsEl.value = prevTags;
    } else {
      csvMapTagsEl.value = '';
    }
  }
  updateCsvImportPreview();
}

function updateCsvImportPreview() {
  if (!csvImportData || !csvMapTitleEl || !csvMapContentEl) return;
  const titleCol = csvMapTitleEl.value;
  const contentCol = csvMapContentEl.value;
  const descCol = csvMapDescriptionEl?.value || '';
  const tagsCol = csvMapTagsEl?.value || '';
  const { headers, rows } = getCsvImportDerivedHeadersRows();
  const titleIdx = headers.indexOf(titleCol);
  const contentIdx = headers.indexOf(contentCol);
  const validRows = rows.filter((row) => {
    const t = titleIdx >= 0 && row[titleIdx] !== undefined ? String(row[titleIdx]).trim() : '';
    const c = contentIdx >= 0 && row[contentIdx] !== undefined ? String(row[contentIdx]).trim() : '';
    return t !== '' || c !== '';
  });
  const count = validRows.length;
  if (csvImportCountEl) {
    csvImportCountEl.textContent = count === 0
      ? 'No valid prompts detected. Map Title and Prompt text columns.'
      : `Detected ${count} prompt${count === 1 ? '' : 's'}.`;
  }
  let example = '';
  if (count > 0 && csvImportExampleTextEl) {
    const row = validRows[0];
    const parts = [];
    if (titleCol && titleIdx >= 0) parts.push(`Title: ${(row[titleIdx] || '').toString().slice(0, 60)}${(row[titleIdx] || '').toString().length > 60 ? '…' : ''}`);
    const descIdx = headers.indexOf(descCol);
    if (descCol && descIdx >= 0) parts.push(`Description: ${(row[descIdx] || '').toString().slice(0, 40)}${(row[descIdx] || '').toString().length > 40 ? '…' : ''}`);
    if (contentCol && contentIdx >= 0) parts.push(`Prompt text: ${(row[contentIdx] || '').toString().slice(0, 80)}${(row[contentIdx] || '').toString().length > 80 ? '…' : ''}`);
    const tagsIdx = headers.indexOf(tagsCol);
    if (tagsCol && tagsIdx >= 0) parts.push(`Tags: ${(row[tagsIdx] || '').toString().slice(0, 40)}`);
    example = parts.join('\n');
  }
  if (csvImportExampleTextEl) csvImportExampleTextEl.textContent = example || '—';
  if (modalCsvImportConfirmBtn) modalCsvImportConfirmBtn.disabled = count === 0 || !titleCol || !contentCol;
}

/**
 * @param {string[][]} matrix All rows from the file (including header row when present).
 * @param {'local-csv' | 'web-xlsx'} source
 */
function openCsvImportModal(matrix, source = 'local-csv') {
  csvImportSource = source;
  csvImportData = { matrix };
  if (csvImportUseFirstRowAsHeaderEl) csvImportUseFirstRowAsHeaderEl.checked = true;
  syncCsvImportColumnSelects(true);
  const titleEl = document.getElementById('modal-csv-import-title');
  if (titleEl) {
    titleEl.textContent = source === 'web-xlsx' ? 'Import from spreadsheet' : 'Import from CSV';
  }
  if (csvImportHintEl) {
    csvImportHintEl.textContent =
      source === 'web-xlsx'
        ? 'Map your spreadsheet columns to prompt fields. Title and Prompt text are required.'
        : 'Map your CSV columns to prompt fields. Title and Prompt text are required.';
  }
  modalCsvImport?.showModal();
}

function closeCsvImportModal() {
  modalCsvImport?.close();
  csvImportData = null;
  if (csvImportUseFirstRowAsHeaderEl) csvImportUseFirstRowAsHeaderEl.checked = true;
}

function buildPromptsFromCsvMapping() {
  if (!csvImportData) return [];
  const { headers, rows } = getCsvImportDerivedHeadersRows();
  const titleIdx = headers.indexOf(csvMapTitleEl?.value || '');
  const contentIdx = headers.indexOf(csvMapContentEl?.value || '');
  const descIdx = csvMapDescriptionEl?.value ? headers.indexOf(csvMapDescriptionEl.value) : -1;
  const tagsIdx = csvMapTagsEl?.value ? headers.indexOf(csvMapTagsEl.value) : -1;
  const now = Date.now();
  return rows
    .map((row) => {
      const title = titleIdx >= 0 && row[titleIdx] !== undefined ? String(row[titleIdx]).trim() : '';
      const content = contentIdx >= 0 && row[contentIdx] !== undefined ? String(row[contentIdx]).trim() : '';
      if (!title && !content) return null;
      const description = descIdx >= 0 && row[descIdx] !== undefined ? String(row[descIdx]).trim() : '';
      let tags = [];
      if (tagsIdx >= 0 && row[tagsIdx] !== undefined) {
        const raw = String(row[tagsIdx]).trim();
        tags = parseTagsInput(raw);
      }
      return {
        id: `import-${now}-${Math.random().toString(36).slice(2)}`,
        title: title || 'Untitled',
        content: content || '',
        description: description || undefined,
        tags,
        source: 'custom',
        createdAt: now,
        updatedAt: now,
      };
    })
    .filter(Boolean);
}

/**
 * @param {Awaited<ReturnType<typeof buildPromptsFromCsvMapping>>} prompts
 */
async function runLocalCsvImportPrompts(prompts) {
  const existingTags = await getAllTags();
  const missingTags = collectMissingTags(prompts, existingTags);
  let promptsToSet = prompts;
  if (missingTags.length > 0) {
    const createTags = await showConfirmModal({
      title: 'Create tags?',
      message: `These tags from the CSV don't exist yet: ${missingTags.slice(0, 10).join(', ')}${missingTags.length > 10 ? ' …' : ''}. Create them?`,
    });
    if (createTags) {
      for (const tag of missingTags) await setTagColor(tag, DEFAULT_TAG_COLOR);
    }
    promptsToSet = applyMissingTagChoice(prompts, missingTags, createTags);
  }
  const current = await getPrompts();
  await setPrompts([...current, ...promptsToSet]);
  trackEvent(ANALYTICS_EVENTS.PROMPTS_IMPORTED, { count: promptsToSet.length, format: 'csv', source: 'options' });
  for (const _ of promptsToSet) {
    trackEvent(ANALYTICS_EVENTS.PROMPT_ADDED, { type: 'import', source: 'options', surface: 'extended' });
  }
  showImportStatus(`Imported ${promptsToSet.length} prompt(s) from CSV.`);
  await loadPromptManagementList();
}

/**
 * @param {Awaited<ReturnType<typeof buildPromptsFromCsvMapping>>} prompts
 * @param {Map<number, string>} conflictChoices row index → overwrite | skip | add
 */
async function executeWebImportWithChoices(prompts, conflictChoices) {
  /** @type {{ kind: 'skip' | 'overwrite' | 'add', draft: (typeof prompts)[0] }[]} */
  const actions = [];
  for (let i = 0; i < prompts.length; i++) {
    const draft = prompts[i];
    const choice = conflictChoices.get(i);
    if (!choice) {
      actions.push({ kind: 'add', draft });
    } else if (choice === 'skip') {
      actions.push({ kind: 'skip', draft });
    } else if (choice === 'overwrite') {
      actions.push({ kind: 'overwrite', draft });
    } else {
      actions.push({ kind: 'add', draft });
    }
  }

  const activeIndices = [];
  for (let i = 0; i < actions.length; i++) {
    if (actions[i].kind !== 'skip') activeIndices.push(i);
  }
  if (activeIndices.length === 0) {
    showImportStatus('No prompts imported (all rows skipped).');
    return;
  }

  const activeDrafts = activeIndices.map((ix) => actions[ix].draft);
  const existingTags = await getAllTags();
  const missingTags = collectMissingTags(activeDrafts, existingTags);
  let taggedActive = activeDrafts;
  if (missingTags.length > 0) {
    const createTags = await showConfirmModal({
      title: 'Create tags?',
      message: `These tags from the import don't exist yet: ${missingTags.slice(0, 10).join(', ')}${missingTags.length > 10 ? ' …' : ''}. Create them?`,
    });
    if (createTags) {
      for (const tag of missingTags) await setTagColor(tag, DEFAULT_TAG_COLOR);
    }
    taggedActive = applyMissingTagChoice(activeDrafts, missingTags, createTags);
  }

  const draftAtActionIndex = (actionIndex) => taggedActive[activeIndices.indexOf(actionIndex)];

  let library = await getPrompts();
  let newPromptsAddedCount = 0;
  for (let i = 0; i < actions.length; i++) {
    if (actions[i].kind !== 'overwrite') continue;
    const d = draftAtActionIndex(i);
    const match = findPromptMatchByTitleDescription(library, actions[i].draft);
    if (match) {
      await updatePrompt(match.id, {
        title: d.title,
        content: d.content,
        description: d.description,
        tags: d.tags,
      });
      library = await getPrompts();
    } else {
      const np = createPrompt({
        title: d.title,
        content: d.content,
        description: d.description,
        tags: d.tags,
        source: 'custom',
      });
      library = [...library, np];
      await setPrompts(library);
      newPromptsAddedCount += 1;
    }
  }

  const toAppend = [];
  for (let i = 0; i < actions.length; i++) {
    if (actions[i].kind !== 'add') continue;
    const d = draftAtActionIndex(i);
    toAppend.push(
      createPrompt({
        title: d.title,
        content: d.content,
        description: d.description,
        tags: d.tags,
        source: 'custom',
      })
    );
  }
  newPromptsAddedCount += toAppend.length;
  if (toAppend.length > 0) {
    library = await getPrompts();
    await setPrompts([...library, ...toAppend]);
  }

  const importedCount = activeIndices.length;
  trackEvent(ANALYTICS_EVENTS.PROMPTS_IMPORTED, { count: importedCount, format: 'xlsx-web', source: 'options' });
  for (let j = 0; j < newPromptsAddedCount; j++) {
    trackEvent(ANALYTICS_EVENTS.PROMPT_ADDED, { type: 'import', source: 'options', surface: 'extended' });
  }
  showImportStatus(`Imported ${importedCount} prompt row(s) from web spreadsheet.`);
  await loadPromptManagementList();
}

/**
 * @param {Awaited<ReturnType<typeof buildPromptsFromCsvMapping>>} prompts
 * @param {Awaited<ReturnType<typeof getPrompts>>} libraryPrompts
 */
function openImportConflictsModal(prompts, libraryPrompts) {
  pendingWebImportConflictPrompts = prompts;
  const conflicts = [];
  prompts.forEach((draft, rowIndex) => {
    const existing = findPromptMatchByTitleDescription(libraryPrompts, draft);
    if (existing) conflicts.push({ rowIndex, draft, existing });
  });

  if (importConflictsSummaryEl) {
    const newCount = prompts.length - conflicts.length;
    importConflictsSummaryEl.textContent = `${prompts.length} row(s) in the file. ${newCount} will be added as new prompts. ${conflicts.length} row(s) match an existing prompt (same title and description). For each match, choose whether to overwrite prompt text and tags, skip the row, or add as a separate prompt.`;
  }

  if (importConflictsBulkRow) importConflictsBulkRow.hidden = conflicts.length <= 1;
  if (importConflictsBulkAction) importConflictsBulkAction.value = 'overwrite';

  if (importConflictsTbody) {
    importConflictsTbody.innerHTML = '';
    const trunc = (s, n) => {
      const t = String(s ?? '');
      return t.length <= n ? t : `${t.slice(0, n)}…`;
    };
    conflicts.forEach(({ rowIndex, draft }) => {
      const tr = document.createElement('tr');
      const titleCell = document.createElement('td');
      titleCell.className = 'import-conflicts-cell-truncate';
      titleCell.textContent = trunc(draft.title, 120);
      const descCell = document.createElement('td');
      descCell.className = 'import-conflicts-cell-truncate';
      descCell.textContent = trunc(draft.description ?? '', 120);
      const actCell = document.createElement('td');
      const sel = document.createElement('select');
      sel.className = 'input import-conflict-action';
      sel.dataset.rowIndex = String(rowIndex);
      [['overwrite', 'Overwrite existing'], ['skip', 'Skip'], ['add', 'Add as new']].forEach(([val, label]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        sel.appendChild(opt);
      });
      actCell.appendChild(sel);
      tr.appendChild(titleCell);
      tr.appendChild(descCell);
      tr.appendChild(actCell);
      importConflictsTbody.appendChild(tr);
    });
  }

  modalImportConflicts?.showModal();
}

/**
 * @param {Awaited<ReturnType<typeof buildPromptsFromCsvMapping>>} prompts
 */
async function runWebImportAfterMapping(prompts) {
  const library = await getPrompts();
  const anyConflict = prompts.some((d) => findPromptMatchByTitleDescription(library, d));
  if (!anyConflict) {
    await executeWebImportWithChoices(prompts, new Map());
    return;
  }
  openImportConflictsModal(prompts, library);
}

function addCsvMapPreviewListeners(el) {
  if (!el) return;
  el.addEventListener('change', updateCsvImportPreview);
  el.addEventListener('input', updateCsvImportPreview);
}
addCsvMapPreviewListeners(csvMapTitleEl);
addCsvMapPreviewListeners(csvMapContentEl);
addCsvMapPreviewListeners(csvMapDescriptionEl);
addCsvMapPreviewListeners(csvMapTagsEl);
if (csvImportUseFirstRowAsHeaderEl) {
  csvImportUseFirstRowAsHeaderEl.addEventListener('change', () => syncCsvImportColumnSelects(false));
}
if (modalCsvImportCancelBtn) modalCsvImportCancelBtn.addEventListener('click', closeCsvImportModal);
if (modalCsvImport) modalCsvImport.addEventListener('cancel', closeCsvImportModal);
if (modalCsvImportConfirmBtn) {
  modalCsvImportConfirmBtn.addEventListener('click', async () => {
    const prompts = buildPromptsFromCsvMapping();
    if (prompts.length === 0) return;
    const source = csvImportSource;
    closeCsvImportModal();
    if (source === 'web-xlsx') {
      await runWebImportAfterMapping(prompts);
    } else {
      await runLocalCsvImportPrompts(prompts);
    }
  });
}

if (importConflictsBulkAction && importConflictsTbody) {
  importConflictsBulkAction.addEventListener('change', () => {
    const v = importConflictsBulkAction.value;
    importConflictsTbody.querySelectorAll('select.import-conflict-action').forEach((sel) => {
      sel.value = v;
    });
  });
}

if (modalImportConflictsConfirm) {
  modalImportConflictsConfirm.addEventListener('click', async () => {
    if (!pendingWebImportConflictPrompts) return;
    const prompts = pendingWebImportConflictPrompts;
    pendingWebImportConflictPrompts = null;
    /** @type {Map<number, string>} */
    const choices = new Map();
    importConflictsTbody?.querySelectorAll('select.import-conflict-action').forEach((sel) => {
      const ri = Number(sel.dataset.rowIndex);
      if (!Number.isNaN(ri)) choices.set(ri, sel.value);
    });
    modalImportConflicts?.close();
    await executeWebImportWithChoices(prompts, choices);
  });
}

if (modalImportConflictsCancel) {
  modalImportConflictsCancel.addEventListener('click', () => {
    pendingWebImportConflictPrompts = null;
    modalImportConflicts?.close();
  });
}

if (modalImportConflicts) {
  modalImportConflicts.addEventListener('cancel', () => {
    pendingWebImportConflictPrompts = null;
  });
}

function showWebXlsxError(message) {
  if (webXlsxErrorEl) {
    webXlsxErrorEl.textContent = message;
    webXlsxErrorEl.hidden = false;
  }
}

function hideWebXlsxError() {
  if (webXlsxErrorEl) {
    webXlsxErrorEl.hidden = true;
    webXlsxErrorEl.textContent = '';
  }
}

if (btnPromptImport && modalPromptImportSource) {
  btnPromptImport.addEventListener('click', () => {
    hideWebXlsxError();
    modalPromptImportSource.showModal();
  });
}

if (modalPromptImportSourceCancel) {
  modalPromptImportSourceCancel.addEventListener('click', () => modalPromptImportSource?.close());
}

if (btnImportLocalFile && inputImport) {
  btnImportLocalFile.addEventListener('click', () => {
    modalPromptImportSource?.close();
    hideWebXlsxError();
    inputImport.click();
  });
}

if (btnImportWebXlsx && modalWebXlsxImport) {
  btnImportWebXlsx.addEventListener('click', () => {
    modalPromptImportSource?.close();
    hideWebXlsxError();
    if (webXlsxUrlEl) webXlsxUrlEl.value = '';
    modalWebXlsxImport.showModal();
  });
}

if (modalWebXlsxBack) {
  modalWebXlsxBack.addEventListener('click', () => {
    modalWebXlsxImport?.close();
    hideWebXlsxError();
    modalPromptImportSource?.showModal();
  });
}

if (modalWebXlsxCancel) {
  modalWebXlsxCancel.addEventListener('click', () => {
    modalWebXlsxImport?.close();
    hideWebXlsxError();
  });
}

if (modalWebXlsxLoad && webXlsxUrlEl) {
  modalWebXlsxLoad.addEventListener('click', () => {
    hideWebXlsxError();
    const url = webXlsxUrlEl.value.trim();
    if (!url) {
      showWebXlsxError('Enter a URL to the spreadsheet.');
      return;
    }
    /** @type {string[]} */
    let originPatterns;
    try {
      originPatterns = collectOriginPatternsForWebXlsxFetch(url);
    } catch (err) {
      showWebXlsxError(err instanceof Error ? err.message : 'Invalid URL.');
      return;
    }
    const runLoad = async () => {
      modalWebXlsxLoad.disabled = true;
      try {
        const matrix = await fetchWebSpreadsheetAsGrid(url);
        if (matrix.length === 0) {
          showWebXlsxError('The file has no rows to import.');
          return;
        }
        modalWebXlsxImport?.close();
        openCsvImportModal(matrix, 'web-xlsx');
      } catch (err) {
        showWebXlsxError(err instanceof Error ? err.message : 'Could not load spreadsheet.');
      } finally {
        modalWebXlsxLoad.disabled = false;
      }
    };
    if (originPatterns.length === 0) {
      void runLoad();
      return;
    }
    chrome.permissions.request({ origins: originPatterns }, () => {
      void chrome.runtime.lastError;
      void runLoad();
    });
  });
}

if (modalWebXlsxImport) {
  modalWebXlsxImport.addEventListener('cancel', hideWebXlsxError);
}

// Import
if (inputImport) inputImport.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const isCsv = file.name.toLowerCase().endsWith('.csv') || (file.type && file.type.toLowerCase().includes('csv'));
  if (isCsv) {
    try {
      const text = await file.text();
      const matrix = parseCSVToMatrix(text);
      if (matrix.length === 0) {
        showImportStatus('CSV file has no rows to import.', false);
        return;
      }
      openCsvImportModal(matrix, 'local-csv');
    } catch (err) {
      showImportStatus('Could not read or parse CSV file.', false);
    }
    return;
  }
  try {
    const currentPrompts = await getPrompts();
    const existingIds = new Set(currentPrompts.map((p) => p.id));
    const existingTags = await getAllTags();
    const text = await file.text();
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : [];
    const normalized = list.map((p) => {
      const id = typeof p.id === 'string' ? p.id : `import-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      return {
        id,
        title: String(p.title ?? '').trim() || 'Untitled',
        content: String(p.content ?? '').trim(),
        description: p.description !== undefined ? String(p.description).trim() : undefined,
        tags: normalizeImportedTags(p.tags),
        source: p.source === 'custom' || p.source === 'powerapp' ? p.source : 'custom',
        createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
        updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
      };
    });
    const matchingCount = normalized.filter((p) => existingIds.has(p.id)).length;
    if (matchingCount > 0) {
      const proceed = await showConfirmModal({
        title: 'AI Codex',
        message: `${matchingCount} of the ${normalized.length} imported prompt(s) have the same ID as prompts already in your library. Importing will replace your current library and update those. Do you want to continue?`,
      });
      if (!proceed) {
        showImportStatus('Import cancelled.');
        return;
      }
    }
    const missingTags = collectMissingTags(normalized, existingTags);
    let promptsToSet = normalized;
    if (missingTags.length > 0) {
      const createTags = await showConfirmModal({
        title: 'AI Codex',
        message: `The following tags from the import don't exist in your library: ${missingTags.slice(0, 10).join(', ')}${missingTags.length > 10 ? ' …' : ''}.\n\nCreate these tags? (Choose Cancel to import prompts without these tags.)`,
      });
      if (createTags) {
        for (const tag of missingTags) await setTagColor(tag, DEFAULT_TAG_COLOR);
      }
      promptsToSet = applyMissingTagChoice(normalized, missingTags, createTags);
    }
    await setPrompts(promptsToSet);
    trackEvent(ANALYTICS_EVENTS.PROMPTS_IMPORTED, { count: promptsToSet.length, format: 'json', source: 'options' });
    for (const _ of promptsToSet) {
      trackEvent(ANALYTICS_EVENTS.PROMPT_ADDED, { type: 'import', source: 'options', surface: 'extended' });
    }
    let message = `Imported ${normalized.length} prompt(s). Your library was replaced.`;
    if (matchingCount > 0) {
      message = `Imported ${normalized.length} prompt(s). ${matchingCount} had matching IDs and were updated.`;
    }
    showImportStatus(message);
    await loadPromptManagementList();
  } catch (err) {
    showImportStatus('Import failed: invalid file or JSON.', false);
  }
});

// Full backup export
const FULL_BACKUP_VERSION = 1;
if (btnBackupExport) btnBackupExport.addEventListener('click', async () => {
  try {
    const [prompts, skills, tagColors, sharePointListConfigs, sharePointActiveListIds, popupSettings, themePreset, theme, customThemeLight, customThemeDark, customHeaderEnabled, customHeaderPrefix, customHeaderStyle, sharePointMenuFeatures, floatingMenuUrls, floatingMenuEnabled, floatingMenuPosition, floatingMenuDisplay, contextMenuEnabled, contextMenuUsePromptEnabled, contextMenuCopyPromptEnabled, contextMenuAddPromptEnabled, contextMenuUseSkillEnabled, contextMenuCopySkillEnabled, contextMenuAddSkillEnabled, contextMenuBroadSiteAccess, optionsVisibleTabs, defaultFormBehaviors, promptFavourites, skillFavourites, shortcutSlots, chatProviders, skillProviders, floatingMenuProviderIds, variableUsageMode, variablePlaceholderMode, variablePlaceholderCustomText, skillsEnabled] = await Promise.all([
      getPrompts(),
      getSkills(),
      getTagColors(),
      getSharePointListConfigs(),
      getSharePointActiveListIds(),
      getPopupSettings(),
      getThemePreset(),
      getTheme(),
      getCustomThemeLight(),
      getCustomThemeDark(),
      getCustomHeaderEnabled(),
      getCustomHeaderPrefix(),
      getCustomHeaderStyle(),
      getSharePointMenuFeatures(),
      getFloatingMenuUrls(),
      getFloatingMenuEnabled(),
      getFloatingMenuPosition(),
      getFloatingMenuDisplaySettings(),
      getContextMenuEnabled(),
      getContextMenuUsePromptEnabled(),
      getContextMenuCopyPromptEnabled(),
      getContextMenuAddPromptEnabled(),
      getContextMenuUseSkillEnabled(),
      getContextMenuCopySkillEnabled(),
      getContextMenuAddSkillEnabled(),
      getContextMenuBroadSiteAccess(),
      getOptionsVisibleTabs(),
      getDefaultFormBehaviors(),
      getFavourites(),
      getSkillFavourites(),
      getShortcutSlots(),
      getProviders(),
      getSkillProviders(),
      getFloatingMenuProviderIds(),
      getVariableUsageMode(),
      getVariablePlaceholderMode(),
      getVariablePlaceholderCustomText(),
      getSkillsEnabled(),
    ]);
    const listUrls = collectAllListUrlPatterns(sharePointListConfigs);
    const columnMap =
      sharePointListConfigs[0]?.columnMap && typeof sharePointListConfigs[0].columnMap === 'object'
        ? sharePointListConfigs[0].columnMap
        : DEFAULT_COLUMN_MAP;
    // Backup omits legacy analyticsVisitorId (tracking disabled).
    const backup = {
      version: FULL_BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      prompts,
      skills,
      tagColors,
      settings: {
        sharePointListConfigs,
        listUrls,
        columnMap,
        popupSettings,
        themePreset,
        theme,
        customThemeLight,
        customThemeDark,
        customHeaderEnabled,
        customHeaderPrefix,
        customHeaderStyle,
        sharePointMenuFeatures,
        sharePointEnabled: sharePointMenuFeatures.length > 0,
        sharePointActiveListIds,
        floatingMenuUrls,
        floatingMenuEnabled,
        floatingMenuPosition,
        floatingMenuDisplay,
        contextMenuEnabled,
        contextMenuUsePromptEnabled,
        contextMenuCopyPromptEnabled,
        contextMenuAddPromptEnabled,
        contextMenuUseSkillEnabled,
        contextMenuCopySkillEnabled,
        contextMenuAddSkillEnabled,
        contextMenuBroadSiteAccess,
        optionsVisibleTabs,
        defaultFormBehaviors,
        promptFavourites,
        skillFavourites,
        shortcutSlots: shortcutSlots && typeof shortcutSlots === 'object' ? shortcutSlots : undefined,
        chatProviders: Array.isArray(chatProviders) ? chatProviders : undefined,
        skillProviders: Array.isArray(skillProviders) ? skillProviders : undefined,
        floatingMenuProviderIds: Array.isArray(floatingMenuProviderIds) ? floatingMenuProviderIds : undefined,
        variableUsageMode,
        variablePlaceholderMode,
        variablePlaceholderCustomText,
        skillsEnabled,
      },
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-codex-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showBackupStatus('Full backup export started. Save the file when prompted.');
  } catch (err) {
    showBackupStatus('Export failed.', false);
  }
});

// Full backup import
if (inputBackupImport) inputBackupImport.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const isFullBackup = data && typeof data === 'object' && Array.isArray(data.prompts);
    const promptsToImport = isFullBackup ? data.prompts : Array.isArray(data) ? data : [];
    const skillsToImport = isFullBackup && Array.isArray(data.skills) ? data.skills : [];

    const confirmRestore = await showConfirmModal({
      title: 'Restore from backup?',
      message: `This will replace your current prompts${skillsToImport.length ? ', skills,' : ''} and settings. Do you want to continue?`,
    });
    if (!confirmRestore) {
      showBackupStatus('Restore cancelled.');
      return;
    }

    const existingTags = await getAllTags();

    const normalized = promptsToImport.map((p) => ({
      id: typeof p.id === 'string' ? p.id : `import-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: String(p.title ?? '').trim() || 'Untitled',
      content: String(p.content ?? '').trim(),
      description: p.description !== undefined ? String(p.description).trim() : undefined,
      tags: normalizeImportedTags(p.tags),
      skillIds: Array.isArray(p.skillIds) ? p.skillIds.filter((id) => typeof id === 'string') : [],
      source: p.source === 'custom' || p.source === 'powerapp' ? p.source : 'custom',
      createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
      lastCopiedAt: typeof p.lastCopiedAt === 'number' ? p.lastCopiedAt : undefined,
      versionHistory: Array.isArray(p.versionHistory) ? p.versionHistory : [],
    }));

    const missingTags = collectMissingTags(normalized, existingTags);
    let createTags = true;
    if (missingTags.length > 0) {
      createTags = await showConfirmModal({
        title: 'Tags in backup',
        message: `These tags from the backup don't exist in your library: ${missingTags.slice(0, 10).join(', ')}${missingTags.length > 10 ? ' …' : ''}.\n\nClick OK to create them and restore, or Cancel to restore without adding these tags.`,
      });
      if (createTags) {
        for (const tag of missingTags) await setTagColor(tag, DEFAULT_TAG_COLOR);
      }
    }
    const finalPrompts = applyMissingTagChoice(normalized, missingTags, createTags);
    await setPrompts(finalPrompts);
    if (isFullBackup) {
      const normalizedSkills = skillsToImport.map((skill) => ({
        id: typeof skill.id === 'string' ? skill.id : `skill-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        title: String(skill.title ?? '').trim() || 'Untitled skill',
        content: String(skill.content ?? '').trim(),
        description: skill.description !== undefined ? String(skill.description).trim() : undefined,
        tags: normalizeImportedTags(skill.tags),
        source: skill.source === 'markdown-file' ? 'markdown-file' : 'custom',
        createdAt: typeof skill.createdAt === 'number' ? skill.createdAt : Date.now(),
        updatedAt: typeof skill.updatedAt === 'number' ? skill.updatedAt : Date.now(),
        metadata: skill.metadata && typeof skill.metadata === 'object' ? { ...skill.metadata } : undefined,
        versionHistory: Array.isArray(skill.versionHistory) ? skill.versionHistory : [],
      }));
      await setSkills(normalizedSkills);
    }

    if (isFullBackup && data.tagColors && typeof data.tagColors === 'object') {
      const merged = { ...(await getTagColors()), ...data.tagColors };
      await setTagColors(merged);
    }
    if (isFullBackup && data.settings && typeof data.settings === 'object') {
      const s = data.settings;
      // Do not restore legacy analyticsVisitorId (tracking disabled).
      if (Array.isArray(s.sharePointListConfigs) && s.sharePointListConfigs.length > 0) {
        await setSharePointListConfigs(s.sharePointListConfigs);
      } else if (Array.isArray(s.listUrls) || (s.columnMap && typeof s.columnMap === 'object')) {
        await setSharePointListConfigs([
          {
            id: 'default',
            name: 'Default',
            patterns: Array.isArray(s.listUrls) ? s.listUrls.filter((u) => typeof u === 'string') : [],
            columnMap: {
              title: typeof s.columnMap?.title === 'string' ? s.columnMap.title : DEFAULT_COLUMN_MAP.title,
              description:
                typeof s.columnMap?.description === 'string'
                  ? s.columnMap.description
                  : DEFAULT_COLUMN_MAP.description ?? '',
              content: typeof s.columnMap?.content === 'string' ? s.columnMap.content : DEFAULT_COLUMN_MAP.content,
              tagFields: Array.isArray(s.columnMap?.tagFields)
                ? s.columnMap.tagFields.filter((t) => typeof t === 'string')
                : [],
            },
          },
        ]);
      }
      if (s.popupSettings && typeof s.popupSettings === 'object') {
        const dv = s.popupSettings.defaultView;
        const defaultView =
          dv === 'favourites' || dv === 'skills' || dv === 'skillFavourites' ? dv : 'all';
        await setPopupSettings({
          pageSize: s.popupSettings.pageSize ?? DEFAULT_POPUP_PAGE_SIZE,
          viewMode: s.popupSettings.viewMode ?? DEFAULT_POPUP_VIEW_MODE,
          useCustomIcon: typeof s.popupSettings.useCustomIcon === 'boolean' ? s.popupSettings.useCustomIcon : DEFAULT_POPUP_USE_CUSTOM_ICON,
          defaultView,
        });
      }
      if (THEME_OPTIONS.includes(s.theme)) await setTheme(s.theme);
      if (THEME_PRESET_OPTIONS.includes(s.themePreset)) await setThemePreset(s.themePreset);
      if (s.customThemeLight && typeof s.customThemeLight === 'object') await setCustomThemeLight(s.customThemeLight);
      if (s.customThemeDark && typeof s.customThemeDark === 'object') await setCustomThemeDark(s.customThemeDark);
      if (typeof s.customHeaderEnabled === 'boolean') await setCustomHeaderEnabled(s.customHeaderEnabled);
      if (typeof s.customHeaderPrefix === 'string') await setCustomHeaderPrefix(s.customHeaderPrefix);
      if (s.customHeaderStyle === 'full' || s.customHeaderStyle === 'prefix') await setCustomHeaderStyle(s.customHeaderStyle);
      if (Array.isArray(s.sharePointMenuFeatures)) {
        await setSharePointMenuFeatures(s.sharePointMenuFeatures);
      } else if (typeof s.sharePointEnabled === 'boolean') {
        await setSharePointEnabled(s.sharePointEnabled);
      }
      if (Object.prototype.hasOwnProperty.call(s, 'sharePointActiveListIds')) {
        if (s.sharePointActiveListIds === null) await setSharePointActiveListIds([]);
        else if (Array.isArray(s.sharePointActiveListIds)) await setSharePointActiveListIds(s.sharePointActiveListIds);
      }
      if (s.mode === 'dev' || s.mode === 'default') await setMode(s.mode);
      if (Array.isArray(s.floatingMenuUrls)) await setFloatingMenuUrls(s.floatingMenuUrls);
      if (
        s.floatingMenuPosition &&
        typeof s.floatingMenuPosition.right === 'number' &&
        typeof s.floatingMenuPosition.bottom === 'number'
      ) {
        await setFloatingMenuPosition(s.floatingMenuPosition);
      }
      if (Array.isArray(s.chatProviders)) await setProviders(s.chatProviders);
      if (Array.isArray(s.skillProviders)) await setSkillProviders(s.skillProviders);
      if (Array.isArray(s.floatingMenuProviderIds)) {
        await setFloatingMenuProviderIds(s.floatingMenuProviderIds);
        if (Array.isArray(s.chatProviders)) {
          const idSet = new Set(s.floatingMenuProviderIds);
          const urls = [];
          s.chatProviders.forEach((p) => { if (p && idSet.has(p.id) && Array.isArray(p.patterns)) p.patterns.forEach((pat) => urls.push(pat)); });
          if (urls.length) await setFloatingMenuUrls(urls);
        }
      }
      if (s.floatingMenuDisplay && typeof s.floatingMenuDisplay === 'object') {
        await setFloatingMenuDisplaySettings({
          pageSize: s.floatingMenuDisplay.pageSize ?? DEFAULT_FLOATING_MENU_PAGE_SIZE,
          viewMode: s.floatingMenuDisplay.viewMode ?? DEFAULT_FLOATING_MENU_VIEW_MODE,
          showToolbar: typeof s.floatingMenuDisplay.showToolbar === 'boolean' ? s.floatingMenuDisplay.showToolbar : DEFAULT_FLOATING_MENU_TOOLBAR_ENABLED,
          toolbarAdd: typeof s.floatingMenuDisplay.toolbarAdd === 'boolean' ? s.floatingMenuDisplay.toolbarAdd : true,
          toolbarSearch: typeof s.floatingMenuDisplay.toolbarSearch === 'boolean' ? s.floatingMenuDisplay.toolbarSearch : true,
          toolbarSettings: typeof s.floatingMenuDisplay.toolbarSettings === 'boolean' ? s.floatingMenuDisplay.toolbarSettings : true,
          fabIconEnabled: typeof s.floatingMenuDisplay.fabIconEnabled === 'boolean' ? s.floatingMenuDisplay.fabIconEnabled : true,
          useProviderIcon: typeof s.floatingMenuDisplay.useProviderIcon === 'boolean' ? s.floatingMenuDisplay.useProviderIcon : DEFAULT_FLOATING_MENU_USE_PROVIDER_ICON,
          fabIcon: typeof s.floatingMenuDisplay.fabIcon === 'string' ? s.floatingMenuDisplay.fabIcon : '',
          fabIconDark: typeof s.floatingMenuDisplay.fabIconDark === 'string' ? s.floatingMenuDisplay.fabIconDark : '',
          iconPreset: s.floatingMenuDisplay.s.floatingMenuDisplay.iconPreset === 'preset2' || s.floatingMenuDisplay.iconPreset === 'preset3' || s.floatingMenuDisplay.iconPreset === 'custom' ? s.floatingMenuDisplay.iconPreset : DEFAULT_FLOATING_MENU_ICON_PRESET,
          customIconsEnabled: typeof s.floatingMenuDisplay.customIconsEnabled === 'boolean' ? s.floatingMenuDisplay.customIconsEnabled : true,
          contextMenuUseCustomIcon: typeof s.floatingMenuDisplay.contextMenuUseCustomIcon === 'boolean' ? s.floatingMenuDisplay.contextMenuUseCustomIcon : false,
          defaultView: s.floatingMenuDisplay.defaultView || 'all',
        });
      }
      if (typeof s.contextMenuEnabled === 'boolean') await setContextMenuEnabled(s.contextMenuEnabled);
      if (typeof s.contextMenuUsePromptEnabled === 'boolean') await setContextMenuUsePromptEnabled(s.contextMenuUsePromptEnabled);
      if (typeof s.contextMenuCopyPromptEnabled === 'boolean') await setContextMenuCopyPromptEnabled(s.contextMenuCopyPromptEnabled);
      if (typeof s.contextMenuAddPromptEnabled === 'boolean') await setContextMenuAddPromptEnabled(s.contextMenuAddPromptEnabled);
      if (typeof s.contextMenuUseSkillEnabled === 'boolean') await setContextMenuUseSkillEnabled(s.contextMenuUseSkillEnabled);
      if (typeof s.contextMenuCopySkillEnabled === 'boolean') await setContextMenuCopySkillEnabled(s.contextMenuCopySkillEnabled);
      if (typeof s.contextMenuAddSkillEnabled === 'boolean') await setContextMenuAddSkillEnabled(s.contextMenuAddSkillEnabled);
      if (typeof s.contextMenuBroadSiteAccess === 'boolean') await setContextMenuBroadSiteAccess(s.contextMenuBroadSiteAccess);
      if (s.optionsVisibleTabs && typeof s.optionsVisibleTabs === 'object') await setOptionsVisibleTabs(s.optionsVisibleTabs);
      if (s.defaultFormBehaviors && typeof s.defaultFormBehaviors === 'object') await setDefaultFormBehaviors(s.defaultFormBehaviors);
      if (Array.isArray(s.promptFavourites)) await setFavourites(s.promptFavourites);
      if (Array.isArray(s.skillFavourites)) await setSkillFavourites(s.skillFavourites);
      if (s.shortcutSlots && typeof s.shortcutSlots === 'object') await setShortcutSlots(s.shortcutSlots);
      if (typeof s.variableUsageMode === 'string') await setVariableUsageMode(s.variableUsageMode);
      if (typeof s.variablePlaceholderMode === 'string') await setVariablePlaceholderMode(s.variablePlaceholderMode);
      if (typeof s.variablePlaceholderCustomText === 'string') await setVariablePlaceholderCustomText(s.variablePlaceholderCustomText);
      if (typeof s.skillsEnabled === 'boolean') { await setSkillsEnabled(s.skillsEnabled); if (skillsEnabledEl) skillsEnabledEl.checked = s.skillsEnabled; }
      if (s.popupSettings) {
        if (pageSizeEl) pageSizeEl.value = String(s.popupSettings.pageSize ?? DEFAULT_POPUP_PAGE_SIZE);
        if (viewModeEl) viewModeEl.value = s.popupSettings.viewMode ?? DEFAULT_POPUP_VIEW_MODE;
        if (popupUseCustomIconEl) popupUseCustomIconEl.checked = s.popupSettings.useCustomIcon === true;
        const rdv = s.popupSettings.defaultView;
        if (popupDefaultViewEl) {
          popupDefaultViewEl.value =
            rdv === 'favourites' || rdv === 'skills' || rdv === 'skillFavourites' ? rdv : 'all';
        }
      }
      if (themePresetEl) themePresetEl.value = THEME_PRESET_OPTIONS.includes(s.themePreset) ? s.themePreset : DEFAULT_THEME_PRESET;
      if (themeEl) themeEl.value = (s.theme && THEME_OPTIONS.includes(s.theme)) ? s.theme : DEFAULT_THEME;
      if (customHeaderEnabledEl) customHeaderEnabledEl.checked = s.customHeaderEnabled === true;
      if (customHeaderPrefixEl) customHeaderPrefixEl.value = typeof s.customHeaderPrefix === 'string' ? s.customHeaderPrefix : '';
      const styleToggleEl = document.getElementById('custom-header-style-toggle');
      if (styleToggleEl) styleToggleEl.checked = s.customHeaderStyle === 'full';
      updateThemeCustomiseVisibility();
      updateCustomHeaderOptionsVisibility();
      await applyCustomHeaderToOptionsPage();
      if (floatingMenuUrlsEl) floatingMenuUrlsEl.value = (s.floatingMenuUrls || []).join('\n');
      await loadFloatingMenuProvidersList();
      if (floatingMenuEnabledEl) floatingMenuEnabledEl.checked = typeof s.floatingMenuEnabled === 'boolean' ? s.floatingMenuEnabled : true;
      if (s.floatingMenuDisplay && (floatingMenuPageSizeEl || floatingMenuViewModeEl || floatingMenuToolbarEnabledEl || floatingMenuUseProviderIconEl)) {
        if (floatingMenuPageSizeEl) floatingMenuPageSizeEl.value = String(s.floatingMenuDisplay.pageSize ?? DEFAULT_FLOATING_MENU_PAGE_SIZE);
        if (floatingMenuViewModeEl) floatingMenuViewModeEl.value = s.floatingMenuDisplay.viewMode ?? DEFAULT_FLOATING_MENU_VIEW_MODE;
        const fdv = s.floatingMenuDisplay.defaultView;
        if (floatingMenuDefaultViewEl) {
          floatingMenuDefaultViewEl.value =
            fdv === 'favourites' || fdv === 'skills' || fdv === 'skillFavourites' ? fdv : 'all';
        }
        if (floatingMenuToolbarEnabledEl) floatingMenuToolbarEnabledEl.checked = typeof s.floatingMenuDisplay.showToolbar === 'boolean' ? s.floatingMenuDisplay.showToolbar : DEFAULT_FLOATING_MENU_TOOLBAR_ENABLED;
        if (floatingMenuToolbarAddEl) floatingMenuToolbarAddEl.checked = typeof s.floatingMenuDisplay.toolbarAdd === 'boolean' ? s.floatingMenuDisplay.toolbarAdd : true;
        if (floatingMenuToolbarSearchEl) floatingMenuToolbarSearchEl.checked = typeof s.floatingMenuDisplay.toolbarSearch === 'boolean' ? s.floatingMenuDisplay.toolbarSearch : true;
        if (floatingMenuToolbarSettingsEl) floatingMenuToolbarSettingsEl.checked = typeof s.floatingMenuDisplay.toolbarSettings === 'boolean' ? s.floatingMenuDisplay.toolbarSettings : true;
        if (floatingMenuFabIconEnabledEl) floatingMenuFabIconEnabledEl.checked = typeof s.floatingMenuDisplay.fabIconEnabled === 'boolean' ? s.floatingMenuDisplay.fabIconEnabled : true;
        if (floatingMenuUseProviderIconEl) floatingMenuUseProviderIconEl.checked = typeof s.floatingMenuDisplay.useProviderIcon === 'boolean' ? s.floatingMenuDisplay.useProviderIcon : DEFAULT_FLOATING_MENU_USE_PROVIDER_ICON;
        if (customIconsEnabledEl) customIconsEnabledEl.checked = typeof s.floatingMenuDisplay.customIconsEnabled === 'boolean' ? s.floatingMenuDisplay.customIconsEnabled : DEFAULT_CUSTOM_ICONS_ENABLED;
        if (contextMenuUseCustomIconEl) contextMenuUseCustomIconEl.checked = typeof s.floatingMenuDisplay.contextMenuUseCustomIcon === 'boolean' ? s.floatingMenuDisplay.contextMenuUseCustomIcon : false;
        currentFabIconDataUrl = typeof s.floatingMenuDisplay.fabIcon === 'string' ? s.floatingMenuDisplay.fabIcon : '';
        currentFabIconDarkDataUrl = typeof s.floatingMenuDisplay.fabIconDark === 'string' ? s.floatingMenuDisplay.fabIconDark : '';
        const restoredIconPreset = s.floatingMenuDisplay.s.floatingMenuDisplay.iconPreset === 'preset2' || s.floatingMenuDisplay.iconPreset === 'preset3' || s.floatingMenuDisplay.iconPreset === 'custom' ? s.floatingMenuDisplay.iconPreset : '';
        if (customIconPresetEl) customIconPresetEl.value = restoredIconPreset;
        updateFabIconPreview();
        updateCustomIconsOptionsVisibility();
      }
      updateFloatingMenuToolbarItemsVisibility();
      updateFloatingMenuDisplayVisibility();
      if (contextMenuEnabledEl) contextMenuEnabledEl.checked = typeof s.contextMenuEnabled === 'boolean' ? s.contextMenuEnabled : DEFAULT_CONTEXT_MENU_ENABLED;
      if (contextMenuUsePromptEnabledEl) contextMenuUsePromptEnabledEl.checked = typeof s.contextMenuUsePromptEnabled === 'boolean' ? s.contextMenuUsePromptEnabled : DEFAULT_CONTEXT_MENU_USE_PROMPT_ENABLED;
      if (contextMenuCopyPromptEnabledEl) contextMenuCopyPromptEnabledEl.checked = typeof s.contextMenuCopyPromptEnabled === 'boolean' ? s.contextMenuCopyPromptEnabled : DEFAULT_CONTEXT_MENU_COPY_PROMPT_ENABLED;
      if (contextMenuAddPromptEnabledEl) contextMenuAddPromptEnabledEl.checked = typeof s.contextMenuAddPromptEnabled === 'boolean' ? s.contextMenuAddPromptEnabled : DEFAULT_CONTEXT_MENU_ADD_PROMPT_ENABLED;
      if (contextMenuUseSkillEnabledEl) contextMenuUseSkillEnabledEl.checked = typeof s.contextMenuUseSkillEnabled === 'boolean' ? s.contextMenuUseSkillEnabled : DEFAULT_CONTEXT_MENU_USE_SKILL_ENABLED;
      if (contextMenuCopySkillEnabledEl) contextMenuCopySkillEnabledEl.checked = typeof s.contextMenuCopySkillEnabled === 'boolean' ? s.contextMenuCopySkillEnabled : DEFAULT_CONTEXT_MENU_COPY_SKILL_ENABLED;
      if (contextMenuAddSkillEnabledEl) contextMenuAddSkillEnabledEl.checked = typeof s.contextMenuAddSkillEnabled === 'boolean' ? s.contextMenuAddSkillEnabled : DEFAULT_CONTEXT_MENU_ADD_SKILL_ENABLED;
      if (contextMenuBroadSiteAccessEl) {
        contextMenuBroadSiteAccessEl.checked =
          typeof s.contextMenuBroadSiteAccess === 'boolean' ? s.contextMenuBroadSiteAccess : DEFAULT_CONTEXT_MENU_BROAD_SITE_ACCESS;
      }
      setOptionsVisibleTabsForm(s.optionsVisibleTabs);
      setDefaultFormBehaviorsForm(s.defaultFormBehaviors);
      applyOptionsTabVisibility();
      updateContextMenuItemsVisibility();
      if (sharepointMenuEnabledEl) sharepointMenuEnabledEl.checked = await getSharePointEnabled();
      updateSharePointMenuDetailVisibility();
      if (sharepointListsListEl || sharepointActiveListsChipsEl) {
        await refreshAllSharePointListsUi(await getSharePointListConfigs());
        await loadSharePointAssignLists();
      }
      await applyTheme();
    }

    showBackupStatus(`Restored ${normalized.length} prompt(s)${isFullBackup ? `, ${skillsToImport.length} skill(s), and settings` : ''}.`);
    await loadPromptManagementList();
    await loadSkillsManagementList();
  } catch (err) {
    console.error('[Backup restore]', err);
    showBackupStatus(`Restore failed: ${err?.message || 'invalid file or JSON.'}`, false);
  }
});

function updateContextMenuItemsVisibility() {
  if (contextMenuItemsWrap) {
    contextMenuItemsWrap.classList.toggle('hidden', !contextMenuEnabledEl || !contextMenuEnabledEl.checked);
  }
}

function updateFloatingMenuToolbarItemsVisibility() {
  if (floatingMenuToolbarItemsWrap) {
    floatingMenuToolbarItemsWrap.classList.toggle('hidden', !floatingMenuToolbarEnabledEl || !floatingMenuToolbarEnabledEl.checked);
  }
}

const CUSTOM_ICONS_DISABLED_TOOLTIP = 'Enable custom icons above to use this';

/** When parent "Enable custom icons" is off, we show the three child toggles as unchecked; restore these when parent is turned back on. */
let lastPopupUseCustomIcon = false;
let lastContextMenuUseCustomIcon = false;
let lastFloatingMenuFabIconEnabled = false;

function updateCustomIconUploadVisibility() {
  const value = customIconPresetEl?.value || '';
  const isCustom = value === 'custom';
  if (customIconUploadWrapEl) {
    customIconUploadWrapEl.classList.toggle('hidden', !isCustom);
    customIconUploadWrapEl.hidden = !isCustom;
  }
  // Show preset icon preview only when a preset is selected (not placeholder or custom)
  if (customIconPresetPreviewEl) {
    const preset = value && ICON_PRESET_OPTIONS.find((p) => p.id === value && (p.id === 'preset2' || p.id === 'preset3'));
    if (preset && preset.light && typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
      const resolvedTheme = resolveTheme(themeEl?.value ?? 'system');
      const path = resolvedTheme === 'dark' && preset.dark ? preset.dark : preset.light;
      customIconPresetPreviewEl.src = chrome.runtime.getURL(path);
      customIconPresetPreviewEl.hidden = false;
    } else {
      customIconPresetPreviewEl.removeAttribute('src');
      customIconPresetPreviewEl.hidden = true;
    }
  }
}

function updateCustomIconsOptionsVisibility() {
  const customIconsOn = customIconsEnabledEl && customIconsEnabledEl.checked;
  if (customIconsOptionsWrapEl) {
    customIconsOptionsWrapEl.classList.toggle('hidden', !customIconsOn);
  }
  updateCustomIconUploadVisibility();

  const customIconsUseGroupHint = document.getElementById('custom-icons-use-group-hint');
  const contextHintEl = document.getElementById('context-menu-use-custom-icon-hint');
  const floatingHintEl = document.getElementById('floating-menu-use-custom-icon-hint');
  const contextToggleLabel = document.getElementById('toggle-label-context-menu-use-custom-icon');
  const floatingToggleLabel = document.getElementById('toggle-label-floating-menu-fab-icon-enabled');
  const popupToggleLabel = document.getElementById('toggle-label-popup-use-custom-icon');

  if (customIconsUseGroupHint) {
    customIconsUseGroupHint.hidden = customIconsOn;
  }

  if (popupUseCustomIconEl) {
    if (customIconsOn) {
      popupUseCustomIconEl.disabled = false;
      popupUseCustomIconEl.checked = lastPopupUseCustomIcon;
      if (popupToggleLabel) popupToggleLabel.title = '';
    } else {
      lastPopupUseCustomIcon = popupUseCustomIconEl.checked;
      popupUseCustomIconEl.checked = false;
      popupUseCustomIconEl.disabled = true;
      if (popupToggleLabel) popupToggleLabel.title = CUSTOM_ICONS_DISABLED_TOOLTIP;
    }
  }

  if (contextMenuUseCustomIconEl) {
    if (!customIconsOn) {
      lastContextMenuUseCustomIcon = contextMenuUseCustomIconEl.checked;
      contextMenuUseCustomIconEl.checked = false;
      contextMenuUseCustomIconEl.disabled = true;
      if (contextToggleLabel) contextToggleLabel.title = CUSTOM_ICONS_DISABLED_TOOLTIP;
      if (contextHintEl) contextHintEl.hidden = true;
    } else if (!(contextMenuEnabledEl && contextMenuEnabledEl.checked)) {
      lastContextMenuUseCustomIcon = contextMenuUseCustomIconEl.checked;
      contextMenuUseCustomIconEl.checked = false;
      contextMenuUseCustomIconEl.disabled = true;
      if (contextToggleLabel) contextToggleLabel.title = '';
      if (contextHintEl) {
        contextHintEl.textContent = 'Enable context menus above to use a custom icon here.';
        contextHintEl.hidden = false;
      }
    } else {
      contextMenuUseCustomIconEl.disabled = false;
      contextMenuUseCustomIconEl.checked = lastContextMenuUseCustomIcon;
      if (contextToggleLabel) contextToggleLabel.title = '';
      if (contextHintEl) contextHintEl.hidden = true;
    }
  }

  if (floatingMenuFabIconEnabledEl) {
    if (!customIconsOn) {
      lastFloatingMenuFabIconEnabled = floatingMenuFabIconEnabledEl.checked;
      floatingMenuFabIconEnabledEl.checked = false;
      floatingMenuFabIconEnabledEl.disabled = true;
      if (floatingToggleLabel) floatingToggleLabel.title = CUSTOM_ICONS_DISABLED_TOOLTIP;
      if (floatingHintEl) floatingHintEl.hidden = true;
    } else if (!(floatingMenuEnabledEl && floatingMenuEnabledEl.checked)) {
      lastFloatingMenuFabIconEnabled = floatingMenuFabIconEnabledEl.checked;
      floatingMenuFabIconEnabledEl.checked = false;
      floatingMenuFabIconEnabledEl.disabled = true;
      if (floatingToggleLabel) floatingToggleLabel.title = '';
      if (floatingHintEl) {
        floatingHintEl.textContent = 'Enable floating menu above to use a custom icon here.';
        floatingHintEl.hidden = false;
      }
    } else {
      floatingMenuFabIconEnabledEl.disabled = false;
      floatingMenuFabIconEnabledEl.checked = lastFloatingMenuFabIconEnabled;
      if (floatingToggleLabel) floatingToggleLabel.title = '';
      if (floatingHintEl) floatingHintEl.hidden = true;
    }
  }
}

function updateFloatingMenuDisplayVisibility() {
  const enabled = floatingMenuEnabledEl && floatingMenuEnabledEl.checked;
  // Assign providers controls host access and injected scripts; keep visible even when the FAB is off.
  if (floatingMenuUrlsWrapEl) floatingMenuUrlsWrapEl.classList.toggle('hidden', true);
  if (floatingMenuDisplayOptionsWrapEl) floatingMenuDisplayOptionsWrapEl.classList.toggle('hidden', !enabled);
  if (floatingMenuWhenEnabledWrapEl) floatingMenuWhenEnabledWrapEl.classList.toggle('hidden', !enabled);
}

function getDisplayConfigLevel() {
  return sessionStorage.getItem(DISPLAY_CONFIG_SESSION_KEY) === DISPLAY_CONFIG_ADVANCED ? DISPLAY_CONFIG_ADVANCED : DISPLAY_CONFIG_BASIC;
}

function setDisplayConfigLevel(level) {
  sessionStorage.setItem(DISPLAY_CONFIG_SESSION_KEY, level);
  applyDisplayConfigLevel();
}

function applyDisplayConfigLevel() {
  const level = getDisplayConfigLevel();
  const panel = document.getElementById('panel-display');
  const basicBtn = document.getElementById('display-config-basic');
  const advancedBtn = document.getElementById('display-config-advanced');
  if (panel) {
    panel.classList.toggle('panel-display--basic', level === DISPLAY_CONFIG_BASIC);
    panel.classList.toggle('panel-display--advanced', level === DISPLAY_CONFIG_ADVANCED);
  }
  if (basicBtn) basicBtn.setAttribute('aria-pressed', level === DISPLAY_CONFIG_BASIC ? 'true' : 'false');
  if (advancedBtn) advancedBtn.setAttribute('aria-pressed', level === DISPLAY_CONFIG_ADVANCED ? 'true' : 'false');
}

// Apply Basic/Advanced when DOM is ready (handles module load before full DOM in some environments)
function initDisplayConfigAndTabs() {
  applyDisplayConfigLevel();
  const firstPanel = document.querySelector('main .tab-panel:not(.hidden)');
  const activeTab = document.querySelector('nav.tabs .tab.active');
  if (!firstPanel && activeTab && activeTab.getAttribute('data-panel')) {
    switchTab(activeTab.getAttribute('data-panel'));
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDisplayConfigAndTabs);
} else {
  initDisplayConfigAndTabs();
}

function updateThemeCustomiseVisibility() {
  if (themeCustomiseWrap) themeCustomiseWrap.hidden = themePresetEl?.value !== 'custom';
}

function updateCustomHeaderOptionsVisibility() {
  if (customHeaderOptionsWrapEl) {
    customHeaderOptionsWrapEl.classList.toggle('hidden', !customHeaderEnabledEl || !customHeaderEnabledEl.checked);
  }
}

function getCustomHeaderStyleFromForm() {
  const toggle = document.getElementById('custom-header-style-toggle');
  return toggle && toggle.checked ? 'full' : 'prefix';
}

async function applyCustomHeaderToOptionsPage(useFormValues = false) {
  const enabled = useFormValues && customHeaderEnabledEl ? customHeaderEnabledEl.checked : await getCustomHeaderEnabled();
  const prefix = useFormValues && customHeaderPrefixEl ? customHeaderPrefixEl.value.trim() : await getCustomHeaderPrefix();
  const style = useFormValues ? getCustomHeaderStyleFromForm() : await getCustomHeaderStyle();
  const optionsTitleEl = document.getElementById('options-page-title');
  if (optionsTitleEl) optionsTitleEl.textContent = getHeaderDisplayTitle(enabled, prefix, style);
}

/** Set options page header logo from popup/context "Use custom icon" + icon preset. */
async function applyOptionsHeaderIcon() {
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

/** Populate icon preset dropdown with placeholder + alternatives (no Default). When custom icons are enabled, user picks a preset or custom. */
function populateIconPresetSelect() {
  if (!customIconPresetEl) return;
  const options = ICON_PRESET_OPTIONS.filter((opt) => opt.id !== 'default');
  const placeholder = '<option value="">Select an icon set...</option>';
  customIconPresetEl.innerHTML = placeholder + options
    .map((opt) => `<option value="${escapeAttr(opt.id)}">${escapeHtml(opt.id === 'custom' ? 'Custom (upload)' : opt.name)}</option>`)
    .join('');
}

async function load() {
  populateIconPresetSelect();
  const [sharePointListConfigs, popupSettings, themePreset, theme, customHeaderEnabled, customHeaderPrefix, customHeaderStyle, sharePointEnabled, sharePointActiveListIds, floatingMenuUrls, floatingMenuEnabled, floatingMenuDisplay, contextMenuEnabled, contextMenuUsePromptEnabled, contextMenuCopyPromptEnabled, contextMenuAddPromptEnabled, contextMenuUseSkillEnabled, contextMenuCopySkillEnabled, contextMenuAddSkillEnabled, contextMenuBroadSiteAccess, optionsVisibleTabs, defaultFormBehaviors, skillsEnabled] = await Promise.all([
    getSharePointListConfigs(),
    getPopupSettings(),
    getThemePreset(),
    getTheme(),
    getCustomHeaderEnabled(),
    getCustomHeaderPrefix(),
    getCustomHeaderStyle(),
    getSharePointEnabled(),
    getSharePointActiveListIds(),
    getFloatingMenuUrls(),
    getFloatingMenuEnabled(),
    getFloatingMenuDisplaySettings(),
    getContextMenuEnabled(),
    getContextMenuUsePromptEnabled(),
    getContextMenuCopyPromptEnabled(),
    getContextMenuAddPromptEnabled(),
    getContextMenuUseSkillEnabled(),
    getContextMenuCopySkillEnabled(),
    getContextMenuAddSkillEnabled(),
    getContextMenuBroadSiteAccess(),
    getOptionsVisibleTabs(),
    getDefaultFormBehaviors(),
    getSkillsEnabled(),
  ]);
  if (sharepointMenuEnabledEl) sharepointMenuEnabledEl.checked = sharePointEnabled === true;
  updateSharePointMenuDetailVisibility();
  await refreshAllSharePointListsUi(sharePointListConfigs);
  loadSharePointAssignListsUI(sharePointListConfigs, sharePointActiveListIds);
  pageSizeEl.value = String(popupSettings.pageSize ?? DEFAULT_POPUP_PAGE_SIZE);
  viewModeEl.value = popupSettings.viewMode ?? DEFAULT_POPUP_VIEW_MODE;
  if (popupDefaultViewEl) popupDefaultViewEl.value = popupSettings.defaultView || 'all';
  if (popupUseCustomIconEl) popupUseCustomIconEl.checked = popupSettings.useCustomIcon === true;
  if (themePresetEl) themePresetEl.value = THEME_PRESET_OPTIONS.includes(themePreset) ? themePreset : DEFAULT_THEME_PRESET;
  themeEl.value = theme || DEFAULT_THEME;
  if (customHeaderEnabledEl) customHeaderEnabledEl.checked = customHeaderEnabled;
  if (customHeaderPrefixEl) customHeaderPrefixEl.value = typeof customHeaderPrefix === 'string' ? customHeaderPrefix : '';
  const styleToggle = document.getElementById('custom-header-style-toggle');
  if (styleToggle) styleToggle.checked = customHeaderStyle === 'full';
  updateThemeCustomiseVisibility();
  updateCustomHeaderOptionsVisibility();
  await applyCustomHeaderToOptionsPage();
  await applyOptionsHeaderIcon();
  chrome.runtime.sendMessage({ type: 'REFRESH_ACTION_ICON' }).catch(() => {});
  if (floatingMenuUrlsEl) floatingMenuUrlsEl.value = (floatingMenuUrls || []).join('\n');
  if (floatingMenuEnabledEl) floatingMenuEnabledEl.checked = floatingMenuEnabled !== false;
  if (floatingMenuPageSizeEl) floatingMenuPageSizeEl.value = String(floatingMenuDisplay?.pageSize ?? DEFAULT_FLOATING_MENU_PAGE_SIZE);
  if (floatingMenuViewModeEl) floatingMenuViewModeEl.value = floatingMenuDisplay?.viewMode ?? DEFAULT_FLOATING_MENU_VIEW_MODE;
  if (floatingMenuDefaultViewEl) floatingMenuDefaultViewEl.value = floatingMenuDisplay?.defaultView || 'all';
  if (floatingMenuUseProviderIconEl) {
    const upi = floatingMenuDisplay?.useProviderIcon;
    floatingMenuUseProviderIconEl.checked =
      typeof upi === 'boolean' ? upi : DEFAULT_FLOATING_MENU_USE_PROVIDER_ICON;
  }
  if (floatingMenuToolbarEnabledEl) floatingMenuToolbarEnabledEl.checked = floatingMenuDisplay?.showToolbar !== false;
  if (floatingMenuToolbarAddEl) floatingMenuToolbarAddEl.checked = floatingMenuDisplay?.toolbarAdd !== false;
  if (floatingMenuToolbarSearchEl) floatingMenuToolbarSearchEl.checked = floatingMenuDisplay?.toolbarSearch !== false;
  if (floatingMenuToolbarSettingsEl) floatingMenuToolbarSettingsEl.checked = floatingMenuDisplay?.toolbarSettings !== false;
  if (floatingMenuFabIconEnabledEl) floatingMenuFabIconEnabledEl.checked = floatingMenuDisplay?.fabIconEnabled !== false;
  currentFabIconDataUrl = typeof floatingMenuDisplay?.fabIcon === 'string' ? floatingMenuDisplay.fabIcon : '';
  currentFabIconDarkDataUrl = typeof floatingMenuDisplay?.fabIconDark === 'string' ? floatingMenuDisplay.fabIconDark : '';
  const iconPreset = floatingMenuDisplay?.floatingMenuDisplay?.iconPreset === 'preset2' || floatingMenuDisplay?.iconPreset === 'preset3' || floatingMenuDisplay?.iconPreset === 'custom' ? floatingMenuDisplay.iconPreset : '';
  if (customIconPresetEl) customIconPresetEl.value = iconPreset;
  updateFabIconPreview();
  if (customIconsEnabledEl) customIconsEnabledEl.checked = typeof floatingMenuDisplay?.customIconsEnabled === 'boolean' ? floatingMenuDisplay.customIconsEnabled : DEFAULT_CUSTOM_ICONS_ENABLED;
  if (contextMenuUseCustomIconEl) contextMenuUseCustomIconEl.checked = floatingMenuDisplay?.contextMenuUseCustomIcon === true;
  lastPopupUseCustomIcon = popupUseCustomIconEl ? popupUseCustomIconEl.checked : false;
  lastContextMenuUseCustomIcon = contextMenuUseCustomIconEl ? contextMenuUseCustomIconEl.checked : false;
  lastFloatingMenuFabIconEnabled = floatingMenuFabIconEnabledEl ? floatingMenuFabIconEnabledEl.checked : false;
  updateCustomIconsOptionsVisibility();
  updateFloatingMenuToolbarItemsVisibility();
  updateFloatingMenuDisplayVisibility();
  updateProvidersUiCopy();
  await loadFloatingMenuProvidersList();
  if (contextMenuEnabledEl) contextMenuEnabledEl.checked = contextMenuEnabled !== false;
  if (contextMenuUsePromptEnabledEl) contextMenuUsePromptEnabledEl.checked = contextMenuUsePromptEnabled !== false;
  if (contextMenuCopyPromptEnabledEl) contextMenuCopyPromptEnabledEl.checked = contextMenuCopyPromptEnabled !== false;
  if (contextMenuAddPromptEnabledEl) contextMenuAddPromptEnabledEl.checked = contextMenuAddPromptEnabled !== false;
  if (contextMenuUseSkillEnabledEl) contextMenuUseSkillEnabledEl.checked = contextMenuUseSkillEnabled !== false;
  if (contextMenuCopySkillEnabledEl) contextMenuCopySkillEnabledEl.checked = contextMenuCopySkillEnabled !== false;
  if (contextMenuAddSkillEnabledEl) contextMenuAddSkillEnabledEl.checked = contextMenuAddSkillEnabled !== false;
  if (contextMenuBroadSiteAccessEl) contextMenuBroadSiteAccessEl.checked = contextMenuBroadSiteAccess === true;
  setOptionsVisibleTabsForm(optionsVisibleTabs);
  setDefaultFormBehaviorsForm(defaultFormBehaviors);
  applyOptionsTabVisibility();
  updateContextMenuItemsVisibility();
  if (skillsEnabledEl) skillsEnabledEl.checked = skillsEnabled !== false;
  await loadVariableUsageSettings();
  await applyTheme();
  applyDisplayConfigLevel();
  await consumePendingInlineFormIntent();
  await consumePendingSkillModalState();
  // Show footer only on Display tab
  const main = document.querySelector('main');
  const panelEls = main ? main.querySelectorAll('.tab-panel') : [];
  const visiblePanel = Array.from(panelEls).find((p) => !p.classList.contains('hidden'));
  if (actionsFooterEl && visiblePanel) {
    const showSaveFooter = visiblePanel.id === 'panel-display' || visiblePanel.id === 'panel-sharepoint';
    actionsFooterEl.hidden = !showSaveFooter;
  }
}

function parseSharePointTagFieldLines(value) {
  if (!value || typeof value !== 'string' || !value.trim()) return [];
  return value
    .trim()
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function newSharePointConfigId() {
  return `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Request optional host access for assigned floating-menu providers and, when enabled, broad http(s)
 * for context-menu injection — same user gesture as Save (must run before any await in `save`).
 */
function saveAfterOptionalHostPermissions() {
  const runSave = () => {
    void save();
  };
  const wantBroad = contextMenuBroadSiteAccessEl?.checked === true;
  const enabledIds = floatingMenuProvidersListEl ? getFloatingMenuSelectedProviderIds() : [];
  chrome.storage.local.get([STORAGE_KEYS.CHAT_PROVIDERS], (result) => {
    const raw = result[STORAGE_KEYS.CHAT_PROVIDERS];
    const providers =
      Array.isArray(raw) && raw.length > 0
        ? raw.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
        : [...DEFAULT_CHAT_PROVIDERS];
    const providerOrigins = matchPatternsToPermissionOriginPatterns(
      collectMatchPatternsFromProviders(providers, enabledIds),
    );
    const broadOrigins = wantBroad ? [...BROAD_OPTIONAL_HTTP_MATCH_PATTERNS] : [];
    const origins = [...new Set([...providerOrigins, ...broadOrigins])];
    if (origins.length === 0) {
      runSave();
      return;
    }
    chrome.permissions.request({ origins }, () => {
      void chrome.runtime.lastError;
      runSave();
    });
  });
}

async function save() {
  if (saveBtn) saveBtn.disabled = true;
  const viewMode = viewModeEl.value === 'list' ? 'list' : viewModeEl.value === 'card-grid' ? 'card-grid' : 'card';
  const popupDefaultView = popupDefaultViewEl ? popupDefaultViewEl.value : 'all';
  await setPopupSettings({
    pageSize: parseInt(pageSizeEl.value, 10) || DEFAULT_POPUP_PAGE_SIZE,
    viewMode,
    defaultView: popupDefaultView,
    useCustomIcon: popupUseCustomIconEl ? popupUseCustomIconEl.checked : DEFAULT_POPUP_USE_CUSTOM_ICON,
  });
  const themePreset = themePresetEl?.value && THEME_PRESET_OPTIONS.includes(themePresetEl.value) ? themePresetEl.value : DEFAULT_THEME_PRESET;
  const theme = themeEl.value === 'light' || themeEl.value === 'dark' || themeEl.value === 'system' ? themeEl.value : DEFAULT_THEME;
  await setThemePreset(themePreset);
  await setTheme(theme);
  if (customHeaderEnabledEl?.checked && customHeaderPrefixEl && !customHeaderPrefixEl.value.trim()) {
    customHeaderEnabledEl.checked = false;
    updateCustomHeaderOptionsVisibility();
  }
  if (customHeaderEnabledEl) await setCustomHeaderEnabled(customHeaderEnabledEl.checked);
  if (customHeaderPrefixEl) await setCustomHeaderPrefix(customHeaderPrefixEl.value.trim());
  await setCustomHeaderStyle(getCustomHeaderStyleFromForm());
  await applyCustomHeaderToOptionsPage();
  if (floatingMenuProvidersListEl) {
    const enabledIds = getFloatingMenuSelectedProviderIds();
    await setFloatingMenuProviderIds(enabledIds);
    const providers = await getProviders();
    const urlSet = new Set();
    enabledIds.forEach((id) => {
      const p = providers.find((pr) => pr.id === id);
      if (p && Array.isArray(p.patterns)) p.patterns.forEach((pat) => urlSet.add(pat));
    });
    await setFloatingMenuUrls(Array.from(urlSet));
  }
  if (floatingMenuEnabledEl) await setFloatingMenuEnabled(floatingMenuEnabledEl.checked);
  if (floatingMenuPageSizeEl && floatingMenuViewModeEl) {
    if (customIconsEnabledEl?.checked && customIconPresetEl && customIconPresetEl.value === '') {
      customIconsEnabledEl.checked = false;
      updateCustomIconsOptionsVisibility();
    }
    const iconPreset = customIconPresetEl && (customIconPresetEl.customIconPresetEl.value === 'preset2' || customIconPresetEl.value === 'preset3' || customIconPresetEl.value === 'custom') ? customIconPresetEl.value : DEFAULT_FLOATING_MENU_ICON_PRESET;
    const useCustomUpload = iconPreset === 'custom';
    const floatingDefaultView = floatingMenuDefaultViewEl ? floatingMenuDefaultViewEl.value : 'all';
    await setFloatingMenuDisplaySettings({
      pageSize: parseInt(floatingMenuPageSizeEl.value, 10) || DEFAULT_FLOATING_MENU_PAGE_SIZE,
      viewMode: floatingMenuViewModeEl.value === 'list' ? 'list' : floatingMenuViewModeEl.value === 'card-grid' ? 'card-grid' : 'card',
      defaultView: floatingDefaultView,
      showToolbar: floatingMenuToolbarEnabledEl ? floatingMenuToolbarEnabledEl.checked : true,
      toolbarAdd: floatingMenuToolbarAddEl ? floatingMenuToolbarAddEl.checked : true,
      toolbarSearch: floatingMenuToolbarSearchEl ? floatingMenuToolbarSearchEl.checked : true,
      toolbarSettings: floatingMenuToolbarSettingsEl ? floatingMenuToolbarSettingsEl.checked : true,
      useProviderIcon: floatingMenuUseProviderIconEl ? floatingMenuUseProviderIconEl.checked : false,
      fabIconEnabled: floatingMenuFabIconEnabledEl ? floatingMenuFabIconEnabledEl.checked : true,
      fabIcon: useCustomUpload ? currentFabIconDataUrl : '',
      fabIconDark: useCustomUpload ? currentFabIconDarkDataUrl : '',
      iconPreset,
      customIconsEnabled: customIconsEnabledEl ? customIconsEnabledEl.checked : DEFAULT_CUSTOM_ICONS_ENABLED,
      contextMenuUseCustomIcon: contextMenuUseCustomIconEl ? contextMenuUseCustomIconEl.checked : false,
    });
  }
  if (contextMenuEnabledEl) await setContextMenuEnabled(contextMenuEnabledEl.checked);
  if (contextMenuUsePromptEnabledEl) await setContextMenuUsePromptEnabled(contextMenuUsePromptEnabledEl.checked);
  if (contextMenuCopyPromptEnabledEl) await setContextMenuCopyPromptEnabled(contextMenuCopyPromptEnabledEl.checked);
  if (contextMenuAddPromptEnabledEl) await setContextMenuAddPromptEnabled(contextMenuAddPromptEnabledEl.checked);
  if (contextMenuUseSkillEnabledEl) await setContextMenuUseSkillEnabled(contextMenuUseSkillEnabledEl.checked);
  if (contextMenuCopySkillEnabledEl) await setContextMenuCopySkillEnabled(contextMenuCopySkillEnabledEl.checked);
  if (contextMenuAddSkillEnabledEl) await setContextMenuAddSkillEnabled(contextMenuAddSkillEnabledEl.checked);
  if (contextMenuBroadSiteAccessEl) await setContextMenuBroadSiteAccess(contextMenuBroadSiteAccessEl.checked);
  await setOptionsVisibleTabs(getOptionsVisibleTabsFromForm());
  await setDefaultFormBehaviors(getDefaultFormBehaviorsFromForm());
  if (variableUsageModeEl) await setVariableUsageMode(variableUsageModeEl.value);
  if (variablePlaceholderModeEl) await setVariablePlaceholderMode(variablePlaceholderModeEl.value);
  if (variablePlaceholderCustomEl) await setVariablePlaceholderCustomText(variablePlaceholderCustomEl.value);
  if (sharepointMenuEnabledEl) await setSharePointEnabled(sharepointMenuEnabledEl.checked);
  const selectedSpListIds = getSharePointActiveListIdsFromDom();
  await setSharePointActiveListIds(selectedSpListIds);
  applyTheme(themePreset, theme);
  applyOptionsTabVisibility();
  await applyOptionsHeaderIcon();
  chrome.runtime.sendMessage({ type: 'REFRESH_ACTION_ICON' }).catch(() => {});
  chrome.runtime.sendMessage({ type: 'SYNC_DYNAMIC_CONTENT_SCRIPTS' }).catch(() => {});
  if (saveBtn) saveBtn.disabled = false;
  showStatus('Saved.');
}

if (popupDefaultViewEl) {
  popupDefaultViewEl.addEventListener('change', async () => {
    const current = await getPopupSettings();
    await setPopupSettings({
      ...current,
      pageSize: parseInt(pageSizeEl.value, 10) || current.pageSize || DEFAULT_POPUP_PAGE_SIZE,
      viewMode: viewModeEl.value === 'list' ? 'list' : viewModeEl.value === 'card-grid' ? 'card-grid' : 'card',
      defaultView: popupDefaultViewEl.value || 'all',
      useCustomIcon: popupUseCustomIconEl ? popupUseCustomIconEl.checked : (current.useCustomIcon === true),
    });
    showStatus('Popup default view updated.');
  });
}

if (floatingMenuDefaultViewEl) {
  floatingMenuDefaultViewEl.addEventListener('change', async () => {
    const current = await getFloatingMenuDisplaySettings();
    await setFloatingMenuDisplaySettings({
      ...current,
      defaultView: floatingMenuDefaultViewEl.value || 'all',
    });
    showStatus('Floating menu default view updated.');
  });
}

if (themePresetEl) themePresetEl.addEventListener('change', () => { updateThemeCustomiseVisibility(); void applyTheme().then(() => updateCustomIconUploadVisibility()); });
if (themeEl) themeEl.addEventListener('change', () => void applyTheme().then(() => updateCustomIconUploadVisibility()));
if (customHeaderEnabledEl) customHeaderEnabledEl.addEventListener('change', () => { updateCustomHeaderOptionsVisibility(); void applyCustomHeaderToOptionsPage(true); });
if (customHeaderPrefixEl) customHeaderPrefixEl.addEventListener('input', () => void applyCustomHeaderToOptionsPage(true));
const customHeaderStyleToggleEl = document.getElementById('custom-header-style-toggle');
if (customHeaderStyleToggleEl) customHeaderStyleToggleEl.addEventListener('change', () => void applyCustomHeaderToOptionsPage(true));
document.body.addEventListener('click', (e) => {
  if (e.target.closest('#display-config-basic')) setDisplayConfigLevel(DISPLAY_CONFIG_BASIC);
  else if (e.target.closest('#display-config-advanced')) setDisplayConfigLevel(DISPLAY_CONFIG_ADVANCED);
});
[
  optionsTabVisibleSkillsEl,
  optionsTabVisibleTagsEl,
  optionsTabVisibleProvidersEl,
  optionsTabVisibleProviderPromptsEl,
  optionsTabVisibleProviderSkillsEl,
  optionsTabVisibleSharepointEl,
  optionsTabVisibleShortcutsEl,
  optionsTabVisibleBackupEl,
  optionsTabVisibleFaqEl,
  optionsTabVisibleAboutEl,
].forEach((input) => {
  if (!input) return;
  input.addEventListener('change', () => {
    applyOptionsTabVisibility();
    void persistOptionsTabVisibility();
  });
});
if (optionsTabsSelectAllBtn) optionsTabsSelectAllBtn.addEventListener('click', () => {
  setAllOptionsVisibleTabs(true);
  void persistOptionsTabVisibility();
});
if (optionsTabsDeselectAllBtn) optionsTabsDeselectAllBtn.addEventListener('click', () => {
  setAllOptionsVisibleTabs(false);
  void persistOptionsTabVisibility();
});

// Custom theme modal
const THEME_VAR_IS_COLOR = new Set(['--bg', '--surface', '--border', '--text', '--text-muted', '--primary', '--primary-hover', '--danger', '--btn-primary-text', '--status-success']);

function buildCustomThemeForm(varsObj, useDarkDefaults = false) {
  if (!customThemeVarsEl) return;
  customThemeVarsEl.innerHTML = '';
  const base = useDarkDefaults ? DEFAULT_THEME_VARS.dark : DEFAULT_THEME_VARS.light;
  const defaults = { ...base, ...(varsObj || {}) };
  for (const key of THEME_CSS_VARS) {
    const label = document.createElement('label');
    label.className = 'custom-theme-var-label';
    label.textContent = key.replace('--', '');
    const value = defaults[key] ?? '';
    if (THEME_VAR_IS_COLOR.has(key)) {
      const wrap = document.createElement('div');
      wrap.style.display = 'contents';
      const colorInput = document.createElement('input');
      colorInput.type = 'color';
      colorInput.dataset.var = key;
      colorInput.value = value.startsWith('#') ? value : '#000000';
      const textInput = document.createElement('input');
      textInput.type = 'text';
      textInput.className = 'input';
      textInput.dataset.var = key;
      textInput.value = value;
      textInput.placeholder = '#hex or value';
      textInput.addEventListener('input', () => { colorInput.value = textInput.value.startsWith('#') ? textInput.value : '#000000'; });
      colorInput.addEventListener('input', () => { textInput.value = colorInput.value; });
      customThemeVarsEl.appendChild(label);
      customThemeVarsEl.appendChild(colorInput);
      customThemeVarsEl.appendChild(textInput);
    } else {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'input';
      input.dataset.var = key;
      input.value = value;
      customThemeVarsEl.appendChild(label);
      customThemeVarsEl.appendChild(input);
      customThemeVarsEl.appendChild(document.createElement('span'));
    }
  }
}

function getCustomThemeFormValues() {
  if (!customThemeVarsEl) return {};
  const out = {};
  for (const input of customThemeVarsEl.querySelectorAll('input[data-var]')) {
    const v = input.value?.trim();
    if (v) out[input.dataset.var] = v;
  }
  return out;
}

async function openCustomThemeModal() {
  const [customLight, customDark] = await Promise.all([getCustomThemeLight(), getCustomThemeDark()]);
  function refillForm() {
    const applyRadio = document.querySelector('input[name="custom-theme-apply"]:checked');
    const applyTo = applyRadio?.value ?? 'both';
    const prefill = applyTo === 'dark' ? customDark : customLight;
    buildCustomThemeForm(prefill, applyTo === 'dark');
  }
  refillForm();
  document.querySelectorAll('input[name="custom-theme-apply"]').forEach((radio) => {
    radio.removeEventListener('change', refillForm);
    radio.addEventListener('change', refillForm);
  });
  modalCustomTheme?.showModal();
}

function closeCustomThemeModal() {
  modalCustomTheme?.close();
}

if (themeCustomiseBtn) {
  themeCustomiseBtn.addEventListener('click', () => void openCustomThemeModal());
}
if (modalCustomThemeCancel) modalCustomThemeCancel.addEventListener('click', closeCustomThemeModal);
if (modalCustomThemeSave) {
  modalCustomThemeSave.addEventListener('click', async () => {
    const applyRadio = document.querySelector('input[name="custom-theme-apply"]:checked');
    const applyTo = applyRadio?.value ?? 'both';
    const vals = getCustomThemeFormValues();
    if (applyTo === 'both') {
      await setCustomThemeLight(vals);
      await setCustomThemeDark(vals);
    } else if (applyTo === 'light') {
      await setCustomThemeLight(vals);
    } else {
      await setCustomThemeDark(vals);
    }
    closeCustomThemeModal();
    await applyTheme();
  });
}
modalCustomTheme?.addEventListener('cancel', closeCustomThemeModal);
if (contextMenuEnabledEl) {
  contextMenuEnabledEl.addEventListener('change', updateContextMenuItemsVisibility);
  contextMenuEnabledEl.addEventListener('change', updateCustomIconsOptionsVisibility);
}
if (floatingMenuEnabledEl) {
  floatingMenuEnabledEl.addEventListener('change', updateFloatingMenuDisplayVisibility);
  floatingMenuEnabledEl.addEventListener('change', updateCustomIconsOptionsVisibility);
}
if (customIconsEnabledEl) {
  customIconsEnabledEl.addEventListener('change', () => {
    if (customIconsEnabledEl.checked && customIconPresetEl) customIconPresetEl.value = '';
    updateCustomIconsOptionsVisibility();
  });
}
if (customIconPresetEl) {
  customIconPresetEl.addEventListener('change', () => {
    updateCustomIconUploadVisibility();
    // Icon preset is only persisted on Save so the toolbar/popup icon does not change
    // until the user enables the relevant toggle and clicks Save.
  });
}
if (floatingMenuToolbarEnabledEl) floatingMenuToolbarEnabledEl.addEventListener('change', updateFloatingMenuToolbarItemsVisibility);

const shortcutSlot1El = document.getElementById('shortcut-slot-1');
const shortcutSlot2El = document.getElementById('shortcut-slot-2');
const shortcutSlot3El = document.getElementById('shortcut-slot-3');
const shortcutSlot4El = document.getElementById('shortcut-slot-4');
const shortcutsChromeLink = document.getElementById('shortcuts-chrome-link');
if (shortcutsChromeLink) {
  shortcutsChromeLink.href = '#';
  shortcutsChromeLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });
}
function saveShortcutSlot(slotNum, value) {
  const key = `slot${slotNum}`;
  setShortcutSlots({ [key]: value || null });
}
if (shortcutSlot1El) shortcutSlot1El.addEventListener('change', () => saveShortcutSlot(1, shortcutSlot1El.value));
if (shortcutSlot2El) shortcutSlot2El.addEventListener('change', () => saveShortcutSlot(2, shortcutSlot2El.value));
if (shortcutSlot3El) shortcutSlot3El.addEventListener('change', () => saveShortcutSlot(3, shortcutSlot3El.value));
if (shortcutSlot4El) shortcutSlot4El.addEventListener('change', () => saveShortcutSlot(4, shortcutSlot4El.value));

/** Current custom FAB icon data URLs (used by form; persisted on Save). */
let currentFabIconDataUrl = '';
let currentFabIconDarkDataUrl = '';
function updateFabIconPreview() {
  if (floatingMenuFabIconPreviewEl && floatingMenuFabIconClearBtn) {
    if (currentFabIconDataUrl) {
      floatingMenuFabIconPreviewEl.src = currentFabIconDataUrl;
      floatingMenuFabIconPreviewEl.hidden = false;
      floatingMenuFabIconClearBtn.hidden = false;
    } else {
      floatingMenuFabIconPreviewEl.removeAttribute('src');
      floatingMenuFabIconPreviewEl.hidden = true;
      floatingMenuFabIconClearBtn.hidden = true;
    }
  }
  if (floatingMenuFabIconDarkPreviewEl && floatingMenuFabIconDarkClearBtn) {
    if (currentFabIconDarkDataUrl) {
      floatingMenuFabIconDarkPreviewEl.src = currentFabIconDarkDataUrl;
      floatingMenuFabIconDarkPreviewEl.hidden = false;
      floatingMenuFabIconDarkClearBtn.hidden = false;
    } else {
      floatingMenuFabIconDarkPreviewEl.removeAttribute('src');
      floatingMenuFabIconDarkPreviewEl.hidden = true;
      floatingMenuFabIconDarkClearBtn.hidden = true;
    }
  }
}
if (floatingMenuFabIconChooseBtn && floatingMenuFabIconInputEl) {
  floatingMenuFabIconChooseBtn.addEventListener('click', () => floatingMenuFabIconInputEl.click());
  floatingMenuFabIconInputEl.addEventListener('change', () => {
    const file = floatingMenuFabIconInputEl.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      currentFabIconDataUrl = reader.result || '';
      updateFabIconPreview();
    };
    reader.readAsDataURL(file);
    floatingMenuFabIconInputEl.value = '';
  });
}
if (floatingMenuFabIconClearBtn) {
  floatingMenuFabIconClearBtn.addEventListener('click', () => {
    currentFabIconDataUrl = '';
    updateFabIconPreview();
  });
}
if (floatingMenuFabIconDarkChooseBtn && floatingMenuFabIconDarkInputEl) {
  floatingMenuFabIconDarkChooseBtn.addEventListener('click', () => floatingMenuFabIconDarkInputEl.click());
  floatingMenuFabIconDarkInputEl.addEventListener('change', () => {
    const file = floatingMenuFabIconDarkInputEl.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      currentFabIconDarkDataUrl = reader.result || '';
      updateFabIconPreview();
    };
    reader.readAsDataURL(file);
    floatingMenuFabIconDarkInputEl.value = '';
  });
}
if (floatingMenuFabIconDarkClearBtn) {
  floatingMenuFabIconDarkClearBtn.addEventListener('click', () => {
    currentFabIconDarkDataUrl = '';
    updateFabIconPreview();
  });
}

if (saveBtn) saveBtn.addEventListener('click', saveAfterOptionalHostPermissions);

function isPromptManagementVisible() {
  const panel = document.getElementById('panel-prompt');
  return panel && !panel.classList.contains('hidden');
}

function isSkillsManagementVisible() {
  const panel = document.getElementById('panel-skills');
  return panel && !panel.classList.contains('hidden');
}

function isTagsPanelVisible() {
  const panel = document.getElementById('panel-tags');
  return panel && !panel.classList.contains('hidden');
}

function refreshTagsPanelIfVisible() {
  if (!isTagsPanelVisible()) return;
  loadTagList();
  loadTagAddPrompts();
  loadTagAddSkills();
}

load().then(async () => {
  if (isPromptManagementVisible()) {
    await loadPromptManagementList();
  }
  if (isSkillsManagementVisible()) {
    await loadSkillsManagementList();
  }
  if (isTagsPanelVisible()) {
    await loadTagList();
    await loadTagAddPrompts();
    await loadTagAddSkills();
  }
});

// Refresh Prompt Management list when the options tab becomes visible again (e.g. user switched back from popup)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && isPromptManagementVisible()) {
    loadPromptManagementList();
  }
  if (document.visibilityState === 'visible' && isSkillsManagementVisible()) {
    loadSkillsManagementList();
  }
  if (document.visibilityState === 'visible') {
    refreshTagsPanelIfVisible();
    consumePendingInlineFormIntent();
    consumePendingSkillModalState();
  }
});

// Refresh Prompt Management list when prompts or favourites change in storage (e.g. add/edit from side panel or popup)
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'session') {
    const ch = changes[STORAGE_KEYS.OPTIONS_INLINE_FORM_INTENT];
    if (ch?.newValue != null && typeof ch.newValue === 'object') {
      consumePendingInlineFormIntent();
    }
    return;
  }
  if (areaName !== 'local') return;
  if (STORAGE_KEYS.PROMPTS in changes || STORAGE_KEYS.PROMPT_FAVOURITES in changes) {
    if (isPromptManagementVisible()) loadPromptManagementList();
  }
  if (STORAGE_KEYS.SKILLS in changes || STORAGE_KEYS.TAG_COLORS in changes || STORAGE_KEYS.PROMPTS in changes) {
    if (isSkillsManagementVisible()) loadSkillsManagementList();
  }
  if (
    STORAGE_KEYS.PROMPTS in changes ||
    STORAGE_KEYS.SKILLS in changes ||
    STORAGE_KEYS.TAG_COLORS in changes
  ) {
    refreshTagsPanelIfVisible();
  }
});
