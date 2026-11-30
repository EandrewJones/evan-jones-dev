// SEO/AEO requirements check over the prerendered site.
// Usage: pnpm build && pnpm seo:check   (node scripts/seo-check.mjs build/client)
//
// FAIL = a hard requirement is broken (exit 1). WARN = worth fixing, usually
// in content/ (alt text, heading levels, description length).
import fs from 'node:fs'
import path from 'node:path'

const root = process.argv[2] ?? 'build/client'
const ORIGIN = 'https://evanjones.dev'
const DESC_MIN = 50
const DESC_MAX = 160

let failures = 0
let warnings = 0
const fail = (where, msg) => {
    failures++
    console.log(`FAIL ${where}: ${msg}`)
}
const warn = (where, msg) => {
    warnings++
    console.log(`WARN ${where}: ${msg}`)
}

if (!fs.existsSync(path.join(root, 'sitemap.xml'))) {
    console.log(`No build at ${root}. Run \`pnpm build\` first.`)
    process.exit(1)
}

const attr = (tag, name) =>
    (tag.match(new RegExp(`${name}="([^"]*)"`)) || [])[1]
const metas = head => [...head.matchAll(/<meta [^>]*>/g)].map(m => m[0])
const meta = (head, key) =>
    metas(head)
        .filter(t => attr(t, 'name') === key || attr(t, 'property') === key)
        .map(t => attr(t, 'content'))
const decode = s =>
    s
        ?.replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')

// RFC 2606 / 6761 reserved names: a link to one is a placeholder the copy or
// metadata forgot to replace (in a page, JSON-LD or a crawl file).
const PLACEHOLDER_HOST =
    /^(?:[a-z0-9-]+\.)*(?:example(?:\.(?:com|net|org))?|test|invalid|localhost)$/i
const placeholderUrls = text => [
    ...new Set(
        [...text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)]
            .filter(m => PLACEHOLDER_HOST.test(m[1]))
            .map(m => m[0])
    ),
]

const files = fs
    .readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(f => f.endsWith('.html') && f !== '__spa-fallback.html')
const sitemap = [
    ...fs
        .readFileSync(path.join(root, 'sitemap.xml'), 'utf8')
        .matchAll(/<loc>([^<]+)<\/loc>/g),
].map(m => m[1])
const titles = new Map()
const descs = new Map()

for (const f of files) {
    const html = fs.readFileSync(path.join(root, f), 'utf8')
    const head = html.slice(0, html.indexOf('</head>'))
    const is404 = f.startsWith('404')
    const route = '/' + (path.dirname(f) === '.' ? '' : path.dirname(f) + '/')

    if (!/<html lang="en"/.test(html)) fail(f, 'no <html lang>')
    const titleTags = head.match(/<title>[^<]*<\/title>/g) || []
    if (titleTags.length !== 1) fail(f, `${titleTags.length} <title> tags`)
    const title = decode(titleTags[0]?.replace(/<\/?title>/g, ''))
    const desc = meta(head, 'description').map(decode)
    if (desc.length !== 1 || !desc[0])
        fail(f, 'meta description missing or duplicated')
    else if (desc[0].length < DESC_MIN || desc[0].length > DESC_MAX)
        warn(
            f,
            `description is ${desc[0].length} chars (aim for ${DESC_MIN}-${DESC_MAX})`
        )

    for (const k of [
        'og:title',
        'og:description',
        'og:image',
        'og:type',
        'twitter:card',
        'twitter:image',
    ]) {
        const v = meta(head, k)
        if (v.length !== 1 || !v[0]) fail(f, `${k} missing or duplicated`)
    }
    for (const k of ['og:image', 'twitter:image'])
        if (!meta(head, k)[0]?.startsWith(ORIGIN + '/'))
            fail(f, `${k} is not an absolute ${ORIGIN} URL`)

    const canon = [
        ...head.matchAll(/<link rel="canonical" href="([^"]+)"/g),
    ].map(m => m[1])
    const robots = meta(head, 'robots')
    if (is404) {
        if (!robots[0]?.includes('noindex')) fail(f, '404 page lacks noindex')
        if (canon.length) fail(f, '404 page has a canonical')
    } else {
        if (robots.some(r => r.includes('noindex')))
            fail(f, 'unexpected noindex')
        if (canon.length !== 1) fail(f, `${canon.length} canonical links`)
        else {
            if (canon[0] !== ORIGIN + route)
                fail(f, `canonical ${canon[0]} != ${ORIGIN + route}`)
            if (meta(head, 'og:url')[0] !== canon[0])
                fail(f, 'og:url != canonical')
            if (!sitemap.includes(canon[0])) fail(f, 'canonical not in sitemap')
        }
        if (titles.has(title))
            fail(f, `duplicate title with ${titles.get(title)}`)
        titles.set(title, f)
        if (desc[0] && descs.has(desc[0]))
            fail(f, `duplicate description with ${descs.get(desc[0])}`)
        if (desc[0]) descs.set(desc[0], f)
    }

    let ldBlocks = 0
    for (const m of html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
    )) {
        ldBlocks++
        try {
            JSON.parse(m[1])
        } catch (e) {
            fail(f, `invalid JSON-LD: ${e.message}`)
        }
    }
    if (!is404 && !ldBlocks) fail(f, 'no JSON-LD')

    const imgs = [...html.matchAll(/<img [^>]*>/g)].map(m => m[0])
    for (const t of imgs.filter(t => !/ alt=/.test(t)))
        fail(f, `<img> without alt: ${attr(t, 'src')}`)
    // empty alt is fine on decorative component images (cards mark theirs
    // not-prose); inside written content it means a missing description
    for (const t of imgs.filter(
        t => / alt=""/.test(t) && !/not-prose/.test(attr(t, 'class') ?? '')
    ))
        warn(f, `empty alt on ${attr(t, 'src')} (fix in content/)`)
    const headings = [...html.matchAll(/<h([1-6])[ >]/g)].map(m => +m[1])
    if (headings.filter(h => h === 1).length !== 1)
        fail(f, `${headings.filter(h => h === 1).length} <h1> elements`)
    const skip = headings.find((h, i) => i && h > headings[i - 1] + 1)
    if (skip) warn(f, `heading levels skip (sequence ${headings.join(',')})`)
    for (const u of placeholderUrls(html)) warn(f, `placeholder URL ${u}`)
}

const pages = files
    .filter(f => f.endsWith('index.html') && !f.startsWith('404'))
    .map(
        f =>
            ORIGIN +
            '/' +
            (path.dirname(f) === '.' ? '' : path.dirname(f) + '/')
    )
for (const u of sitemap)
    if (!pages.includes(u)) fail('sitemap.xml', `${u} has no page`)
for (const u of pages)
    if (!sitemap.includes(u)) fail('sitemap.xml', `${u} missing`)
for (const f of ['robots.txt', 'llms.txt', 'rss.xml'])
    if (!fs.existsSync(path.join(root, f))) fail(f, 'missing')
const robotsTxt = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8')
if (!robotsTxt.includes(`Sitemap: ${ORIGIN}/sitemap.xml`))
    fail('robots.txt', 'no Sitemap line')
const llms = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8')
if (!llms.startsWith('# ')) fail('llms.txt', 'no H1')
for (const u of sitemap)
    if (!llms.includes(`(${u})`)) fail('llms.txt', `${u} not linked`)
const rss = fs.readFileSync(path.join(root, 'rss.xml'), 'utf8')
for (const u of sitemap.filter(u => /\/blog\/.+/.test(u)))
    if (!rss.includes(`<link>${u}</link>`)) fail('rss.xml', `${u} missing`)
for (const [f, text] of [
    ['llms.txt', llms],
    ['rss.xml', rss],
])
    for (const u of placeholderUrls(text)) warn(f, `placeholder URL ${u}`)

console.log(
    `\n${files.length} pages, ${sitemap.length} sitemap URLs: ${failures} failures, ${warnings} warnings`
)
process.exit(failures ? 1 : 0)
