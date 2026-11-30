import { Separator } from '~/components/ui/separator'
import Bryce from '~/images/bryce-headshot.jpg'
import Coco from '~/images/coco-headshot.jpg'
import Headshot from '~/images/evan-headshot.jpg'
import { cn } from '~/lib/utils'

export default function ProfileInset() {
    return (
        <div className="flex-col border bg-background/60 backdrop-blur-sm">
            <div className="grid gap-4 px-4 py-8 sm:px-6">
                <img
                    className="m-0 mx-auto block size-16 rounded-full border-2 border-ring/60"
                    src={Headshot}
                    alt="Evan Jones"
                    width="60"
                    height="60"
                    loading="lazy"
                    decoding="async"
                />

                <div>
                    <h5
                        className={cn([
                            'mb-0.5 leading-6',
                            'text-center text-date',
                            'font-semibold uppercase tracking-[0.08em] text-xs',
                        ])}
                    >
                        Evan Jones
                    </h5>
                    <p className="m-0 my-2 text-center text-sm text-foreground">
                        Founding Senior Staff Engineer{' '}
                        <span className="font-bold">@</span>{' '}
                        <a
                            href="https://tryhoma.com"
                            className={cn([
                                'font-bold text-muted-foreground transition-[color]',
                                'hover:text-neon focus:text-neon',
                            ])}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Homa
                        </a>
                    </p>
                    <p className="my-3 text-center text-xs text-muted-foreground">
                        Former SWE at ARLIS, QuestStudio. Animal dad. Bonafide
                        political science nerd.
                    </p>
                </div>

                <Separator className="mx-auto my-2 w-3/4" />

                <div className="flex flex-row justify-items-center">
                    <img
                        className="m-0 mx-auto block size-16 rounded-full border-2 border-ring/60"
                        src={Coco}
                        alt="Coco"
                        width="60"
                        height="60"
                        loading="lazy"
                        decoding="async"
                    />
                    <img
                        className="m-0 mx-auto block size-16 rounded-full border-2 border-ring/60"
                        src={Bryce}
                        alt="Bryce"
                        width="60"
                        height="60"
                        loading="lazy"
                        decoding="async"
                    />
                </div>
            </div>
        </div>
    )
}
