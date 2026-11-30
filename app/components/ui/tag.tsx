import { cn } from '~/lib/utils'

interface TagProps {
    tag: string
    selected: boolean
    onClick?: () => void
    disabled?: boolean
}

function Tag({ tag, selected, onClick, disabled }: TagProps) {
    return (
        <li className="m-0 p-0">
            <button
                type="button"
                onClick={onClick}
                disabled={disabled}
                aria-pressed={selected}
                className={cn([
                    'px-2 py-1',
                    'text-xs font-medium',
                    'border',
                    'transition-opacity duration-300',
                    selected
                        ? 'text-primary bg-secondary/70'
                        : 'text-accent-foreground/70 bg-card/60 hover:bg-secondary/70 hover:cursor-pointer hover:text-accent-foreground',
                    disabled ? 'opacity-25' : 'opacity-100',
                ])}
            >
                {tag}
            </button>
        </li>
    )
}

export { Tag }
