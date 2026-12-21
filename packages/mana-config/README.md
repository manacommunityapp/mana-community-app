# @manacommunityapp/config

Shared build, lint, TypeScript and Tailwind configuration for Mana portals.

## Usage

```json
// tsconfig.json
{ "extends": "@manacommunityapp/config/tsconfig.base.json", "include": ["src"] }
```

```ts
// vite.config.ts
import { createManaViteConfig } from "@manacommunityapp/config";
export default createManaViteConfig({ portal: "community-admin" });
```

```js
// eslint.config.js
import { createManaEslintConfig } from "@manacommunityapp/config/eslint";
export default createManaEslintConfig({ tsconfigRootDir: import.meta.dirname });
```

```css
/* src/index.css */
@import "@manacommunityapp/config/tailwind.css";
@source "../src/**/*.{ts,tsx}";
@source "../../packages/mana-ui-kit/src/**/*.{ts,tsx}";
```

## Exports

- `.` — `createManaViteConfig` (React, Tailwind v4, CSP headers, `/api` + `/ws`
  proxy, portal identity header, `version.json` build metadata).
- `./tsconfig.base.json` — strict bundler-mode TS base with workspace paths.
- `./eslint` — flat ESLint config factory.
- `./tailwind.css` — Tailwind v4 entry importing Mana tokens.

The config factory pins CSP in dev/preview and adds `X-Mana-Portal` on dev
responses. Production nginx/CSP rules should mirror the same policy.
