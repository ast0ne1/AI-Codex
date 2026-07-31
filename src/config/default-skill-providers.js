/**
 * Default trusted skill providers.
 * A skill is considered available when the URL matches one of the provider patterns
 * and contains the configured marker, typically "SKILL.md".
 * Optional iconUrl / iconUrlDark: light and dark icons for the provider list in Options.
 */
export const DEFAULT_SKILL_PROVIDERS = [
  {
    id: 'github-skills',
    name: 'GitHub',
    patterns: [
      '*://github.com/*',
      '*://raw.githubusercontent.com/*',
    ],
    skill_url_contains: 'SKILL.md',
    iconUrl: 'https://github.githubassets.com/favicons/favicon.svg',
  },
];
