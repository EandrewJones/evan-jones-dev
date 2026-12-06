import type { SimVersion } from '~/widgets/sim/scenario'
import { SCHEMA_VERSION } from '~/widgets/sim/types'

/** One steppable run, as `cambiumdb-wasm` exposes it. */
export type Session = {
    step(): string | undefined
    step_n(n: number): string
    run_until(stopJson: string, budget: number): string
    snapshot(): string
    free(): void
}

export type SimModule = {
    SimSession: new (scenarioJson: string) => Session
    schema_version(): number
}

/** What a package import resolves to (wasm-bindgen `--target web`). */
export type SimPackage = SimModule & { default: () => Promise<unknown> }

/** A reader-facing reason the simulator can't run on this page. */
export class SimLoadError extends Error {
    name = 'SimLoadError'
}

// One importer per installed engine version. A new version is installed
// beside the old ones as `cambiumdb-wasm-X.Y` and added here, so scenarios
// written for 0.1 keep running 0.1.
const IMPORTERS: Record<SimVersion, () => Promise<SimPackage>> = {
    '0.1': () => import('cambiumdb-wasm-0.1'),
}

const loaded = new Map<SimVersion, Promise<SimModule>>()

/**
 * Loads (once per version) the simulator's module and its `.wasm`. Call it
 * only from effects or event handlers: never during prerender or hydration.
 * `importer` replaces the real import in tests.
 */
export function loadSim(
    version: SimVersion,
    importer?: () => Promise<SimPackage>
): Promise<SimModule> {
    if (importer) return init(importer)
    let pending = loaded.get(version)
    if (!pending) {
        pending = init(IMPORTERS[version])
        // A failed load (offline, say) may succeed on the next press.
        pending.catch(() => loaded.delete(version))
        loaded.set(version, pending)
    }
    return pending
}

async function init(importer: () => Promise<SimPackage>): Promise<SimModule> {
    let pkg: SimPackage
    try {
        pkg = await importer()
        await pkg.default()
    } catch (cause) {
        throw new SimLoadError(
            'The simulator could not load. Check your connection and try again.',
            { cause }
        )
    }
    const version = pkg.schema_version()
    if (version !== SCHEMA_VERSION) {
        throw new SimLoadError(
            `This page expects simulator data version ${SCHEMA_VERSION}, but the simulator sends version ${version}.`
        )
    }
    return pkg
}
