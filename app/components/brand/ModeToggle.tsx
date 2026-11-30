import { Moon, Sun } from 'lucide-react'
import { Button } from '~/components/ui/button'
import { toggleTheme } from '~/lib/theme'

export function ModeToggle({ className }: { className?: string }) {
    return (
        <Button
            variant="ghost"
            size="icon"
            className={className}
            onClick={toggleTheme}
        >
            <Sun className="size-[1.2rem] rotate-0 scale-100 transition-transform duration-300 dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute size-[1.2rem] rotate-90 scale-0 transition-transform duration-300 dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
        </Button>
    )
}
