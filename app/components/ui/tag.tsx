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
                    'text-xs tracking-[0.02em]',
                    'border',
                    'transition-[color,background-color,opacity] duration-300',
                    selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input text-muted-foreground hover:cursor-pointer hover:text-foreground',
                    disabled ? 'opacity-25' : 'opacity-100',
                ])}
            >
                {tag}
            </button>
        </li>
    )
}

export { Tag }
