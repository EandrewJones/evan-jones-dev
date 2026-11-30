import { RiArrowLeftLine, RiArrowRightLine } from '@remixicon/react'
import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react'
import Bryce from '~/images/bryce-headshot.jpg'
import Coco from '~/images/coco-headshot.jpg'
import Headshot from '~/images/evan-headshot.jpg'
import { cn } from '~/lib/utils'

type Card = {
    who: string
    name: string
    type: string
    image: string
    body: ReactNode
    footer: string
}

const CARDS: Card[] = [
    {
        who: 'evan',
        name: 'Evan Jones',
        type: 'Engineer',
        image: Headshot,
        body: (
            <>
                <p className="m-0 text-[12px] leading-snug text-foreground">
                    Founding Senior Staff Engineer @{' '}
                    <a
                        href="https://tryhoma.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-muted-foreground no-underline transition-[color] hover:text-neon"
                        // a link inside the card opens, it doesn't flip
                        onClick={event => event.stopPropagation()}
                    >
                        Homa
                    </a>
                </p>
                <p className="m-0 text-[11px] leading-snug text-muted-foreground">
                    Former SWE at ARLIS, QuestStudio. Animal dad. Bonafide
                    political science nerd.
                </p>
            </>
        ),
        footer: 'evanjones.dev',
    },
    {
        who: 'coco',
        name: 'Coco',
        type: 'Good Dog',
        image: Coco,
        body: (
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[11px] leading-snug">
                <li className="m-0 p-0">
                    <b className="text-foreground">Zoomies</b>{' '}
                    <span className="text-muted-foreground">
                        · sudden laps of the yard
                    </span>
                </li>
                <li className="m-0 p-0">
                    <b className="text-foreground">Fetch</b>{' '}
                    <span className="text-muted-foreground">
                        · never once dropped it
                    </span>
                </li>
            </ul>
        ),
        footer: 'Chief Morale Officer',
    },
    {
        who: 'bryce',
        name: 'Bryce',
        type: 'Cat',
        image: Bryce,
        body: (
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[11px] leading-snug">
                <li className="m-0 p-0">
                    <b className="text-foreground">Keyboard Nap</b>{' '}
                    <span className="text-muted-foreground">
                        · blocks all deploys
                    </span>
                </li>
                <li className="m-0 p-0">
                    <b className="text-foreground">Gravity Test</b>{' '}
                    <span className="text-muted-foreground">
                        · anything on a desk
                    </span>
                </li>
            </ul>
        ),
        footer: 'Head of Code Review',
    },
]

const LEAVE_MS = 260

/**
 * Evan, Coco and Bryce as a deck of trading cards. Tap the card, use the
 * arrows or arrow keys, or swipe; the top card slides off to the back.
 * Evan's card is on top in the prerendered HTML and the first client render.
 */
export default function ProfileInset() {
    const [top, setTop] = useState(0)
    const [leaving, setLeaving] = useState(false)
    const swipeStart = useRef<number | null>(null)
    const swiped = useRef(false)
    const count = CARDS.length

    const next = () => {
        if (leaving) return
        const reduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
        if (reduced) {
            setTop(t => (t + 1) % count)
            return
        }
        setLeaving(true)
        window.setTimeout(() => {
            setTop(t => (t + 1) % count)
            setLeaving(false)
        }, LEAVE_MS)
    }
    const prev = () => {
        if (!leaving) setTop(t => (t - 1 + count) % count)
    }
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'ArrowRight') {
            event.preventDefault()
            next()
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault()
            prev()
        }
    }

    return (
        <div className="flex-col border bg-background/60 px-6 pb-5 pt-6 backdrop-blur-sm">
            <div
                data-deck=""
                role="group"
                aria-roledescription="card deck"
                aria-label="Evan, Coco and Bryce"
                tabIndex={0}
                onKeyDown={onKeyDown}
                onClick={() => {
                    if (swiped.current) {
                        swiped.current = false
                        return
                    }
                    next()
                }}
                onPointerDown={event => {
                    swipeStart.current = event.clientX
                }}
                onPointerUp={event => {
                    const start = swipeStart.current
                    swipeStart.current = null
                    if (start === null || Math.abs(event.clientX - start) < 40)
                        return
                    swiped.current = true
                    if (event.clientX < start) next()
                    else prev()
                }}
                className="profile-deck"
            >
                {CARDS.map((card, i) => {
                    const pos = (i - top + count) % count
                    return (
                        <article
                            key={card.who}
                            data-who={card.who}
                            data-pos={pos}
                            aria-hidden={pos !== 0}
                            inert={pos !== 0}
                            className={cn([
                                'profile-card',
                                pos === 0 && leaving && 'leaving',
                            ])}
                        >
                            <header className="flex items-baseline justify-between gap-2">
                                <span className="text-[13px] font-bold">
                                    {card.name}
                                </span>
                                <span className="profile-card-type">
                                    {card.type}
                                </span>
                            </header>
                            <div className="aspect-square overflow-hidden border">
                                <img
                                    className="m-0 block size-full object-cover"
                                    src={card.image}
                                    alt={card.name}
                                    width="240"
                                    height="240"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                {card.body}
                            </div>
                            <footer className="mt-auto flex justify-between text-[10px] text-muted-foreground">
                                <span>{card.footer}</span>
                                <span>
                                    {String(i + 1).padStart(3, '0')}/
                                    {String(count).padStart(3, '0')}
                                </span>
                            </footer>
                        </article>
                    )
                })}
            </div>
            <div className="mt-4 flex items-center justify-center gap-3.5">
                <button
                    type="button"
                    data-deck-prev=""
                    aria-label="Previous card"
                    onClick={prev}
                    className="profile-deck-btn"
                >
                    <RiArrowLeftLine size={14} />
                </button>
                <div className="flex gap-1.5" aria-hidden="true">
                    {CARDS.map((card, i) => (
                        <i
                            key={card.who}
                            className={cn([
                                'block size-1.5 bg-muted',
                                i === top &&
                                    'bg-neon shadow-[0_0_6px_var(--neon)]',
                            ])}
                        />
                    ))}
                </div>
                <button
                    type="button"
                    data-deck-next=""
                    aria-label="Next card"
                    onClick={next}
                    className="profile-deck-btn"
                >
                    <RiArrowRightLine size={14} />
                </button>
            </div>
        </div>
    )
}
