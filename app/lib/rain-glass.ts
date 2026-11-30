// Rain on glass: beads land at random, merge when they touch and, once heavy
// enough, slide down in fits and starts, sweeping up beads and leaving a
// trail. Sliding drops wipe clear streaks through a condensation layer that
// slowly fogs back over. Ported from the restyle spike
// (docs/superpowers/specs/2026-11-29-neon-restyle-spike.html), sprite
// renderer only. Client-only: call from an effect.

type Drop = {
    x: number
    y: number
    r: number
    vy: number
    moving: boolean
    trail: number
    wob: number
    stick: number
    /** sprite index: 0 pink, 1 cyan */
    t: 0 | 1
    /** seconds left for a trail bead; undefined for ordinary beads */
    life?: number
    dead?: boolean
}

export type RainGlassOptions = {
    /** 0..1, how hard it rains */
    rain: number
    /** 0..1, how thick the condensation haze is */
    condensation: number
    /** draw one still frame and never animate */
    reducedMotion: boolean
}

const PINK = '244,114,210'
const CYAN = '103,232,249'
const HAZE = '235,222,245'
const SLIDE_AT = 6.5
const MAX_RADIUS = 12
const FRAME = 1 / 31

function dropSprite(tint: string): HTMLCanvasElement {
    const n = 64
    const c = document.createElement('canvas')
    c.width = c.height = n
    const g = c.getContext('2d')!
    // clear water: almost no body colour, a thin bright ring picking up the neon
    let gr = g.createRadialGradient(
        n * 0.5,
        n * 0.62,
        n * 0.04,
        n * 0.5,
        n * 0.5,
        n * 0.5
    )
    gr.addColorStop(0, 'rgba(255,255,255,0.02)')
    gr.addColorStop(0.7, `rgba(${tint},0.06)`)
    gr.addColorStop(0.88, `rgba(${tint},0.22)`)
    gr.addColorStop(0.96, 'rgba(255,255,255,0.18)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.beginPath()
    g.arc(n / 2, n / 2, n / 2, 0, 7)
    g.fill()
    // dark lower rim
    gr = g.createRadialGradient(
        n * 0.5,
        n * 0.3,
        n * 0.18,
        n * 0.5,
        n * 0.5,
        n * 0.5
    )
    gr.addColorStop(0.72, 'rgba(0,0,0,0)')
    gr.addColorStop(0.93, 'rgba(0,0,0,0.45)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.beginPath()
    g.arc(n / 2, n / 2, n / 2, 0, 7)
    g.fill()
    // highlight, top left
    gr = g.createRadialGradient(
        n * 0.38,
        n * 0.3,
        0,
        n * 0.38,
        n * 0.3,
        n * 0.15
    )
    gr.addColorStop(0, 'rgba(255,255,255,0.85)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.beginPath()
    g.arc(n * 0.38, n * 0.3, n * 0.15, 0, 7)
    g.fill()
    return c
}

function makeCanvas(className: string): HTMLCanvasElement {
    const c = document.createElement('canvas')
    c.className = className
    c.setAttribute('aria-hidden', 'true')
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    return c
}

/** Mounts the haze and drop canvases into `box` and runs the simulation. */
export function createRainGlass(
    box: HTMLElement,
    opts: RainGlassOptions
): { destroy(): void } {
    const hazeC = makeCanvas('atmo-haze')
    const dropC = makeCanvas('atmo-drops')
    box.append(hazeC, dropC)
    const f = hazeC.getContext('2d')!
    const g = dropC.getContext('2d')!
    const sprites = [dropSprite(PINK), dropSprite(CYAN)] as const
    // phones get half the rain: smaller screen, smaller battery
    const rain = window.innerWidth < 768 ? opts.rain / 2 : opts.rain
    hazeC.style.opacity = (0.1 * opts.condensation).toFixed(3)

    let W = 0
    let H = 0
    let drops: Drop[] = []
    let warm = false
    let frame = 0
    let running = false

    function wipe(x: number, y: number, rx: number, ry: number) {
        f.globalCompositeOperation = 'destination-out'
        f.beginPath()
        f.ellipse(x, y, rx, ry, 0, 0, 7)
        f.fill()
        f.globalCompositeOperation = 'source-over'
    }

    function land(x: number, y: number, r: number) {
        for (const d of drops) {
            if (d.moving || d.dead) continue
            const dx = d.x - x
            const dy = d.y - y
            const rr = d.r + r
            if (dx * dx + dy * dy < rr * rr) {
                d.r = Math.sqrt(d.r * d.r + r * r)
                d.x = (d.x * d.r + x * r) / (d.r + r)
                d.life = undefined
                if (d.r > SLIDE_AT) {
                    d.moving = true
                    d.vy = 0
                }
                return
            }
        }
        drops.push({
            x,
            y,
            r,
            vy: 0,
            moving: r > SLIDE_AT,
            trail: 0,
            wob: Math.random() * 6.3,
            stick: 0,
            t: Math.random() < x / W ? 1 : 0,
        })
        wipe(x, y, r * 0.8, r * 0.8)
    }

    function step(dt: number) {
        if (!W) return
        const area = (W * H) / 1e5
        // new beads arrive at random; mostly small, sometimes a fat drop
        let n = (2 + 26 * rain) * area * dt
        while (n > 0) {
            if (Math.random() < n) {
                const big = Math.random() < 0.07
                land(
                    Math.random() * W,
                    Math.random() * H,
                    big ? 4 + Math.random() * 3.5 : 1.4 + Math.random() * 2
                )
            }
            n -= 1
        }
        const movers: Drop[] = []
        for (const d of drops) {
            if (!d.moving) continue
            movers.push(d)
            if (d.stick > 0) {
                d.stick -= dt
                continue
            }
            if (Math.random() < dt * 0.7) {
                // catches on the glass for a moment
                d.stick = Math.random() * 0.6
                d.vy *= 0.2
                continue
            }
            d.vy = Math.min(d.vy + 140 * dt * (d.r / 4), 30 + d.r * 26)
            const dy = d.vy * dt
            d.y += dy
            d.wob += dt * (2 + Math.random() * 3)
            d.x += Math.sin(d.wob) * 0.18 + (Math.random() - 0.5) * 0.5
            wipe(d.x, d.y, d.r * 1.05, d.r * 1.5)
            d.trail += dy
            if (d.trail > 8 + Math.random() * 22) {
                d.trail = 0
                if (Math.random() < 0.75) {
                    const tr = Math.max(
                        1.1,
                        d.r * (0.16 + Math.random() * 0.18)
                    )
                    drops.push({
                        x: d.x + (Math.random() - 0.5),
                        y: d.y - d.r * 1.3,
                        r: tr,
                        vy: 0,
                        moving: false,
                        trail: 0,
                        wob: 0,
                        stick: 0,
                        t: d.t,
                        life: 5 + Math.random() * 12,
                    })
                    d.r = Math.max(2.4, d.r - tr * 0.3)
                }
            }
            if (d.r < 3.8) d.moving = false
        }
        if (movers.length) {
            for (const d of drops) {
                if (d.moving || d.dead || d.life !== undefined) continue
                for (const m of movers) {
                    const dx = d.x - m.x
                    const dy = d.y - m.y
                    const rr = m.r + d.r
                    if (dy > -m.r * 0.3 && dx * dx + dy * dy < rr * rr) {
                        m.r = Math.min(
                            MAX_RADIUS,
                            Math.sqrt(m.r * m.r + d.r * d.r * 0.8)
                        )
                        d.dead = true
                        break
                    }
                }
            }
        }
        for (const d of drops) {
            if (d.life !== undefined && (d.life -= dt) <= 0) d.dead = true
        }
        drops = drops.filter(d => !d.dead && d.y - d.r < H + 12)
        const max = Math.round(
            (180 + 700 * rain) * Math.min(area / 8, 1.6) + 60
        )
        if (drops.length > max) {
            let extra = drops.length - max
            drops = drops.filter(d => d.moving || extra-- <= 0)
        }
        // condensation creeps back
        f.fillStyle = `rgba(${HAZE},${Math.min(1, dt * 0.18)})`
        f.fillRect(0, 0, W, H)
    }

    function draw() {
        if (!W) return
        g.clearRect(0, 0, W, H)
        for (const d of drops) {
            const h = d.moving ? d.r * 2.5 : d.r * 2
            g.drawImage(sprites[d.t], d.x - d.r, d.y - h * 0.55, d.r * 2, h)
        }
    }

    function resize() {
        const rect = box.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        W = rect.width
        H = rect.height
        hazeC.width = Math.round(W)
        hazeC.height = Math.round(H)
        dropC.width = Math.round(W * dpr)
        dropC.height = Math.round(H * dpr)
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        f.fillStyle = `rgb(${HAZE})`
        f.fillRect(0, 0, W, H)
        drops = drops.filter(d => d.x < W && d.y < H)
        if (!warm) {
            warm = true
            for (let i = 0; i < 240; i++) step(1 / 30)
        }
        draw()
    }

    let last = 0
    function tick(t: number) {
        if (!running) return
        frame = requestAnimationFrame(tick)
        const dt = (t - last) / 1000
        if (dt < FRAME) return
        last = t
        step(Math.min(dt, 0.1))
        draw()
    }
    function start() {
        if (running || opts.reducedMotion) return
        running = true
        last = performance.now()
        frame = requestAnimationFrame(tick)
    }
    function stop() {
        running = false
        cancelAnimationFrame(frame)
    }
    function onVisibility() {
        if (document.hidden) stop()
        else start()
    }

    const observer = new ResizeObserver(resize)
    // observe() fires the callback once right away, which does the first
    // sizing, warm-up and draw; calling resize() here too would do it twice.
    observer.observe(box)
    document.addEventListener('visibilitychange', onVisibility)
    if (!document.hidden) start()

    return {
        destroy() {
            stop()
            observer.disconnect()
            document.removeEventListener('visibilitychange', onVisibility)
            hazeC.remove()
            dropC.remove()
        },
    }
}
