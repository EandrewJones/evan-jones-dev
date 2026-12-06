// Tests only: the simulator loaded synchronously in Node from the installed
// package's .wasm bytes (the browser fetches it instead; see load.ts).
import fs from 'node:fs'
import { createRequire } from 'node:module'
import * as pkg from 'cambiumdb-wasm-0.1'
import type { SimModule } from '~/widgets/sim/load'

let ready = false

export function nodeSim(): SimModule {
    if (!ready) {
        const wasm = createRequire(import.meta.url).resolve(
            'cambiumdb-wasm-0.1/cambiumdb_wasm_bg.wasm'
        )
        pkg.initSync({ module: fs.readFileSync(wasm) })
        ready = true
    }
    return pkg
}
