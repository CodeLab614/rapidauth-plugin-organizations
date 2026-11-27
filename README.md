# RapidAuth starter plugin

Use this directory as the root of a RapidAuth plugin repository. It
contributes a dashboard page and a navigation label in English and Spanish.

| File | Purpose |
| --- | --- |
| [`plugin.json`](plugin.json) | Plugin ID, version, compatible releases and contributions |
| [`src/page.tsx`](src/page.tsx) | Page rendered at `/dashboard/extensions/starter` when the plugin is installed |
| [`messages/en.json`](messages/en.json) and [`messages/es.json`](messages/es.json) | Localized navigation and page titles |
| [`src/page.test.tsx`](src/page.test.tsx) | Vitest check for both page titles in a RapidAuth host |

When creating a new plugin from this example, choose its ID, confirm the
RapidAuth range you tested and update the README and both catalogs. Include
the license chosen for your plugin before publishing. A stable tag such as
`v1.0.0` must match the version in `plugin.json`.

To test a local tag, point the official-source catalog of a disposable
RapidAuth checkout at this Git repository. From that host, install the
exact version and run the page test.

```bash
bun run plugin:install starter@1.0.0 --dry-run
bun run plugin:install starter@1.0.0
bun run test plugins/starter/src/page.test.tsx
```

The host author's guide gives the catalog setup and the publication steps.
It lives at `docs/en/21-plugin-development.md` and
`docs/es/21-desarrollo-de-plugins.md` in RapidAuth.
