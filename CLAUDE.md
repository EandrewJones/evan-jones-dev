# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Personal site for evanjones.dev. One project, in `website/` — there is **no root package.json**, so `cd website` first. It is a fully static site: React Router 8 (framework mode, `ssr: false` + prerender), React 19, Tailwind CSS 4, TypeScript. Content is markdown in `website/content/`; there is no CMS.

Toolchain: Node ≥ 22.22 (`.nvmrc` at the repo root — run `nvm use`) and **pnpm** (`pnpm-lock.yaml`; `packageManager` pinned in `package.json`).

There are no tests and no CI config in this repo.

## Commands

```sh
cd website
pnpm install
pnpm dev          # react-router dev → http://localhost:5173 (client-rendered; no hydration happens here)
pnpm build        # react-router build → static site in build/client (HTML + .data per route)
pnpm preview      # sirv build/client --single 404.html → http://localhost:3000 (the only way to see the prerendered output)
pnpm typecheck    # react-router typegen && tsrs (Rust port of the TypeScript 7 compiler)
pnpm lint         # oxlint (.oxlintrc.json)
pnpm format       # oxfmt app content (pnpm format:check to verify)
```

No env vars are required. Hydration bugs only reproduce against `pnpm build && pnpm preview`, never `pnpm dev`, because in SPA mode the dev server renders purely on the client.

## Architecture

### Static generation

`react-router.config.ts` sets `ssr: false` and a `prerender()` that returns every static route plus one `/blog/<slug>` per file in `content/posts/`. Route `loader`s therefore run **only at build time** (Node), and their results are baked into `build/client/**/index.html` and `*.data` files; the browser never runs a loader. Anything in a loader may use `node:fs`. Modules named `*.server.ts` are excluded from the client bundle by React Router.

Prerendering visits `/about/` (trailing slash, mirroring `about/index.html`) while browsers visit `/about`. Any component that reads `useLocation().pathname` must pass it through `normalizePathname()` (`app/lib/utils.ts`) or the server and client will render differently. A server/client mismatch is fatal here: React discards the prerendered tree and re-renders from scratch, which also wipes the `dark` class the theme script set on `<html>` — so "the theme resets on this page" almost always means a hydration mismatch on that page. Debug with `pnpm build && pnpm preview` and the browser console.

### Content pipeline (`app/lib/content.server.ts`, `app/lib/markdown.server.ts`)

- `content/{home,about,blog,research,open-source}.md` — page bodies / list intros, no frontmatter. `getPage(name)`.
- `content/posts/<slug>.md` — `getPosts()` / `getPost(slug)`. Frontmatter: `title`, `description`, `publishedAt`, `image`, `categories[]`. Sorted by `publishedAt` desc.
- `content/research/<slug>.md` — `getResearchProjects()`. Frontmatter: `title`, `subtitle`, `authors`, `status` (`Working Paper` | `Published`), `publication`, `datePublished`, `link`, `manuscript`, `slides`, `image`, `categories[]`. Body is the card description. Sorted by `datePublished` desc.
- `content/open-source/<slug>.md` — `getOpenSourceProjects()`. Frontmatter: `title`, `role`, `organization`, `github`, `priority`, `image`, `categories[]`. Sorted by `priority` asc, then title.

Frontmatter is parsed with `gray-matter`; date-like values may arrive as `Date` objects if unquoted, which `optionalString` normalizes. `image`/`manuscript`/`slides` are absolute paths into `public/` (`/images/content/...`, `/files/...`); image dimensions are read from PNG/JPEG/GIF headers by `app/lib/image-size.server.ts` (other formats throw).

`renderMarkdown()` is one unified pipeline: remark-parse → remark-gfm → remark-rehype → rehype-slug → (collect TOC) → rehype-autolink-headings (appends `a.heading-anchor` with an inline link icon) → rehype-stringify. It returns `{ html, text, toc, wordCount }`. Heading ids are GitHub-style slugs of the heading text, so `TableOfContentsInset` links (`#<id>`) and heading anchors always agree. `components/Markdown.tsx` renders the HTML via `dangerouslySetInnerHTML` and adds a delegated click handler on `a.heading-anchor` that copies the URL and shows a toast. Heading anchor styling lives at the bottom of `app/app.css`.

### Routes

`app/routes.ts` is an explicit route config (not file-system routing). Each route module exports `meta`, `loader`, and a default component typed with the generated `Route.*` types from `./+types/<name>` (`react-router typegen`, run by `pnpm typecheck` and the dev server; output in `.react-router/`, gitignored). Use `loaderData` (not `data`) in `meta` and components — that is the React Router 8 name.

List pages (`blog`, `research`, `open-source`) share `useCategorySearch(items, tags)` (`app/hooks/`) + `CategorySearchAndFilter`, which need items shaped as `SearchableDocument` (`title`, `description`, `categories: string[]`) for `filterDocuments()`.

### Adding a top-level page
1. Route module in `app/routes/` and an entry in `app/routes.ts`.
2. Entry in `navLinks` in `app/lib/navigation.ts`. `BreadcrumbHeader` derives the page `<h1>` from `navLinks`, so there is no separate title map.
3. If it has a markdown body, add `content/<name>.md` and extend the `getPage` name union.

### Layout & theming
- `root.tsx` exports React Router's document `Layout`, which wraps routes in `components/layout/Layout` (fixed `Header`, fixed left `Sidebar`, `<main>` with `BreadcrumbHeader` + route). Routes render their right-hand column by including `<Aside>` as a sibling of the main content; `Aside` is fixed-position and `xl`+ only.
- `<body>` carries Tailwind `prose` classes, so markdown output is styled by `@tailwindcss/typography`. UI regions (`Navigation`, `Aside`) opt out with `not-prose`; without it, prose `li`/`p` margins leak into components (in Tailwind 4 the plugin's `:where()` rules beat `m-0`).
- Dark mode has no React state. `app/lib/theme.ts` exports an inline script (injected in `<head>` by `root.tsx`) that sets `.dark` on `<html>` before paint from `localStorage.theme`, falling back to `prefers-color-scheme`, and a `toggleTheme()` that flips the class and persists it. `<html>` has `suppressHydrationWarning` because React never owns that class. Anything theme-dependent uses `dark:` variants (e.g. `Logo` renders both PNGs with `dark:hidden` / `dark:block`).
- Tailwind 4 config is CSS-only in `app/app.css`: raw color tokens on `:root` / `.dark`, mapped to utilities in `@theme inline` (shadcn-style), `@custom-variant dark`, `@plugin '@tailwindcss/typography'`, `tw-animate-css` for Radix animations. `max-w-8xl` comes from `--container-8xl`.
- Transitions never animate colors, so a theme switch is instant everywhere: cards use `transition-[transform,box-shadow] duration-300`, the mode toggle icons `transition-transform`, tags `transition-opacity`. Don't add `transition-all` or `transition-colors`.
- shadcn/ui-derived components live in `app/components/ui/` (`button`, `separator`, `navigation-menu`, `tag`, `toast`, `toaster`, `use-toast`). Sidebar links are Radix `NavigationMenuLink asChild` around React Router `<Link>` for client-side navigation; don't pass Radix's `active` prop — its `data-[active]` style paints a grey block over the row highlight. Brand icons (GitHub, LinkedIn, X) are inline SVGs in `components/brand/BrandIcons.tsx` because lucide dropped brand icons.

## Conventions

- Path alias `~/` → `website/app/`. `tsconfig` has `verbatimModuleSyntax`, so type-only imports must use `import type`.
- oxfmt (`website/.oxfmtrc.json`, Prettier-compatible): 4-space indent, no semicolons, single quotes, `arrowParens: avoid`, 80 cols. `embeddedLanguageFormatting` is `off` so code samples and YAML frontmatter in `content/` are never rewritten — formatting them would change published posts.
- oxlint (`website/.oxlintrc.json`) was migrated rule-for-rule from the old ESLint config (`@eslint/js` recommended, `typescript-eslint` recommended, React hooks + React Compiler rules) with `typescript/no-explicit-any` off. It prints nothing when clean. Type checking uses `tsrs`; the `typescript` package stays installed because React Router's tooling needs it, and `npx tsc` is still TypeScript 5.x, so call `tsrs` explicitly.
- Commit messages follow Conventional Commits with a scope, e.g. `feat(content): ...`, `fix(blog): ...`, `build(deps): ...`.
- Deploy target is the `build/client` directory on a static host (Cloudflare Pages). Unknown paths must be served `404.html` (Pages does this automatically when the file exists), which `buildEnd` in `react-router.config.ts` copies from the prerendered catch-all route `routes/not-found.tsx`. Don't serve `__spa-fallback.html` for unknown paths: it is the shell rendered at `/`, so it fails hydration there and resets the theme. `pnpm preview` serves `404.html` as its fallback to match.
