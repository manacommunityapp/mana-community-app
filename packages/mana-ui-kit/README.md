# @manacommunityapp/ui-kit

Shared Mana design tokens and portal UI components.

## Setup in a portal

```ts
// vite.config.ts
import { createManaViteConfig } from "@manacommunityapp/config";
export default createManaViteConfig({ portal: "vendor" });
```

```css
/* src/index.css */
@import "@manacommunityapp/config/tailwind.css";
@source "../src/**/*.{ts,tsx}";
@source "../node_modules/@manacommunityapp/ui-kit/src/**/*.{ts,tsx}";
```

Or import the tokens directly: `@import "@manacommunityapp/ui-kit/tokens.css";`

## Components

`Button`, `Card` (+ `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`,
`CardFooter`, `CardSection`), `Badge`, `Input`, `Textarea`, `Select`, `Label`,
`FormField`, `PageHeader`, `StatCard`, `DataTable`, `Modal`, `EmptyState`,
`Spinner`, `AppShell` and the `cn` class helper.

- Semantic tokens (`--primary`, `--card`, `--foreground`, …) come from
  `src/styles/tokens.css`; portals can override `--mana-accent*` tokens to
  theme themselves while keeping Mana identity consistent.
- `AppShell` is router-agnostic: use plain `href`s or pass `onNavigate` to
  integrate with react-router.
- Components render with Tailwind utility classes; consuming portals must
  include the installed package source in their Tailwind `@source` list.
