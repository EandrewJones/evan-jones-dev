# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Personal site for evanjones.dev: a single project at the repo root (it used to live in `website/` beside a Sanity studio). It is a fully static site: React Router 8 (framework mode, `ssr: false` + prerender), React 19, Tailwind CSS 4, TypeScript. Content is markdown in `content/`; there is no CMS.

Toolchain: Node ≥ 22.22 (`.nvmrc` at the repo root — run `nvm use`) and **pnpm** (`pnpm-lock.yaml`; `packageManager` pinned in `package.json`).

Unit tests use Vitest (`app/**/*.test.{ts,tsx}`, Node environment, `vitest.config.ts`). There is no CI config in this repo.

## Commands

```sh
pnpm install
pnpm dev          # react-router dev → http://localhost:5173 (client-rendered; no hydration happens here)
pnpm build        # react-router build → static site in build/client (HTML + .data per route)
pnpm preview      # sirv build/client --single 404.html → http://localhost:3000 (the only way to see the prerendered output)
pnpm typecheck    # react-router typegen && tsrs (Rust port of the TypeScript 7 compiler)
pnpm lint         # oxlint (.oxlintrc.json)
pnpm format       # oxfmt app content (pnpm format:check to verify)
pnpm test         # vitest run
```

No env vars are required. Hydration bugs only reproduce against `pnpm build && pnpm preview`, never `pnpm dev`, because in SPA mode the dev server renders purely on the client.

## Architecture

### Static generation

`react-router.config.ts` sets `ssr: false` and a `prerender()` that returns every static route plus one `/blog/<slug>` per file in `content/posts/`. Route `loader`s therefore run **only at build time** (Node), and their results are baked into `build/client/**/index.html` and `*.data` files; the browser never runs a loader. Anything in a loader may use `node:fs`. Modules named `*.server.ts` are excluded from the client bundle by React Router.

Prerendering visits `/about/` (trailing slash, mirroring `about/index.html`) while browsers visit `/about`. Any component that reads `useLocation().pathname` must pass it through `normalizePathname()` (`app/lib/utils.ts`) or the server and client will render differently. A server/client mismatch is fatal here: React discards the prerendered tree and re-renders from scratch (a visible flash, lost scroll position). Anything random, time-based or browser-only (canvas, `localStorage`, `matchMedia`) must run in `useEffect` or behind `useSyncExternalStore` with a server snapshot. Debug with `pnpm build && pnpm preview` and the browser console.

### Content pipeline (`app/lib/content.server.ts`, `app/lib/markdown.server.ts`)

- `content/{home,about,blog,research,open-source}.md` — page bodies / list intros, no frontmatter. `getPage(name)`.
- `content/posts/<slug>.md` — `getPosts()` / `getPost(slug)`. Frontmatter: `title`, `description`, `publishedAt`, `image`, `categories[]`. Sorted by `publishedAt` desc.
- `content/research/<slug>.md` — `getResearchProjects()`. Frontmatter: `title`, `subtitle`, `authors`, `status` (`Working Paper` | `Published`), `publication`, `datePublished`, `link`, `manuscript`, `slides`, `image`, `categories[]`. Body is the card description. Sorted by `datePublished` desc.
- `content/open-source/<slug>.md` — `getOpenSourceProjects()`. Frontmatter: `title`, `role`, `organization`, `github`, `priority`, `image`, `categories[]`. Sorted by `priority` asc, then title.

Frontmatter is parsed with `gray-matter`; date-like values may arrive as `Date` objects if unquoted, which `optionalString` normalizes. `image`/`manuscript`/`slides` are absolute paths into `public/` (`/images/content/...`, `/files/...`); image dimensions are read from PNG/JPEG/GIF headers by `app/lib/image-size.server.ts` (other formats throw).

`renderMarkdown()` is one unified pipeline: remark-parse → remark-gfm → remark-directive (widgets, below) → remark-rehype → rehype-slug → (collect TOC) → rehype-autolink-headings (appends `a.heading-anchor` with an inline link icon) → Shiki (`tokyo-night`; app.css lifts its comment colour to a readable contrast), then the hast tree is split at widgets and stringified with `hast-util-to-html`. It returns `{ html, segments, text, toc, wordCount }`. Heading ids are GitHub-style slugs of the heading text, so `TableOfContentsInset` links (`#<id>`) and heading anchors always agree. `components/Markdown.tsx` renders the HTML via `dangerouslySetInnerHTML` and adds a delegated click handler on `a.heading-anchor` that copies the URL and shows a Sonner toast (or asks the reader to copy it when the clipboard refuses). Heading anchor styling lives at the bottom of `app/app.css`.

### Post widgets (`app/widgets/`)

A post embeds an interactive React widget with a leaf directive on its own line: `::widget{name="slot-rule"}`; other attributes become string props (`initial="none"`). Every other directive (`:time`, `::note`, `:::aside`) is put back as its exact source text, so prose with colons renders as before. An unknown or missing name fails the build, naming the post's file. `renderMarkdown` returns `segments` (HTML runs and widget references) for `Markdown`, and `html` with each widget replaced by its caption, for consumers that can't run widgets (pages, research, open source). Posts carry `segments`; `Markdown` renders HTML runs in `display: contents` wrappers (one prose flow; the heading-anchor handler still covers them) and each widget as a `React.lazy` component from `registry.ts` inside `Suspense`, with a `WidgetFrame` of the widget's reserved height as the fallback.

To add a widget: its name and caption in `names.ts` (no React imports; the server pipeline reads it), a lazy entry and `min-h-*` classes in `registry.ts` (measure the widget at 375px and 1280px wide; the fallback uses them, so client-side navigation doesn't shift), and a component that renders inside `WidgetFrame`. Its first render must be deterministic (the prerender rule above): initial state comes from props only. Copy that describes CambiumDB names the cambiumdb commit it was checked against.

Widgets so far: `slot-rule`, `state-machine` (the owner's states and transitions; data in `state-machine/model.ts`), `sim-replay` (`scenario="<id>"`, a captioned run) and `sim-sandbox`.

**Simulator widgets** (`app/widgets/sim/`) run the real CambiumDB engine, compiled to wasm and installed from a cambiumdb GitHub release under a versioned alias (`cambiumdb-wasm-0.1` in `package.json`). Every run is a `Scenario` that names its engine version (`sim: '0.1'`); `load.ts` maps versions to packages, so a post keeps replaying exactly as written after a newer engine arrives: install it beside the old one as `cambiumdb-wasm-X.Y` and add it to `IMPORTERS`, never replace an installed version. The `.wasm` loads only when the reader presses Start (never during prerender or hydration). `SimRunner` steps a session and keeps its history; going back rebuilds the run from the scenario, since the engine is deterministic. Sandbox crashes, pauses and forced faults become scenario overrides at the current step, so "Copy scenario" gives a file `cambiumdb-sim replay --scenario` reproduces. Sandbox runs stop at 20,000 engine steps (a high crash rate otherwise never settles and exhausts the 4 GB wasm heap). To add a guided replay, add a `GuidedScenario` in `sim/scenarios/` and register it in `index.ts`; each caption names Run step `n` and an event kind in that step, and `scenarios.test.ts` runs every scenario against the engine, so a new engine version that moves the story fails the test, not the post. Tests load the engine synchronously in Node through `sim/test-engine.ts`.

Widgets are inline in the prerendered HTML because `app/entry.server.tsx` (build time only) waits for all content and sets `progressiveChunkSize: Infinity`; React's default would stream the fallback and swap the content in by script, and `buildEnd` fails the build if any page has such an outlined boundary. On hydration React keeps the server HTML until the widget's chunk loads.

### Routes

`app/routes.ts` is an explicit route config (not file-system routing). Each route module exports `meta`, `loader`, and a default component typed with the generated `Route.*` types from `./+types/<name>` (`react-router typegen`, run by `pnpm typecheck` and the dev server; output in `.react-router/`, gitignored). Use `loaderData` (not `data`) in `meta` and components — that is the React Router 8 name.

List pages (`blog`, `research`, `open-source`) share `useCategorySearch(items, tags)` (`app/hooks/`) + `CategorySearchAndFilter`, which need items shaped as `SearchableDocument` (`title`, `description`, `categories: string[]`) for `filterDocuments()`.

### SEO, crawl files and structured data

**Before every PR that touches copy or SEO code, run `/seo-review`** (`.claude/skills/seo-review/`). It runs `pnpm build && pnpm seo:check` (`scripts/seo-check.mjs`: hard SEO/AEO requirements fail, softer issues such as description length, skipped headings, empty alt text in content and placeholder links warn), then checks the hand-written metadata that mirrors the copy (`AUTHOR` and `pages` in `app/lib/site.ts`, the `llms.txt` summary, route `keywords`) for drift.

- `app/lib/site.ts` holds the canonical origin (`SITE_URL`), the author, and `pages` (path, `<title>` and description of each top-level page). `canonicalUrl()` always adds a trailing slash (`/about/`) because Cloudflare Pages serves `about/index.html` there and 308-redirects `/about`.
- Every route's `meta` calls `pageMeta()` (`app/lib/seo.ts`), which emits the title, description, canonical, Open Graph and Twitter card tags, plus one `script:ld+json` `@graph`. React Router does not merge `meta` across routes, so each route returns the full set. Posts use frontmatter `description`, falling back to `excerpt` (the body's first ~160 chars), and their `image` as a large card; other pages use the headshot as a small card. The 404 route sets `noindex` and has no canonical. The JSON-LD builders (`personLd`, `websiteLd`, `blogPostingLd`, `scholarlyArticleLd`, `softwareLd`, `collectionLd`, `breadcrumbLd`) read only loader data and constants, so they can't cause hydration mismatches.
- `sitemap.xml`, `robots.txt`, `llms.txt` and `rss.xml` are prerendered resource routes (`app/routes/{sitemap,robots,llms,rss}.ts`, with bodies in `app/lib/crawl-files.server.ts`) built from `pages` + `getPosts()`, so new posts appear in all four automatically. `buildEnd` deletes their unused `.data` files and fails the build if `sitemap.xml` and the prerendered `index.html` pages disagree. `buildEnd` also copies each page's `<route>.data` to `<route>/_.data`: pages loaded directly sit at their trailing-slash URL in history, and React Router fetches `/blog/_.data` when navigating back to `/blog/`. robots.txt deliberately allows every crawler, AI crawlers included.

### Adding a top-level page
1. Route module in `app/routes/` and an entry in `app/routes.ts`.
2. Entry in `navLinks` in `app/lib/navigation.ts`. `BreadcrumbHeader` derives the page `<h1>` from `navLinks`, so there is no separate title map. Add its title and description to `pages` in `app/lib/site.ts` and return `pageMeta()` from its `meta`; being in `pages` also puts it in the sitemap and llms.txt.
3. If it has a markdown body, add `content/<name>.md` and extend the `getPage` name union.

### Layout & theming
- The look is a dark-only "rainy Tokyo night" restyle on shadcn's **`radix-lyra`** style (preset `b50e7m0ps`: mauve base, fuchsia theme, pink charts, Geist Mono, Remix Icon, square corners). Design and decisions live in `docs/superpowers/` (planning docs, gitignored, so present only in a local checkout): `specs/2026-11-29-neon-restyle-design.md`, with the tuned visual reference in `specs/2026-11-29-neon-restyle-spike.html`.
- `root.tsx` exports React Router's document `Layout`, which wraps routes in `components/layout/Layout` (fixed `Header`, fixed left `Sidebar` at `lg`+, `BottomNav` below `lg`, `<main>` with `BreadcrumbHeader` + route). Below `lg` there is no drawer: `BottomNav` is a fixed bottom tab bar of six icons (the five pages plus a "Social links" menu that opens upward), and `Layout` pads the content so it ends at the bar's top edge. List pages render `CategorySearchAndFilter` twice: the panel in the `xl`+ aside, and a `compact` search + tag dropdown above the list below `xl` (the dropdown always opens downward, full width, height capped to the space available). Routes render their right-hand column by including `<Aside>` as a sibling of the main content; `Aside` is fixed-position and `xl`+ only. The header's contents sit in the same `max-w-8xl` container as the sidebar and aside, so the logo lines up with the nav and the 雨 sign with the aside.
- `<body>` carries `prose prose-invert`, so markdown output is styled by `@tailwindcss/typography`, overridden in app.css to 15px/1.7 Geist Mono with text capped at `80ch` (cards, code and tables keep the full column). UI regions (`Navigation`, `Aside`) opt out with `not-prose`; without it, prose `li`/`p` margins leak into components (in Tailwind 4 the plugin's `:where()` rules beat `m-0`).
- **Dark only.** There is no theme toggle, theme script or `dark:` variant; tokens live on `:root` with `color-scheme: dark`. Text is softened: `--foreground` is `oklch(0.9 0.006 326)`, not near-white, and `.prose-invert` maps body text to it and headings/links/bold to `0.94`. Neon tokens: `--neon` (fuchsia glow), `--neon-core`, `--neon-2` (cyan), `--date` (small fuchsia text at 7:1). `--input` (35% white) is for control borders, `--border` (10%) for decorative hairlines.
- Tailwind 4 config is CSS-only in `app/app.css`: tokens mapped to utilities in `@theme inline`, `@plugin '@tailwindcss/typography'`, `tw-animate-css`, and `shadcn/tailwind.css` (the `shadcn` dev dependency), which defines the custom variants the lyra components rely on (`data-horizontal`, `data-open`, `data-active`, …). Without it those classes silently do nothing (separators render 0px tall). It scans only `app/` and `content/` (`source(none)` + `@source`), so docs at the repo root can't add utilities. `max-w-8xl` comes from `--container-8xl`.
- The global `:focus-visible` neon ring is deliberately **unlayered** in app.css so it beats `outline-none` in shadcn components. Prose link underlines apply only to running text (`p`, and `li` of lists without `list-none`, outside `not-prose`).
- Never `transition-all` (it animates layout and makes regressions hard to spot); list properties, e.g. `transition-[transform,box-shadow]` on cards, `transition-[color,background-color]` on nav rows. Color transitions are fine now that there is no theme switch.
- shadcn components (`app/components/ui/`: `button`, `separator`, `navigation-menu`, `sonner`, plus the local `tag`) come from the `radix-lyra` registry via `components.json` and import the unified `radix-ui` package. Add more with `pnpm dlx shadcn@latest add <name>` — **never `shadcn init` or `apply`**, which overwrite `app/lib/utils.ts`. After adding, fix what the CLI gets wrong for this repo: imports of `cn` from the npm package `cn` → `~/lib/utils`, `next-themes` (pass `theme="dark"`), `transition-all`, and `dark:` prefixes. Sidebar links are Radix `NavigationMenuLink asChild` around React Router `<Link>`; don't pass Radix's `active` prop — set `aria-current` from `normalizePathname` instead, and override the trigger style's `focus:bg-muted` (Chrome focuses links on click, which would grey out the lit row). Icons are Remix Icon (`@remixicon/react`); brand marks (GitHub, LinkedIn, X) are inline SVGs in `components/brand/BrandIcons.tsx`.
- Fonts are self-hosted via `@fontsource`: Geist Mono (all text) and Monoton (logo only). The logo is live text (`components/brand/Logo.tsx`) with a CSS neon glow that flickers on once (`power-on`, off under reduced motion).
- **Rain.** The 雨 sign (`components/brand/RainSign.tsx`) is the rain switch: `useRainPreference()` (`app/hooks/`) stores `localStorage.rain = 'off'` and uses a server snapshot of "on", so prerendered HTML always shows rain and a stored "off" applies after hydration. Atmosphere lives in `components/atmosphere/`: `Fog` and `Drizzle` are pure CSS; `RainGlass` mounts `lib/rain-glass.ts` (a canvas simulation) in an effect, pauses in hidden tabs, draws one still frame under reduced motion, and stays out of the text: `RainGlass` writes `<main>`'s left/right edges into `--text-l`/`--text-r`, and the `.atmo-drops` mask fades only the drops (not the haze, which would show bands) to 30% over the column with long ramps; on phones the drops are drawn at 30%. The fog is static on phones (no blur, no drift) to spare the GPU. The profile panel on Home and About (`components/ProfileInset.tsx`) is a deck of trading cards (Evan, Coco the dog, Bryce the cat) that flips on tap, arrows, arrow keys or swipe; Evan's card is on top in the prerendered HTML (card copy is the `CARDS` array), hidden cards are `inert`, styles live under "Profile card deck" in app.css. Favicons (`public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`) are the 雨 sign.

## Conventions

- Path alias `~/` → `app/`. `tsconfig` has `verbatimModuleSyntax`, so type-only imports must use `import type`.
- oxfmt (`.oxfmtrc.json`, Prettier-compatible): 4-space indent, no semicolons, single quotes, `arrowParens: avoid`, 80 cols. `embeddedLanguageFormatting` is `off` so code samples and YAML frontmatter in `content/` are never rewritten — formatting them would change published posts.
- oxlint (`.oxlintrc.json`) was migrated rule-for-rule from the old ESLint config (`@eslint/js` recommended, `typescript-eslint` recommended, React hooks + React Compiler rules) with `typescript/no-explicit-any` off. It prints nothing when clean. Type checking uses `tsrs`; the `typescript` package stays installed because React Router's tooling needs it, and `npx tsc` is still TypeScript 5.x, so call `tsrs` explicitly.
- Commit messages follow Conventional Commits with a scope, e.g. `feat(content): ...`, `fix(blog): ...`, `build(deps): ...`.
- Deploy target is the `build/client` directory on a static host (Cloudflare Pages). Unknown paths must be served `404.html` (Pages does this automatically when the file exists), which `buildEnd` in `react-router.config.ts` copies from the prerendered catch-all route `routes/not-found.tsx`. Don't serve `__spa-fallback.html` for unknown paths: it is the shell rendered at `/`, so it fails hydration there and React re-renders the page from scratch. `pnpm preview` serves `404.html` as its fallback to match.
