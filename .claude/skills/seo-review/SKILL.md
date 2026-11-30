---
name: seo-review
description: Use before opening a PR that changes site copy or content (content/*.md, frontmatter, page text, a new post or research entry) or SEO code, to confirm the build still meets the SEO/AEO requirements and that hand-written metadata hasn't gone stale relative to the new copy.
---

# SEO review (pre-PR)

Two questions, in order:
1. **Does the built site meet the requirements?** `pnpm seo:check` answers this mechanically.
2. **Does the hand-written metadata still describe the content?** Answering this takes judgment. Most metadata is *not* derived from the markdown. It's prose in code that mirrors the copy, so copy edits leave it stale and no check fails.

The owner writes the copy in `content/`. Fix metadata in code; **report** problems in `content/` (alt text, heading levels, typos) instead of editing them, unless the owner asks.

## 1. Scope the change

```sh
git diff --stat <base>...HEAD -- content app/lib/site.ts app/lib/crawl-files.server.ts app/routes app/components
```

Read every changed content file in full: the new text is the source of truth for step 3.

## 2. Requirements

```sh
pnpm build && pnpm seo:check
```

- **FAIL** lines must be fixed.
- **WARN** lines on pages this PR touched should be fixed (metadata) or reported (content). Leave pre-existing warnings on untouched pages alone.
- If `seo:check` itself is wrong (a false positive or a missing rule), fix the script and say so.

## 3. Metadata drift

For each changed content file, re-read every field that mirrors it. Rewrite any field that no longer matches. Descriptions must stay 50–160 characters and be unique per page.

| Content that changed | Hand-written metadata that mirrors it |
|---|---|
| `content/about.md`: role, employer, bio | `app/lib/site.ts` `AUTHOR` (`jobTitle`, `worksFor.name`/`url`, `description`); `pages.about.description`; the `llms.txt` summary line in `app/lib/crawl-files.server.ts`; role text in components (e.g. the profile card's footer in `app/components/ProfileInset.tsx`) |
| `content/home.md` | `pages.home.description` |
| `content/blog.md` intro, or the set of post topics | `pages.blog.description` (also the RSS channel description); the `keywords` meta in `app/routes/blog.tsx`; the `llms.txt` summary's "writes about …" |
| `content/research.md` / `content/research/*` | `pages.research.description`; the `keywords` meta in `app/routes/research.tsx` |
| `content/open-source.md` / `content/open-source/*` | `pages.openSource.description`; the `keywords` meta in `app/routes/open-source.tsx` |
| `content/posts/<slug>.md` (new or edited) | its frontmatter `description` (≤160 chars, says what the post is now; report rather than edit if the owner wrote it); `image` set and the image file exists; title unique |
| Social links | `socialLinks` in `app/lib/navigation.ts` feed `Person.sameAs`; nothing to copy by hand |

Sitemap, RSS items, `llms.txt` links and per-post JSON-LD are generated from content. They only need step 2.

## 4. Prove nothing stale remains

Rebuild and rerun `pnpm seo:check`. Then grep the build for terms the copy *removed*: an old employer, an old title, dropped topics. Every hit must be gone or deliberate.

```sh
pnpm build && pnpm seo:check
grep -rl "<removed term>" build/client --include='*.html' --include='*.txt' --include='*.xml'
```

## 5. Report

- **Requirements:** the `seo:check` result (failures / warnings), before and after.
- **Metadata updated:** each field, as `file:line`, old → new.
- **Content issues for the owner:** alt text, heading levels, typos, descriptions the owner wrote. List them, don't fix them.
- **Anything unresolvable:** e.g. a placeholder URL in the copy.
