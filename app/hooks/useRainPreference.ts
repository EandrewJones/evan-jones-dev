import { useCallback, useSyncExternalStore } from 'react'

const KEY = 'rain'
const EVENT = 'rain-preference'
// Fallback when storage is blocked, so the switch still works until reload.
let memoryOn = true
let storageBroken = false

function subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange)
    window.addEventListener(EVENT, onChange)
    return () => {
        window.removeEventListener('storage', onChange)
        window.removeEventListener(EVENT, onChange)
    }
}

function getSnapshot() {
    if (storageBroken) return memoryOn
    try {
        return localStorage.getItem(KEY) !== 'off'
    } catch {
        return memoryOn
    }
}

// Prerendered HTML always has the rain on; a stored "off" applies right after
// hydration, so server and first client render never disagree.
function getServerSnapshot() {
    return true
}

/** Whether this visitor wants the rain on (default) and a setter that persists it. */
export function useRainPreference(): [boolean, (on: boolean) => void] {
    const rainOn = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot
    )
    const setRainOn = useCallback((on: boolean) => {
        memoryOn = on
        try {
            if (on) localStorage.removeItem(KEY)
            else localStorage.setItem(KEY, 'off')
        } catch {
            // storage refuses writes (blocked, full, old private mode):
            // memoryOn carries the choice until reload
            storageBroken = true
        }
        window.dispatchEvent(new Event(EVENT))
    }, [])
    return [rainOn, setRainOn]
}
