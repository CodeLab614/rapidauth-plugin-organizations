# RapidAuth Organizations

The `organizations` plugin currently includes an example dashboard page and a
navigation entry with English and Spanish labels.

| File | Purpose |
| --- | --- |
| [`plugin.json`](plugin.json) | Plugin ID, version, compatible releases and contributions |
| [`src/page.tsx`](src/page.tsx) | Example page rendered at `/dashboard/extensions/organizations` when the plugin is installed |
| [`messages/en.json`](messages/en.json) and [`messages/es.json`](messages/es.json) | Localized navigation and page titles |
| [`src/page.test.tsx`](src/page.test.tsx) | Vitest check for both page titles in a RapidAuth host |

## Test the example from a local tag

Create a local `v0.1.0` tag on a commit whose `plugin.json` declares version
`0.1.0`. In an initialized, disposable RapidAuth checkout, set the
`organizations` entry in `scripts/plugins/official-sources.json` to the local
repository URL, such as `file:///absolute/path/to/rapidauth-plugin-organizations`.
From that host, preview the installation, install the exact version, and run
the page test.

```bash
bun run plugin:install organizations@0.1.0 --dry-run
bun run plugin:install organizations@0.1.0
bun run test plugins/organizations/src/page.test.tsx
```

The RapidAuth plugin development guide covers host setup and publication in
`docs/en/21-plugin-development.md` and `docs/es/21-desarrollo-de-plugins.md`.
