# Neon Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle evanjones.dev into the dark-only "rainy Tokyo night" look: shadcn `radix-lyra` with Evan's preset palette, Geist Mono, a neon Monoton logo, a 雨 sign that switches the rain on and off, fog, sprite rain on glass, and `tokyo-night` code.

**Architecture:**
- **Tokens:** move to a single dark palette in `app/app.css`.
- **Components:** shadcn components come from the `radix-lyra` registry via a hand-written `components.json`. Hand-built components are restyled in place.
- **Atmosphere:** fog and drizzle are pure CSS, so they're part of the prerendered page. The rain is a canvas simulation mounted only on the client, in `useEffect`, so the prerendered HTML never changes.

**Tech Stack:** React Router 8 (static prerender), React 19, Tailwind CSS 4, shadcn `radix-lyra` on the unified `radix-ui` package, Sonner, `@remixicon/react`, `@fontsource-variable/geist-mono`, `@fontsource/monoton`, Shiki `tokyo-night`.

**Spec:** `docs/superpowers/specs/2026-11-29-neon-restyle-design.md`. Visual reference: `docs/superpowers/specs/2026-11-29-neon-restyle-spike.html` (copied in Task 0). Every "as in the spike" below means that file.

## Global Constraints

- **Location:** work in `website/` with pnpm only. Node ≥ 22.22 (`nvm use`). Never run `shadcn init` or `shadcn apply`; use only `shadcn add <component>`.
- **Dark only:**
  - No theme toggle, no `localStorage.theme` and no `dark:` variants anywhere in `app/`.
  - `color-scheme: dark` on `:root`.
- **Hydration:** prerendered HTML must equal the first client render. No `Math.random`, `Date`, `window` or canvas work during render; client-only work goes in `useEffect`. React errors #418, #423 and #425 count as failures.
- **Reduced motion:** under `prefers-reduced-motion: reduce`, nothing loops or flickers. The rain draws at most one still frame.
- **Transitions:**
  - Always list properties explicitly. Never use `transition-all`, including inside generated shadcn components.
  - Color transitions are allowed.
- **Corners:** `--radius: 0`, square corners everywhere.
- **Palette (`:root`):**
  - `--background: oklch(0.145 0.008 326)`; `--foreground: oklch(0.985 0 0)`.
  - `--card` and `--popover: oklch(0.212 0.019 322.12)`; `--card-foreground` and `--popover-foreground: oklch(0.985 0 0)`.
  - `--primary: oklch(0.452 0.211 324.591)`; `--primary-foreground: oklch(0.977 0.017 320.058)`.
  - `--secondary: oklch(0.274 0.006 286.033)`; `--secondary-foreground: oklch(0.985 0 0)`.
  - `--muted` and `--accent: oklch(0.263 0.024 320.12)`; `--muted-foreground: oklch(0.711 0.019 323.02)`; `--accent-foreground: oklch(0.985 0 0)`.
  - `--destructive: oklch(0.704 0.191 22.216)`.
  - `--border: oklch(1 0 0 / 10%)`; `--input: oklch(1 0 0 / 35%)` (audit: control borders at least 3:1); `--ring: oklch(0.542 0.034 322.5)`.
  - `--neon: oklch(0.74 0.238 322.16)`; `--neon-core: oklch(0.96 0.05 330)`; `--neon-2: oklch(0.789 0.154 211.53)`.
  - `--date: oklch(0.75 0.25 322)`.
  - Chart colors use Tailwind pink: `--chart-1` to `--chart-5` = `oklch(0.823 0.12 346.018)`, `oklch(0.718 0.202 349.761)`, `oklch(0.656 0.241 354.308)`, `oklch(0.592 0.249 0.584)`, `oklch(0.525 0.223 3.958)`.
  - Sidebar colors: copy the preset's dark `--sidebar*` values from `/tmp/claude-1000/-home-evan-repos-evan-jones-dev/287836b3-b64d-4ffb-a8cc-6970f6a1355b/scratchpad/preset/app/app.css` (`.dark` block). If that path is gone, use `--sidebar: var(--card)`, `--sidebar-primary: oklch(0.667 0.295 322.15)`, and otherwise the matching main tokens.
- **Type:**
  - Geist Mono for all text and headings.
  - Body 15px with line-height 1.7; nav and card text 14px; tags and dates 12px with letter-spacing 0.02em.
  - h1/h2/card title at 30/19/17px; search input 14px; code 13px.
  - Prose text width `max-width: 80ch` (paragraphs, lists, headings, blockquotes). Cards, `pre` and tables keep the full column width.
- **Code comment color:** `#8189b8`.
- **Commits:** Conventional Commits with a scope, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Prettier is configured: 4 spaces, no semicolons, single quotes.

## Review Focus

1. **A hydration mismatch on any route, including the 404 page.** Expected: no React #418/#423/#425, and the page keeps its prerendered DOM. Checked by `verify.mjs` on every task.
2. **`prefers-reduced-motion: reduce`.** Expected: no running CSS animations on `.fog`, `.drizzle *` or the logo, and the rain canvas stops drawing after the first frame. Tests in Tasks 5 and 6.
3. **Phone width (390px).**
   - Expected: no horizontal scroll.
   - The menu icon button toggles the drawer, with `aria-expanded` and a label that flips between "Open navigation" and "Close navigation".
   - The drawer closes when you navigate.
   - 雨 still switches the rain.
   - Tests in Tasks 5 and 6.
6. **The rain switch survives reload and doesn't break hydration.**
   - Expected: with `localStorage.rain = 'off'`, a reload shows no rain canvas or drizzle, 雨 is unlit with `aria-pressed="false"`, and there's no hydration error.
   - Tests in Task 6.
4. **Resizing the window, and hiding then showing the tab.** Expected: the rain canvas matches its box size after a resize (no stretched drops), and its loop stops while `document.hidden`. Test in Task 6.
5. **Copy-link feedback and keyboard focus.** Expected: clicking a heading anchor copies the URL and shows a Sonner toast. Every nav link, filter tag, heading anchor, the 雨 button and the menu button shows the neon focus ring. Tests in Tasks 3, 4 and 5.

---

### Task 0: Reference copy and verification harness

The repo has no tests or CI. This task builds the browser harness that every later task uses as its test.

**Files:**
- Create: `docs/superpowers/specs/2026-11-29-neon-restyle-spike.html`: a copy of `/tmp/claude-1000/-home-evan-repos-evan-jones-dev/287836b3-b64d-4ffb-a8cc-6970f6a1355b/scratchpad/rain-spike.html`.
- Create: `/tmp/claude-1000/-home-evan-repos-evan-jones-dev/287836b3-b64d-4ffb-a8cc-6970f6a1355b/scratchpad/verify.mjs`. It's not committed. Call this path `$VERIFY` below.

**Interfaces:**
- Produces: `node $VERIFY [--reduced-motion] [--shots DIR] [--expect 'label|route|viewport|js-expression']...`. It exits 1 if any check fails.

- [ ] **Step 1: Copy the spike into the repo.** Command: `cp /tmp/claude-1000/-home-evan-repos-evan-jones-dev/287836b3-b64d-4ffb-a8cc-6970f6a1355b/scratchpad/rain-spike.html docs/superpowers/specs/2026-11-29-neon-restyle-spike.html`.
- [ ] **Step 2: Write `$VERIFY`.** It drives Chromium at `~/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome` over CDP, using Node 22's global `WebSocket`. Start it with `--headless=new --no-sandbox --remote-debugging-port=<port>`.
  - **Pages:** it visits `http://localhost:3000` plus each of `/`, `/about`, `/blog`, `/research`, `/open-source`, `/blog/how-to-conceptualize-remix-vs-react` and `/does-not-exist`.
  - **Viewports:** desktop is 1440×900, set with `Emulation.setDeviceMetricsOverride`. Phone is 390×844 with `mobile: true`.
  - **Before checking:** it waits 2s after each load.
  - **Fails on:**
    - any `Runtime.exceptionThrown`
    - any console error containing `#418`, `#423`, `#425` or `Hydration`
    - `document.documentElement.scrollWidth > innerWidth`
    - any `--expect` whose route (or `*`) and viewport (`desktop`, `phone` or `*`) match and whose expression isn't `true`
  - **`--reduced-motion`** calls `Emulation.setEmulatedMedia` with `prefers-reduced-motion: reduce`.
  - **`--shots`** saves a PNG of each page at each viewport.
  - **Output:** one line per page, `PASS`/`FAIL route viewport reason`, then a summary.
- [ ] **Step 3: Run it against `main`'s build.** Command: `cd website && pnpm build && (pnpm preview &) && sleep 3 && node $VERIFY --expect "h1|*|*|!!document.querySelector('h1')"`. Expected: every line PASS (14 pages), exit 0. If something fails here, the harness is wrong, not the site: fix the harness.
- [ ] **Step 4: Commit the reference copy.**
```bash
git add docs/superpowers/specs/2026-11-29-neon-restyle-spike.html
git commit -m "docs(website): keep the restyle spike as visual reference"
```

---

### Task 1: Dark-only foundation (palette, type, prose)

**Files:**
- Create: `website/components.json`
- Modify: `website/app/app.css`, `website/app/root.tsx`
- Modify, removing `font-serif` and `dark:`:
  - `app/routes/not-found.tsx`
  - `app/components/{OpenSourceProjects,CategorySearchAndFilter,Posts,Post,TableOfContentsInset,ProfileInset,ResearchProjects}.tsx`
  - `app/components/layout/BreadcrumbHeader.tsx`
  - `app/components/brand/Logo.tsx` (`dark:` only; Task 5 rewrites it)
- Delete: `website/app/lib/theme.ts`, `website/app/components/brand/ModeToggle.tsx`. Also remove the `<ModeToggle />` usage and import in `components/layout/Header.tsx`.
- Dependencies: add `@fontsource-variable/geist-mono`.

**Interfaces:**
- Produces:
  - CSS custom properties from Global Constraints, all on `:root`.
  - Tailwind utilities `bg-neon`, `text-neon`, `text-neon-core`, `text-neon-2`, `text-date`, `border-input`, `font-mono` and `font-heading`. Register `--color-neon`, `--color-neon-core`, `--color-neon-2`, `--color-date`, `--font-mono`, `--font-heading` and the chart and sidebar colors in `@theme inline`.
  - Remove `--font-serif` and `--font-sans`.

- [ ] **Step 1: Run the failing checks.**
```
node $VERIFY \
  --expect "dark-only|*|*|getComputedStyle(document.documentElement).colorScheme==='dark' && !document.querySelector('script:not([src])')?.textContent.includes('localStorage')" \
  --expect "bg|*|*|getComputedStyle(document.body).backgroundColor.startsWith('oklch(0.145')" \
  --expect "mono|*|*|getComputedStyle(document.querySelector('h1')).fontFamily.includes('Geist Mono')" \
  --expect "body15|/about|desktop|getComputedStyle(document.querySelector('main p')).fontSize==='15px'" \
  --expect "measure|/about|desktop|document.querySelector('main p').getBoundingClientRect().width <= 80*9.1"
```
  Expected: FAIL on dark-only, bg, mono, body15 and measure.
- [ ] **Step 2: Write `components.json`.**
  - Values: `style: "radix-lyra"`, `rsc: false`, `tsx: true`, `tailwind: { config: "", css: "app/app.css", baseColor: "mauve", cssVariables: true, prefix: "" }`, `iconLibrary: "remixicon"`.
  - Aliases: `components: "~/components"`, `utils: "~/lib/utils"`, `ui: "~/components/ui"`, `lib: "~/lib"`, `hooks: "~/hooks"`.
- [ ] **Step 3: Rewrite the tokens in `app.css`.**
  - Put the Global Constraints palette on `:root` with `color-scheme: dark`. Delete the `.dark` block and `@custom-variant dark`.
  - `@import '@fontsource-variable/geist-mono'`; `--font-mono: 'Geist Mono Variable', ui-monospace, monospace`; `--font-heading: var(--font-mono)`; `html { font-family: var(--font-mono) }`.
  - Keep `--container-8xl: 1440px`.
  - Base rules:
    - `::selection { background: color-mix(in oklch, var(--neon) 35%, transparent) }`
    - `:focus-visible { outline: 1px solid var(--neon); outline-offset: 2px; box-shadow: 0 0 0 3px color-mix(in oklch, var(--neon) 30%, transparent), 0 0 14px color-mix(in oklch, var(--neon) 45%, transparent) }`
    - `::placeholder { color: var(--muted-foreground) }`
- [ ] **Step 4: Update the prose and `<head>` in `root.tsx`.**
  - `<body>` classes become `prose prose-invert max-w-none bg-background text-foreground`.
  - Drop `max-md:prose-sm`, `dark:prose-invert` and `prose-headings:font-serif`.
  - Remove: the theme `<script>`, `suppressHydrationWarning`, the Google Fonts `links` (Bungee and Fauna One), and the `font-serif` in `ErrorBoundary`.
  - In `app.css`, set:
    - `.prose { font-size: 15px; line-height: 1.7 }`
    - prose h1 30px, h2 19px
    - `.prose :where(p, ul, ol, h1, h2, h3, h4, blockquote):not(:where(.not-prose *)) { max-width: 80ch }`
    - `.prose h2::before { content: '> '; color: color-mix(in oklch, var(--neon) 70%, transparent) }`
    - `.prose pre { font-size: 13px }`
  - Use `@layer` or specificity so these beat `@tailwindcss/typography`'s `:where()` rules.
- [ ] **Step 5: Remove every `font-serif` and `dark:` class** in the listed files. Headings inherit the mono font. Labels that used `font-serif font-semibold uppercase` become `font-semibold uppercase tracking-[0.08em] text-xs`.
- [ ] **Step 6: Run the checks.** Command: `pnpm typecheck && pnpm lint && pnpm build`, then restart preview and rerun the Step 1 command. Expected: all PASS, and `grep -rn "dark:\|font-serif\|theme'" app` prints nothing.
- [ ] **Step 7: Commit.** Use `feat(website): dark-only preset palette, Geist Mono and reading measure`.

---

### Task 2: tokyo-night code blocks

**Files:** Modify `website/app/lib/markdown.server.ts` (the `rehypeShiki` options) and the Shiki block at the bottom of `website/app/app.css`.

- [ ] **Step 1: Run the failing check.** Command: `node $VERIFY --expect "tokyo|/blog/how-to-conceptualize-remix-vs-react|desktop|getComputedStyle(document.querySelector('pre.shiki')).backgroundColor==='rgb(26, 27, 38)'" --expect "comment|/blog/how-to-conceptualize-remix-vs-react|desktop|[...document.querySelectorAll('pre.shiki span')].some(s=>getComputedStyle(s).color==='rgb(129, 137, 184)')"`. Expected: FAIL (comment passes only if the post has a `//` comment, which it does).
- [ ] **Step 2: Switch Shiki to a single theme.** Use `rehypeShiki` with `{ theme: 'tokyo-night' }`. Delete the `.shiki` / `.dark .shiki` variable rules and keep `pre.shiki { border: 1px solid var(--border) }`. Remap the stock comment color: `.shiki span[style*="#565F89" i] { color: #8189b8 !important }`.
- [ ] **Step 3: Rebuild and rerun Step 1.** Expected: PASS.
- [ ] **Step 4: Commit.** Use `feat(blog): tokyo-night code blocks with readable comments`.

---

### Task 3: radix-lyra components, Sonner and Remix Icon

**Files:**
- Regenerate: `website/app/components/ui/{button,separator,navigation-menu}.tsx` via `pnpm dlx shadcn@latest add button separator navigation-menu sonner --overwrite`
- Create: `website/app/components/ui/sonner.tsx` (generated)
- Delete: `website/app/components/ui/{toast.tsx,toaster.tsx,use-toast.ts}`
- Modify: `website/app/root.tsx` (`<Toaster />` from `~/components/ui/sonner`), `website/app/components/Markdown.tsx`, `website/app/lib/navigation.ts`, `website/app/components/Post.tsx`, `website/app/components/layout/Header.tsx`
- Dependencies:
  - Remove `@radix-ui/react-navigation-menu`, `@radix-ui/react-separator`, `@radix-ui/react-slot`, `@radix-ui/react-toast`, `lucide-react` and `next-themes` (if `shadcn add` installed it).
  - Add `radix-ui`, `sonner` and `@remixicon/react` (`shadcn add` adds most of these).

**Interfaces:**
- Consumes: `components.json` (Task 1).
- Produces:
  - `import { toast } from 'sonner'`, with `<Toaster />` exported from `~/components/ui/sonner`.
  - `NavLink.icon` stays `ComponentType<{ size?: number; className?: string }>`. Remix icons satisfy it.

- [ ] **Step 1: Run the failing checks.**
```
node $VERIFY \
  --expect "no-lucide|*|*|!document.querySelector('svg.lucide')" \
  --expect "toast|/blog/how-to-conceptualize-remix-vs-react|desktop|(async()=>{const a=document.querySelector('a.heading-anchor');a.click();await new Promise(r=>setTimeout(r,400));return !!document.querySelector('[data-sonner-toast]')})()"
```
  Expected: FAIL on both. The harness must `await` promise results.
- [ ] **Step 2: Run `shadcn add`** with the command in Files.
  - In each generated file, replace `transition-all` with explicit properties (`transition-[color,background-color,border-color,box-shadow]` for buttons and menu triggers).
  - In `sonner.tsx`, delete the `next-themes` import and `useTheme`, and pass `theme="dark"`.
  - Don't pass Radix's `active` prop to `NavigationMenuLink` (see CLAUDE.md).
  - Run `grep -rn "transition-all\|next-themes" app`. Expected: no output.
- [ ] **Step 3: Rewrite the copy handler in `Markdown.tsx`** to call `toast('Link copied to clipboard!', { description: url, duration: 1500 })`, and remove `useToast`.
- [ ] **Step 4: Replace the icons.**
  - In `navigation.ts`: `RiHome5Line` (Home), `RiUser3Line` (About), `RiQuillPenLine` (Blog), `RiGitBranchLine` (Open Source), `RiFlaskLine` (Research).
  - In `Post.tsx`: `RiTimerLine` and `RiEditLine`.
  - In `Header.tsx`: `RiMenuLine` and `RiCloseLine`. Task 5 replaces these anyway.
- [ ] **Step 5: Remove the old packages.** Command: `pnpm remove @radix-ui/react-navigation-menu @radix-ui/react-separator @radix-ui/react-slot @radix-ui/react-toast lucide-react`. Then run `pnpm typecheck && pnpm lint && pnpm build`, rerun Step 1 and the full `node $VERIFY`. Expected: all PASS.
- [ ] **Step 6: Commit.** Use `feat(website): radix-lyra components, sonner toasts and remix icons`.

---

### Task 4: Hand-built components in Lyra style with neon states

**Files:**
- Modify:
  - `website/app/components/layout/Navigation.tsx`
  - `website/app/components/ui/tag.tsx`
  - `website/app/components/{Posts,ResearchProjects,OpenSourceProjects,CategorySearchAndFilter,TableOfContentsInset,ProfileInset}.tsx`
  - `website/app/app.css` (prose link and heading-anchor rules)

**Interfaces:**
- Consumes: the tokens and utilities from Task 1.

- [ ] **Step 1: Run the failing checks.**
```
node $VERIFY \
  --expect "active-bar|/blog|desktop|getComputedStyle(document.querySelector('#sidebar [aria-current=page]').parentElement,'::before').backgroundColor!=='rgba(0, 0, 0, 0)' || getComputedStyle(document.querySelector('#sidebar [aria-current=page]').parentElement).borderLeftColor.includes('0.74')" \
  --expect "date12|/blog|desktop|getComputedStyle(document.querySelector('main time')).fontSize==='12px'" \
  --expect "card17|/blog|desktop|getComputedStyle(document.querySelector('main li strong')).fontSize==='17px'" \
  --expect "nav14|*|desktop|getComputedStyle(document.querySelector('#sidebar a')).fontSize==='14px'" \
  --expect "no-transition-all|*|*|![...document.querySelectorAll('*')].some(e=>getComputedStyle(e).transitionProperty==='all' && getComputedStyle(e).transitionDuration!=='0s')"
```
  Expected: FAIL on several. React Router's `<Link>` sets `aria-current="page"` on the active link; if it doesn't, set it explicitly in `Navigation.tsx`.
- [ ] **Step 2: Restyle the sidebar nav (`Navigation.tsx`).**
  - The panel is a hairline `border` over `bg-background/60 backdrop-blur-sm`.
  - Items are 14px and use `text-muted-foreground hover:text-foreground` with `transition-[color,background-color]`.
  - The active item gets `text-foreground`, `bg-neon/10`, and a 2px left bar in `--neon` with `box-shadow: 0 0 6px var(--neon), 0 0 14px var(--neon)`, as in the spike's `nav.side a[aria-current="page"]::before`.
- [ ] **Step 3: Restyle the cards (Posts, Research, OpenSource).**
  - Hairline border, `bg-card/85`, square corners.
  - Hover: `transition-[transform,box-shadow] duration-300` with `hover:-translate-y-1` and `hover:shadow-[0_10px_30px_-12px_color-mix(in_oklch,var(--neon)_55%,transparent)]`. Static cards (no link) don't lift.
  - Date: `text-date text-xs tracking-[0.02em]` (12px). Title: 17px bold mono. Description: 14px `text-muted-foreground`, no max-width.
  - Tags (`li`): 12px with tracking 0.02em, `text-chart-2` (pink 400), hairline border.
- [ ] **Step 4: Restyle the filter and aside panels.**
  - Filter tags (`ui/tag.tsx`) are toggle buttons:
    - Base: `border-input`, 12px.
    - `aria-pressed=true`: `bg-primary text-primary-foreground`.
    - Hover: `text-foreground`.
    - Transition: `transition-[color,background-color,opacity]`.
  - The search `input` in `CategorySearchAndFilter` is 14px with `border-input`.
  - TOC and Profile insets share the nav's panel style. Labels are `text-xs uppercase tracking-[0.08em] text-muted-foreground`.
- [ ] **Step 5: Style the prose links in `app.css`.**
  - `.prose :where(p, li) a:not(.heading-anchor)`: no text-decoration, a 1px `--neon` underline drawn with `background: linear-gradient(var(--neon), var(--neon)) 0 100% / 100% 1px no-repeat`, and `transition-[color,text-shadow]`.
  - Hover: `color: var(--neon-core); text-shadow: 0 0 8px var(--neon)`.
  - Heading anchors use `color: var(--neon)`.
- [ ] **Step 6: Check keyboard focus (Review Focus 5).** Add `--expect "focus-ring|/blog|desktop|(()=>{const t=document.querySelector('#sidebar a');t.focus();return getComputedStyle(t).outlineStyle==='solid'})()"`. Then run `pnpm typecheck && pnpm lint && pnpm build`, rerun all Step 1 checks plus this one, and run `--shots /tmp/claude-1000/-home-evan-repos-evan-jones-dev/287836b3-b64d-4ffb-a8cc-6970f6a1355b/scratchpad/shots-t4` and look at the blog, about and research shots at both widths. Expected: all PASS, and the shots match the spike's panel and card look.
- [ ] **Step 7: Commit.** Use `style(website): lyra panels, cards and neon states`.

---

### Task 5: Neon logo, the 雨 rain switch and the phone menu button

**Files:**
- Modify: `website/app/components/brand/Logo.tsx`, `website/app/components/layout/Header.tsx`, `website/app/app.css` (logo, sign and power-on keyframes)
- Create: `website/app/components/brand/RainSign.tsx`, `website/app/hooks/useRainPreference.ts`
- Delete: `website/app/images/evan-jones-logo-light.png`, `website/app/images/evan-jones-logo-dark.png`
- Dependencies: add `@fontsource/monoton`.

**Interfaces:**
- Produces:
  - `Logo(): JSX.Element`: a `<Link to="/">` with `aria-label="Evan Jones, home"` wrapping `<span class="logo-name">evanjones</span><span class="logo-tld">.dev</span>`.
  - `useRainPreference(): [rainOn: boolean, setRainOn: (on: boolean) => void]` in `app/hooks/useRainPreference.ts`. It's a `useSyncExternalStore` over `localStorage.rain`:
    - `getServerSnapshot` returns `true`, so prerender and hydration agree.
    - `subscribe` listens to `storage` events and a same-tab `rain-preference` event.
    - `setRainOn` writes `'off'` or removes the key (in `try/catch`) and dispatches `rain-preference`.
    - Task 6 consumes it.
  - `RainSign(): JSX.Element`: a `<button type="button" data-rain-sign aria-pressed={rainOn} aria-label={rainOn ? 'Turn rain off' : 'Turn rain on'}>` wrapping the 雨 SVG, which toggles `useRainPreference`.
  - `Header({ navOpen, onToggleNav })`: unchanged props.

- [ ] **Step 1: Run the failing checks.**
```
node $VERIFY \
  --expect "logo-text|*|*|document.querySelector('header a[href=\"/\"]').textContent==='evanjones.dev' && getComputedStyle(document.querySelector('.logo-name')).fontFamily.includes('Monoton')" \
  --expect "logo-align|/blog|desktop|Math.abs(document.querySelector('.logo-name').getBoundingClientRect().left - document.querySelector('#sidebar nav, #sidebar [data-slot]').getBoundingClientRect().left) <= 4" \
  --expect "menu-btn|*|phone|(async()=>{const b=document.querySelector('header button[aria-controls=sidebar]');if(b.getAttribute('aria-label')!=='Open navigation')return false;b.click();await new Promise(r=>setTimeout(r,350));return b.getAttribute('aria-expanded')==='true'&&b.getAttribute('aria-label')==='Close navigation'})()" \
  --expect "menu-hidden-desktop|*|desktop|getComputedStyle(document.querySelector('header button[aria-controls=sidebar]')).display==='none'" \
  --expect "sign-toggles|*|*|(async()=>{const s=document.querySelector('header button[data-rain-sign]');if(!s||s.getAttribute('aria-pressed')!=='true')return false;s.click();await new Promise(r=>setTimeout(r,100));const ok=s.getAttribute('aria-pressed')==='false'&&localStorage.getItem('rain')==='off';s.click();return ok&&localStorage.getItem('rain')===null})()"
```
  Expected: FAIL on all four.
- [ ] **Step 2: Write `Logo`.**
  - Self-host Monoton: `@import '@fontsource/monoton'` in `app.css`.
  - Glows: `.logo-name` uses `color: var(--neon-core)` with the spike's five-layer `text-shadow` in `--neon`. `.logo-tld` uses the same shadow in `--neon-2` with `color: color-mix(in oklch, var(--neon-2) 35%, white)`.
  - Size: 28px (24px below `lg`).
  - Power-on: `@keyframes power-on { 0% {opacity:.12} 10% {opacity:.9} 14% {opacity:.2} 22% {opacity:1} 26% {opacity:.35} 40%,100% {opacity:1} }`, applied as `animation: power-on 1.4s steps(1,end) both` to the name and the same with a 0.25s delay to the tld.
  - Disable the animation inside `@media (prefers-reduced-motion: reduce)`.
- [ ] **Step 3: Write `useRainPreference` and `RainSign`.**
  - Hook: as in Interfaces.
  - Sign glyph: render 雨 as an inline SVG, drawing the glyph's strokes as a 24×24 `viewBox` with `stroke="currentColor"` and `fill="none"`, so there's no Japanese web font.
  - Sign, lit (`aria-pressed=true`): a 1px border in `color-mix(in oklch, var(--neon-2) 60%, transparent)`, color `color-mix(in oklch, var(--neon-2) 30%, white)`, and glow `filter: drop-shadow(0 0 3px var(--neon-2)) drop-shadow(0 0 10px var(--neon-2))`, plus a box glow as in the spike's `.kanji-sign`.
  - Sign, off: a hairline `--border`, `color: var(--muted-foreground)`, no filter and no box glow. Transition `color, filter, box-shadow, border-color` over 300ms.
- [ ] **Step 4: Rewire `Header`.**
  - The right side holds `<RainSign />` at every width.
  - Below `lg`, add the menu `<Button variant="ghost" size="icon" className="lg:hidden">` after it, with `aria-controls="sidebar"`, `aria-expanded={navOpen}` and `aria-label={navOpen ? 'Close navigation' : 'Open navigation'}`, showing `RiMenuLine` or `RiCloseLine`.
  - Keep the header's existing `mx-auto max-w-8xl` and `lg:px-8` container, which gives the logo-to-sidebar alignment.
- [ ] **Step 5: Check the drawer closes after navigating (Review Focus 3).** Add `--expect "drawer-closes|/|phone|(async()=>{const b=document.querySelector('header button[aria-controls=sidebar]');b.click();await new Promise(r=>setTimeout(r,350));document.querySelector('#sidebar a[href=\"/blog\"]').click();await new Promise(r=>setTimeout(r,600));return b.getAttribute('aria-expanded')==='false'})()"`.
- [ ] **Step 6: Check reduced motion (Review Focus 2).** Run `node $VERIFY --reduced-motion --expect "no-flicker|*|*|getComputedStyle(document.querySelector('.logo-name')).animationName==='none'"`, then `pnpm typecheck && pnpm lint && pnpm build` and every Step 1 and Step 5 check. Expected: all PASS.
- [ ] **Step 7: Commit.** Use `feat(website): neon Monoton logo and 雨 sign menu button`.

---

### Task 6: Atmosphere (fog, drizzle, rain on glass)

**Files:**
- Create: `website/app/components/atmosphere/Fog.tsx`, `website/app/components/atmosphere/Drizzle.tsx`, `website/app/components/atmosphere/RainGlass.tsx`
- Create: `website/app/lib/rain-glass.ts`
- Modify: `website/app/components/layout/Layout.tsx` (mount all three behind the content), `website/app/app.css` (fog, drizzle and keyframes)

**Interfaces:**
- Produces:
  - `Fog(): JSX.Element` and `Drizzle(): JSX.Element`: static markup, `aria-hidden`, `pointer-events: none`, `position: fixed`, behind the content (`z-0`; content stays above).
  - `RainGlass({ rain = 0.3, condensation = 0.5 }: { rain?: number; condensation?: number }): JSX.Element`: renders an empty fixed `<div aria-hidden data-atmosphere="rain">`, and in `useEffect` creates the canvases and calls `createRainGlass(box, { rain, condensation, reducedMotion })`.
  - Consumes `useRainPreference()` (Task 5). `Layout` renders `<RainGlass />` and `<Drizzle />` only when `rainOn`. Turning it off unmounts them, which calls `destroy()`.
  - `createRainGlass(box: HTMLElement, opts: { rain: number; condensation: number; reducedMotion: boolean }): { destroy(): void }` in `rain-glass.ts`. It owns the canvases, the `ResizeObserver`, the rAF loop (capped near 30fps) and a `visibilitychange` listener.

- [ ] **Step 1: Run the failing checks.**
```
node $VERIFY \
  --expect "fog|*|*|!!document.querySelector('[data-atmosphere=fog]')" \
  --expect "drizzle|*|desktop|!!document.querySelector('[data-atmosphere=drizzle]')" \
  --expect "rain|*|*|document.querySelectorAll('[data-atmosphere=rain] canvas').length===2" \
  --expect "rain-size|/blog|desktop|(()=>{const c=document.querySelector('[data-atmosphere=rain] canvas:last-child');return Math.abs(c.width/devicePixelRatio - innerWidth) < 2})()"
```
  Then check the prerendered HTML: `curl -s localhost:3000/blog | grep -c 'data-atmosphere="rain"'` should print 1 and `curl -s localhost:3000/blog | grep -c '<canvas'` should print 0. Expected: the `--expect` checks FAIL, and the grep for `<canvas` prints 0 (it stays 0 after implementation).
- [ ] **Step 2: Write `Fog` and `Drizzle`.**
  - **Fog:** the spike's `.fog` (five radial gradients in `--neon`, `--neon-2` and `--primary`/pink at the "subtle" opacity 0.55, `filter: blur(30px)`, and the `::after` condensation gradient), animated with `drift 90s ease-in-out infinite alternate`.
  - **Drizzle:** the spike's `.drizzle` (two `.rain` layers masked with the inline SVG streak tile, the same fixed 12-streak list) with the edge mask `linear-gradient(to right, #000 0 14%, transparent 34% 66%, #000 86%)`. Hide it below `md`. Opacity is `0.27 * 0.6 * 0.35`, as tuned in the spike.
  - Both have `animation: none` under reduced motion.
- [ ] **Step 3: Port the simulation from the spike's `class Glass` into `createRainGlass`.**
  - Port the sprite renderer only (`colorSprite`, tints `PINK = '244,114,210'` and `CYAN = '103,232,249'`). Drop `NORMAL`, the WebGL code and `setMode`.
  - Keep the v3 constants:
    - `slideAt = 6.5`
    - spawn rate `(2 + 26 * rain) * area * dt` with `area = W*H/1e5`
    - bead radius `1.4 + rand*2`, or `4 + rand*3.5` with probability 0.07
    - trail interval `8 + rand*22`
    - trail bead radius `max(1.1, r*(.16 + rand*.18))`
    - slider stops below `r < 3.8`
    - merge cap 12
    - drop cap `(180 + 700*rain) * min(area/8, 1.6) + 60`
    - refog alpha `dt*.18`
    - haze canvas opacity `0.1 * condensation`
  - Mask the rain box like the spike's `#windowGlass`: `linear-gradient(to right, #000 0 16%, rgb(0 0 0 / .3) 36% 64%, #000 84%)`.
  - On phones (`innerWidth < 768`), halve `rain`.
  - Under `reducedMotion`, prewarm 240 steps, draw once, and start no loop.
  - `destroy()` cancels rAF and disconnects the observer and listeners. `RainGlass` calls it on unmount.
- [ ] **Step 4: Mount the atmosphere in `Layout.tsx`.** Put `<Fog />`, `<Drizzle />` and `<RainGlass />` first inside the root `div`. Give the content wrapper `relative z-[1]` so nothing covers text or controls. Run `--expect "clickable|/blog|desktop|document.elementFromPoint(innerWidth/2, 300).closest('main') !== null"`.
- [ ] **Step 5: Check resize and hidden tab (Review Focus 4) and reduced motion (Review Focus 2).**
  - Hidden tab: add `--expect "pauses|/blog|desktop|(async()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));const c=document.querySelector('[data-atmosphere=rain] canvas:last-child');const a=c.toDataURL();await new Promise(r=>setTimeout(r,500));return c.toDataURL()===a})()"`.
  - Resize: in the harness, add an option to change the viewport to 1000×900 after load, then rerun `rain-size` against `innerWidth`.
  - Reduced motion: run `node $VERIFY --reduced-motion --expect "rain-still|/blog|desktop|(async()=>{const c=document.querySelector('[data-atmosphere=rain] canvas:last-child');const a=c.toDataURL();await new Promise(r=>setTimeout(r,600));return c.toDataURL()===a})()" --expect "fog-still|*|*|getComputedStyle(document.querySelector('[data-atmosphere=fog]')).animationName==='none'"`.
- [ ] **Step 6: Check the rain switch persists across a reload (Review Focus 6).** Add a harness option `--storage 'rain=off'` that sets `localStorage` before navigating (e.g. `Page.addScriptToEvaluateOnNewDocument`). Run `node $VERIFY --storage 'rain=off' --expect "rain-off|*|*|!document.querySelector('[data-atmosphere=rain]') && !document.querySelector('[data-atmosphere=drizzle]') && document.querySelector('header button[data-rain-sign]').getAttribute('aria-pressed')==='false'"`. Expected: PASS with no hydration errors. The prerender still ships the lit sign; it switches off right after mount.
- [ ] **Step 7: Run the full checks.** Command: `pnpm typecheck && pnpm lint && pnpm build`, then all checks above plus the full `node $VERIFY` and `--shots .../shots-t6`. Look at the blog shot at both widths. Expected: all PASS, and drops are visible at the edges with the centre column mostly clear.
- [ ] **Step 8: Commit.** Use `feat(website): fog, edge drizzle and rain on glass`.

---

### Task 7: Docs and final pass

**Files:** Modify `CLAUDE.md` (repo root).

- [ ] **Step 1: Update CLAUDE.md** to match the code:
  - **Layout & theming:**
    - The site is dark-only. Tokens are on `:root`, and there's no theme script or toggle.
    - `transition-all` stays banned; color transitions are now allowed.
    - The shadcn components are `radix-lyra` (`components.json`), built on the `radix-ui` package. Never run `init` or `apply`.
    - Toasts use Sonner.
    - Icons are Remix Icon.
    - Fonts are Geist Mono and Monoton, both via `@fontsource`.
    - The atmosphere lives in `components/atmosphere/` and `lib/rain-glass.ts` and is client-only.
  - **Hydration paragraph:** replace "wipes the `dark` class" with the general consequence: React discards the prerendered tree.
  - **Architecture section:** Shiki uses `tokyo-night`.
- [ ] **Step 2: Run the final verification.**
  - `pnpm typecheck && pnpm lint && pnpm build`
  - `node $VERIFY` with every `--expect` from Tasks 1–6
  - `node $VERIFY --reduced-motion`
  - `--shots /tmp/claude-1000/-home-evan-repos-evan-jones-dev/287836b3-b64d-4ffb-a8cc-6970f6a1355b/scratchpad/shots-final`
  - Expected: all PASS. Build a contact sheet of the shots for Evan.
- [ ] **Step 3: Commit.** Use `docs: describe the neon restyle in CLAUDE.md`.
