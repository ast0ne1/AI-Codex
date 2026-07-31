/**
 * Default chat input providers for "Use here" and floating menu URL assignment.
 * Each provider: { id, name, patterns: string[], element_selector, iconUrl,
 *   iconUrlDark?: string, iframe_embed_support?: boolean, iframe_url_patterns?: string[] }.
 * iconUrl: optional (light FAB / list); iconUrlDark: optional dark variant; empty = use default icon in UI.
 * When iframe_embed_support is true, iframe_url_patterns match embedded composer URLs where the floating menu is suppressed (parent shell keeps one FAB).
 */
export const DEFAULT_CHAT_PROVIDERS = [
  { id: 'chatgpt', name: 'ChatGPT', patterns: ['*://chat.openai.com/*', '*://chatgpt.com/*'], element_selector: '#prompt-textarea', iconUrl: 'https://cdn.oaistatic.com/assets/favicon-miwirzcw.ico' },
  { id: 'notebooklm', name: 'NotebookLM', patterns: ['*://notebooklm.google.com/*'], element_selector: 'textarea', iconUrl: 'https://www.google.com/favicon.ico' },
  { id: 'claude', name: 'Claude', patterns: ['*://claude.ai/*'], element_selector: 'div[contenteditable="true"]', iconUrl: 'https://claude.ai/images/claude_app_icon.png' },
  { id: 'anthropic', name: 'Anthropic', patterns: ['*://*.anthropic.com/*'], element_selector: 'textarea[data-testid="chat-input"]', iconUrl: 'https://www.anthropic.com/favicon.ico' },
  { id: 'poe', name: 'Poe', patterns: ['*://poe.com/*'], element_selector: 'textarea[class^="GrowingTextArea_textArea__"]', iconUrl: 'https://psc2.cf2.poecdn.net/assets/favicon.svg' },
  { id: 'gemini', name: 'Gemini', patterns: ['*://gemini.google.com/*'], element_selector: 'div.ql-editor[contenteditable="true"]', iconUrl: 'https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg' },
  { id: 'deepseek', name: 'DeepSeek', patterns: ['*://chat.deepseek.com/*'], element_selector: 'textarea[placeholder="Message DeepSeek"]', iconUrl: 'https://deepseek.com/favicon.ico' },
  { id: 'grok', name: 'Grok', patterns: ['*://grok.com/*'], element_selector: 'div.ProseMirror[contenteditable="true"]', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/f/f9/Grok-icon.svg' },
  { id: 'microsoft-copilot', name: 'Microsoft Copilot', patterns: ['*://copilot.microsoft.com/*'], element_selector: '#userInput', iconUrl: 'https://copilot.microsoft.com/favicon.ico' },
  { id: 'github-copilot', name: 'GitHub Copilot', patterns: ['*://github.com/copilot/*'], element_selector: '#copilot-chat-textarea, textarea#copilot-chat-textarea, textarea[aria-label="Ask anything"], textarea[placeholder="Ask anything"], [placeholder="Ask Copilot"]', iconUrl: 'https://github.githubassets.com/favicons/favicon.svg' },
  { id: 'mistral', name: 'Mistral Le Chat', patterns: ['*://chat.mistral.ai/*'], element_selector: '[data-placeholder="Ask Le Chat anything"]', iconUrl: 'https://mistral.ai/favicon.ico' },
  { id: 'openai-playground', name: 'OpenAI Playground', patterns: ['*://platform.openai.com/*'], element_selector: '#root textarea', iconUrl: 'https://openai.com/favicon.ico' },
  { id: 'openrouter', name: 'OpenRouter', patterns: ['*://openrouter.ai/*'], element_selector: 'input[type="text"][placeholder="Start a message..."]', iconUrl: 'https://openrouter.ai/favicon.ico' },
  { id: 'google-ai-studio', name: 'Google AI Studio', patterns: ['*://aistudio.google.com/*'], element_selector: 'textarea[aria-label="Type something or tab to choose an example prompt"]', iconUrl: 'https://www.gstatic.com/aistudio/ai_studio_favicon_32x32.png' },
  { id: 'perplexity', name: 'Perplexity', patterns: ['*://www.perplexity.ai/*'], element_selector: '#ask-input', iconUrl: 'https://www.perplexity.ai/favicon.ico' },
];
