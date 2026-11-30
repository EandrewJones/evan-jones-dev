# Neon restyle of evanjones.dev: design

Date: 2026-11-29 · Branch: `feat/neon-restyle` (from `main` after PR #14)

## Intent

Evan wants the site to feel like a rainy Tokyo night: neon signs, wet glass, a bit 80s and cyberpunk. The look should come mostly from his shadcn preset (`b50e7m0ps`), which he treats as the foundation. The layout stays largely as it is. The feel changes because the components and style choices change. Layout tweaks (including the design audit running in parallel) are a separate, later pass.

The reference for every visual decision is the throwaway spike Evan tuned: `https://claude.ai/artifact/DGcBbiWZzwnar1X51r6Giq` (source: the session scratchpad's `rain-spike.html`; copy what's needed from it into the repo, don't link to it).

## Goals

- Apply the preset's look faithfully, using shadcn's `radix-lyra` style. Evan wants Radix, not Base UI.
- A dark-only site.
- Atmosphere that stays subtle and never gets in the way of reading: fog glow, rain on glass, edge drizzle.
- A neon-sign identity: the logo and the 雨 sign.
- Neon reserved for state: where you are, what's focused, what's hovered.

## Non-goals

- Layout changes, beyond what the new components force. Those come in the next pass.
- Light mode, or a theme toggle.
- New pages or content changes.

## Anti-goals

These would make it a failure even if it technically works:

- **Tacky or heavy-handed theming.** Evan called the first CSS rain "cheesy" and the WebGL lens drops "awful", and he removed the ink art as overdoing it. Subtle wins.
- **Effects that hurt legibility or phone performance.**
- **Hydration mismatches.** On this site a mismatch makes React throw away the prerendered page. See CLAUDE.md.
- **Running `shadcn init`/`apply` in the repo.** It overwrites `app/lib/utils.ts` (date formatting, `normalizePathname`, `filterDocuments`) with a one-line `cn` export, which breaks the build. It also switches the site to Base UI.

## Constraints

- Static prerendered site (`ssr: false` + prerender). Any randomness, canvas or `window` access happens only on the client, after mount. Prerendered HTML must equal the first client render.
- `prefers-reduced-motion`: no loops and no flicker. At most one still frame.
- Animation loops pause when the tab is hidden, and run at about 30 fps.
- Transitions list explicit properties and never use `transition-all`. Lyra's components do use it, so rewrite those classes when the components are added. With no theme switch left, color transitions are now allowed, and the CLAUDE.md rule against them gets updated to say so.
- pnpm, Prettier and ESLint as configured. Conventional Commits with a scope.

## Approaches considered

1. **Bring the colors in by hand, add components from the registry. Chosen.** Copy the preset's dark colors and fonts into `app.css` by hand. Write `components.json` by hand with `style: radix-lyra`. Pull the Radix components the site uses with `shadcn add`, and restyle the hand-built components to match. Nothing gets overwritten without being seen, and later `shadcn add` calls come out in Lyra style.
2. **Run `shadcn init`/`apply`, then repair.** Faster start, but it fights the CLI: the `utils.ts` overwrite, Base UI, a duplicate `tw-animate-css` import, and `--radius: 0.625rem` despite the preset saying None. Rejected.
3. **Colors only, no shadcn components.** Fewer dependencies, but it loses Lyra's component look and makes every future component hand-styled. Rejected because it works against the preset.

## Decisions

### Foundation

- `components.json`, written by hand:
  - `style: "radix-lyra"`, `baseColor: "mauve"`, `iconLibrary: "remixicon"`, `cssVariables: true`, `tsx: true`, `rsc: false`.
  - `tailwind.css: "app/app.css"`.
  - Aliases: `~/components`, `~/components/ui`, `~/lib/utils`, `~/lib`, `~/hooks`.
- **Colors, dark only.**
  - Use the preset's `.dark` values as the only palette, on `:root`, with `color-scheme: dark`:
    - background `oklch(0.145 0.008 326)`
    - card and popover `oklch(0.212 0.019 322.12)`
    - primary `oklch(0.452 0.211 324.591)`
    - muted `oklch(0.263 0.024 320.12)`
    - muted-foreground `oklch(0.711 0.019 323.02)`
    - border `oklch(1 0 0 / 10%)`
    - input `oklch(1 0 0 / 15%)`
    - ring `oklch(0.542 0.034 322.5)`
    - the sidebar color set
  - The full list is in the spike's `:root` block. The original values, as the CLI emitted them, are in the scratchpad `preset/app/app.css`.
  - Add neon colors: `--neon` (fuchsia-400 `oklch(0.74 0.238 322.16)`), `--neon-core` (`oklch(0.96 0.05 330)`), `--neon-2` (cyan-400 `oklch(0.789 0.154 211.53)`). Cyan is the chosen second accent.
  - Chart colors use Tailwind's **pink** scale (300 to 700), not Rose.
  - `--radius: 0`: square corners everywhere.
- **Type.** Geist Mono for all text, headings included (`--font-mono`, `--font-heading`), self-hosted via `@fontsource-variable/geist-mono`. This removes Bungee and Fauna One (`font-serif`, about 10 call sites) and the Google Fonts links in `root.tsx`.
- **Icons.** Remix Icon via `@remixicon/react` replaces `lucide-react` in `navigation.ts`, `Header`, `Post`, `ui/navigation-menu` and `ui/toast`. The brand icons stay as the inline SVGs in `BrandIcons.tsx`.
- **Dark only.** Delete `app/lib/theme.ts`, `ModeToggle`, the inline theme script, and `suppressHydrationWarning` on `<html>`. Put `class="dark"` (or nothing at all) on `<html>`. Remove `dark:` variants, the light logo PNG, and the light/dark Shiki pairing.

### Components

- `shadcn add` the `radix-lyra` versions of `button`, `separator`, `navigation-menu` (`tag` is local; restyle it).
  - They import from the unified `radix-ui` package, which replaces the four `@radix-ui/react-*` packages.
- **Toasts move to Sonner (Evan's call).** The `radix-lyra` registry has no `toast` (404), but it has `sonner`.
  - `shadcn add` the `radix-lyra` `sonner` and delete `ui/toast`, `ui/toaster` and `ui/use-toast`.
  - Rewrite the heading-anchor "Link copied" handler in `components/Markdown.tsx` to call sonner's `toast()`, and mount `<Toaster>` where today's toaster lives in `root.tsx`.
  - Strip `next-themes` from the generated file: pass `theme="dark"`, and don't add a theme provider.
  - Sonner's stacking, position and animation differ from the current Radix toast. That's accepted.
  - Rewrite `transition-all`.
  - Keep the CLAUDE.md rule: no Radix `active` prop on sidebar links.
- **Hand-built components** take Lyra's flat style: hairline borders, no radius, compact mono text, a translucent card background. These are the post, research and open-source cards, `CategorySearchAndFilter`, the TOC inset, `ProfileInset`, the sidebar and `Aside`.
  - Card hover: a `translateY` lift plus a soft fuchsia `box-shadow`.
- **Neon states.**
  - **Active nav item:** a 2px `--neon` left bar with a glow, plus a faint fuchsia tint on the row.
  - **Focus:** `:focus-visible` gets a 1px `--neon` outline plus a halo.
  - **Prose links:** a 1px neon underline, glowing on hover.
  - **Selection:** fuchsia at 35%.
  - **Headings:** h2 gets a dim fuchsia `> ` prefix.

### Readability and alignment (from the design audit, not matters of taste)

- **Fix colors that fail WCAG:**
  - Tokyo-night comment color `#565f89` (2.8:1) becomes `#8189b8` (5.0:1). Override it in CSS after Shiki.
  - Input placeholders use `var(--muted-foreground)`; the browser default was 4.3:1.
  - Interactive control borders (inputs, filter toggles) use `oklch(1 0 0 / 35%)` (about 3:1). Decorative hairlines stay at 10%.
  - Small fuchsia text (dates) uses `oklch(0.75 0.25 322)` (7.1:1), not the darker primary.
- **Header alignment.** The header contents stay inside the same `max-w-8xl` container and padding as the body, as `Header.tsx` does today. That puts the logo's left edge on the sidebar's edge and the 雨 sign's right edge on the aside's. The header bar and its blur stay full-width. (The spike's full-width header was a mockup shortcut.)
- **Rain mask.** Drops must never render over the main text column at more than 30% strength.
- **Type scale (Evan's call: adopted).** Body 15px with line-height 1.7; nav and card text 14px; tags and dates 12px with tracking 0.02em; h1/h2/card title at 30/19/17px; search input 14px; code 13px.
- **Text width (Evan's call): 80ch.** Prose paragraphs, lists and headings in `main` get `max-width: 80ch`, replacing today's `prose max-w-none`, which let them fill the column. Cards, code blocks and tables keep the full column width. Card descriptions fill their card.
- **Rejected by Evan:** softened body text (keep the preset foreground) and shrinking cards and code to the text width.

### Identity

- **Logo.**
  - Live text "evanjones.dev" set in **Monoton** (self-host `@fontsource/monoton`), replacing both PNGs.
  - Neon treatment: `--neon-core` text color with stacked `text-shadow` glows in `--neon`. ".dev" uses `--neon-2`. The values are in the spike's `.logo` rules.
  - **Power-on flicker:** runs once on load (`steps()` opacity keyframes, 1.4 s; ".dev" starts 0.25 s later). It doesn't run under reduced motion.
  - It's still a `Link` to `/` with an accessible name.
- **雨 sign: the rain switch (Evan's call, at every width).**
  - It's a small glowing bordered sign at the top right of the header, using the `--neon-2` glow.
  - Clicking it turns the rain on or off for that visitor: the rain on glass and the edge drizzle. The fog stays.
  - It's a `<button>` with `aria-pressed` and an `aria-label` of "Turn rain off" or "Turn rain on".
  - When off, the sign goes dark like an unlit neon tube: dim color, no glow.
  - The choice is saved in `localStorage` under `rain` (`'off'` means off). The default is on.
  - The saved choice is applied only after hydration, so the prerendered page and the first client render always agree.
  - Below `lg`, a separate small menu icon button (Remix `RiMenuLine`/`RiCloseLine`) sits beside 雨 and opens the nav drawer, with today's behavior and ARIA.
  - Render the single glyph without loading a full Japanese web font: an inline SVG of 雨.

### Atmosphere (client-only, behind content)

- **Fog glow**, at the "subtle" strength. A fixed layer behind the content with 4 to 5 large blurred radial gradients in fuchsia, cyan and pink, plus a faint condensation gradient at the top. It drifts slowly (a 90 s transform loop). This can be pure CSS and rendered on the server.
- **Rain on glass**, sprite renderer, window mode, rain 0.30, condensation 0.50.
  - Port the spike's `Glass` simulation: random landing, merging, sliding past a size threshold, random sticking and wobble, absorbing beads in its path, trail beads that fade, a condensation canvas that sliding drops wipe and that slowly fogs back, and the size constants from v3.
  - Rendering uses **sprites only** (the 64px pre-drawn drop images). Drop the WebGL lens renderer.
  - A fixed full-viewport canvas behind the content, masked so it fades to about 30% over the middle 30% of the width.
  - Mounted in `useEffect`; nothing about it appears in the prerendered HTML.
- **Edge drizzle:** the CSS streak layers (an SVG mask tile, `translateY` loops), masked to the left and right edges. It can render on the server, because the tile is fixed.
- **Code blocks:** Shiki `tokyo-night` alone (`theme: 'tokyo-night'`). Drop the dual-theme CSS variables.

## Left to the builder

- **File and component structure** for the atmosphere layer, for example `components/atmosphere/{Fog,RainGlass,Drizzle}.tsx`.
- **Whether `RainGlass` runs on phones.** Recommended: yes, at reduced density, with a check on a real device.
- **Exact spacing and size retuning** that Lyra's compact type forces on existing layouts. Keep each layout's structure.
- **How the 雨 glyph ships** (SVG or a subset font file).
- **Verification:** `pnpm typecheck && pnpm lint && pnpm build`, then the browser check (every route at desktop and phone width, no console errors), plus screenshots for Evan.
