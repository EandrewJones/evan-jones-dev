# evanjones.dev

Static personal site built with React Router (framework mode, prerendered),
React 19, and Tailwind CSS 4. Content is markdown in `content/`.

## Develop

```sh
nvm use             # Node 22.22+ (see ../.nvmrc)
pnpm install
pnpm dev            # http://localhost:5173
pnpm build          # static site → build/client
pnpm preview        # serve build/client locally on :3000
pnpm typecheck      # react-router typegen && tsc
pnpm lint
pnpm format
```

## Content

| Path                          | Rendered at      | Frontmatter                                                                                                      |
| ----------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `content/home.md`             | `/`              | none (body only)                                                                                                 |
| `content/about.md`            | `/about`         | none                                                                                                             |
| `content/blog.md`             | `/blog` intro    | none                                                                                                             |
| `content/research.md`         | `/research` intro | none                                                                                                            |
| `content/open-source.md`      | `/open-source` intro | none                                                                                                         |
| `content/posts/<slug>.md`     | `/blog/<slug>`   | `title`, `description`, `publishedAt` (ISO date), `image`, `categories[]`                                        |
| `content/research/<slug>.md`  | `/research` card | `title`, `subtitle`, `authors`, `status` (`Working Paper`/`Published`), `publication`, `datePublished`, `link`, `manuscript`, `slides`, `image`, `categories[]` |
| `content/open-source/<slug>.md` | `/open-source` card | `title`, `role`, `organization`, `github`, `priority` (sort, ascending), `image`, `categories[]`            |

Images and files referenced from content live in `public/` and are referenced
by absolute path (`/images/content/foo.jpg`, `/files/paper.pdf`).

To publish a post: add `content/posts/<slug>.md`, build, deploy `build/client`.
