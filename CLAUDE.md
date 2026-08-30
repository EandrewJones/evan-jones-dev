# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Personal site for evanjones.dev. Two independent projects with **no root package.json** — always `cd` into the one you're working on:

- `website/` — Remix v2 (classic compiler, not Vite) + React 18 + Tailwind + shadcn/ui frontend. Uses **yarn** (`yarn.lock`).
- `studio/` — Sanity v3 Content Studio that defines the content schema and edits the data the website reads. Uses **npm** (`package-lock.json`).

Both talk to the same Sanity project (`vewn1j5f`, dataset `production`). The studio hardcodes those in `sanity.config.ts` / `sanity.cli.ts`; the website reads them from env vars.

There are no tests and no CI config in this repo.

## Commands

### website/
```sh
yarn install
yarn dev          # remix dev --manual, serves on http://localhost:3000
yarn build        # remix build → build/ and public/build/
yarn start        # remix-serve ./build/index.js
yarn typecheck    # tsc --noEmit
yarn lint         # eslint --fix over ts/tsx/js/jsx (auto-fixes in place)
yarn format       # prettier --write app
```

Required env vars (put in `website/.env`, which is gitignored) — startup throws if any are missing:
- `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET`, `SANITY_STUDIO_URL` (defaults to `http://localhost:3333`)
- `SANITY_STUDIO_STEGA_ENABLED` — must be the literal string `true`; `app/sanity/projectDetails.ts` throws when it is falsy, so `false` is currently not a working value.
- `SESSION_SECRET` — for the theme cookie session (`app/sessions.server.tsx`).

### studio/
```sh
npm install
npm run dev              # sanity dev, serves on http://localhost:3333
npm run build            # sanity build → dist/
npm run deploy           # sanity deploy (hosted studio)
npm run deploy-graphql
```

## Architecture

### Data flow: Sanity → Remix route → live preview

Every content route follows the same pattern (see `app/routes/research.tsx` or `blog.$slug.tsx`):

1. **Server loader** calls `loadQuery(QUERY, params)` from `~/sanity/loader.server` and returns `json({ initial, query, params, ...derived })`.
2. **Component** calls `useQuery(query, params, { initial })` from `~/sanity/loader` to get `{ data, loading }`. The `// @ts-expect-error` on `initial` is expected — Remix's `JsonifyObject` wraps the outer object while `useQuery` wants it inside; don't try to "fix" it.
3. Render from `data`, not from `initial` — `useQuery` is what lets Sanity's Presentation tool live-update the page.

The Sanity plumbing in `app/sanity/`:
- `projectDetails.ts` — reads config from `process.env` on the server and `window.ENV` in the browser. `root.tsx` injects `window.ENV` via an inline script.
- `client.ts` — a **stega-enabled** client (`@sanity/client/stega`). Do not import it into client components unless lazy-loaded; it bloats the bundle.
- `loader.ts` — `createQueryStore({ client: false, ssr: true })`, exports `useQuery` / `useLiveMode`. Isomorphic.
- `loader.server.ts` — binds the stega client to the store and exports `loadQuery`. Server only.
- `queries.ts` — all GROQ queries. `homePage` / `aboutPage` are treated as singletons via `order(_createdAt desc)[0]`.
- `types.ts` — hand-written TS types for query results (no codegen). `SearchableDocument` is the shape `filterDocuments` requires.

Visual editing: `root.tsx` lazy-loads `VisualEditing.tsx` only when `SANITY_STUDIO_STEGA_ENABLED` is set. It enables Sanity overlays only when the page is inside an iframe (i.e. the studio's Presentation tool, configured in `studio/sanity.config.ts` to preview `http://localhost:3000`) and syncs Remix navigation with the studio. `studio/presentation/locate.ts` tells the studio which URLs a document appears on.

### Adding a Sanity content type end-to-end
1. `studio/schemas/<type>.ts` with `defineType`, then register it in `studio/schemas/index.ts`.
2. Add a GROQ query to `website/app/sanity/queries.ts` and a type to `website/app/sanity/types.ts`.
3. Add a route (below). If the list should be searchable, make it a `SearchableDocument` (title, description, `categories[]->`) and reuse `filterDocuments` + `CategorySearchAndFilter` as in `open-source.tsx` / `research.tsx` / `blog._index.tsx`.

### Adding a top-level page
Three places must change together:
1. `app/routes/<name>.tsx` (Remix flat routes; nested segments use dots, e.g. `blog._index.tsx`, `blog.$slug.tsx`).
2. `navLinks` in `app/components/layout/Navigation.tsx` (sidebar).
3. `pathToTitleMap` in `app/components/layout/BreadcrumbHeader.tsx` (page `<h1>`; hard-coded by pathname).

### Layout & theming
- `root.tsx` wraps every route in `Layout` (fixed `Header`, fixed left `Sidebar` with `Navigation`, and a `<main>` that renders `BreadcrumbHeader` + the route). The body carries Tailwind `prose` classes, so route markup is styled by `@tailwindcss/typography` by default.
- Routes render their right-hand column by including `<Aside>` as a sibling of the main content; `Aside` is `position: fixed` and only visible at `xl`+.
- Dark mode uses `remix-themes` (class-based, `darkMode: ["class"]`). Theme is stored in a signed cookie session; `app/routes/action.set-theme.ts` is the toggle endpoint and `ModeToggle.tsx` calls it. In production the cookie domain is hard-coded to `evanjones.dev`.
- shadcn/ui components live in `app/components/ui/` (config in `components.json`, aliases `~/components`, `~/lib/utils`). `cn()` in `app/lib/utils.ts` is the clsx + tailwind-merge helper.

### Rich text
Sanity `blockContent` (styles `normal`/`h1`–`h4`/`blockquote`, bullet lists, `strong`/`em`, `link` annotation, inline images) is rendered by `app/components/CustomPortableText.tsx`, which supplies custom image and heading components. Headings get `id="h<_key>"` and a copy-link button. `blog.$slug.tsx` derives the table of contents and reading time server-side by scanning body blocks whose `style` starts with `h`; keep `TableOfContentsInset.tsx` anchor hrefs and `CustomPortableText` heading ids in sync if you touch either.

## Conventions

- Path alias `~/` → `website/app/` (tsconfig + eslint import resolver).
- website Prettier: 4-space indent, no semicolons, single quotes, `arrowParens: avoid`, 80 cols. studio Prettier (in its package.json): 2-space, no semicolons, single quotes, `bracketSpacing: false`.
- Commit messages follow Conventional Commits with a scope, e.g. `feat(research-page): ...`, `build(deps): ...`, `chore(deno): ...`.
- `studio/` still carries the template name "Next Level Ops" (`package.json` name, `sanity.config.ts` title); it is this site's studio, not a separate project.
