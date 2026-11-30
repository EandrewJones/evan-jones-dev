import { llmsTxt } from '~/lib/crawl-files.server'

// Prerendered to build/client/llms.txt.
export async function loader() {
    return new Response(await llmsTxt(), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    })
}
