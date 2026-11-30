import { RiArrowRightUpLine } from '@remixicon/react'
import CNCFLogo from '~/images/cncf-stacked-logo.png'
import type { OpenSourceProject } from '~/lib/types'
import { cn } from '~/lib/utils'

type Props = {
    projects: OpenSourceProject[]
}

// Small marks shown beside the organization name in a card's meta row.
const orgLogos: Record<string, string> = {
    'Apache Software Foundation':
        'https://www.apache.org/foundation/press/kit/feather.svg',
    'Cloud Native Computing Foundation': CNCFLogo,
}

// Same treatment as the PDF/Slides links on research cards.
const linkStyle =
    'inline-flex items-center gap-1 text-muted-foreground no-underline transition-[color] hover:text-neon focus:text-neon'

/** ACTIVE glows like a lit sign; INACTIVE is an unlit tube. */
function StatusBadge({ active }: { active: boolean }) {
    return (
        <span
            className={cn([
                'ml-auto shrink-0 border px-1.5 py-px text-[10px] uppercase tracking-[0.08em]',
                active
                    ? 'border-neon-2/60 text-neon-2 shadow-[0_0_8px_color-mix(in_oklch,var(--neon-2)_35%,transparent)]'
                    : 'border-border text-muted-foreground',
            ])}
        >
            {active ? 'Active' : 'Inactive'}
        </span>
    )
}

export default function OpenSourceProjects({ projects }: Props) {
    if (projects.length === 0) {
        return (
            <div className="mx-auto my-8 text-red-500">No projects found.</div>
        )
    }

    return (
        <ul className="my-8 flex list-none flex-col gap-8 p-0">
            {projects.map(project => {
                const logo = project.organization
                    ? orgLogos[project.organization]
                    : undefined
                const meta = [project.organization, project.role]
                    .filter(Boolean)
                    .join(' · ')
                return (
                    <li
                        key={project.slug}
                        className="m-0 border bg-card/85 p-0"
                    >
                        <div className="flex flex-col gap-2 p-4">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                {logo && (
                                    <img
                                        className="not-prose m-0 size-4 shrink-0 object-contain"
                                        src={logo}
                                        alt=""
                                        width="16"
                                        height="16"
                                        loading="lazy"
                                        decoding="async"
                                    />
                                )}
                                {meta && <span>{meta}</span>}
                                <StatusBadge active={project.active} />
                            </div>
                            <strong className="block text-[17px] leading-snug">
                                {project.title}
                            </strong>
                            <div
                                className="[&_p]:my-0 [&_p]:text-sm [&_p]:text-muted-foreground [&_p+p]:mt-3"
                                dangerouslySetInnerHTML={{
                                    __html: project.descriptionHtml,
                                }}
                            />
                            <div className="flex flex-row items-center gap-4 text-xs">
                                <a
                                    className={linkStyle}
                                    href={project.github}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                >
                                    GitHub
                                    <RiArrowRightUpLine
                                        size={12}
                                        aria-hidden="true"
                                    />
                                </a>
                            </div>
                            {project.categories.length > 0 && (
                                <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                                    {project.categories.map(category => (
                                        <li
                                            key={category}
                                            className="m-0 border px-2 py-0.5 text-xs tracking-[0.02em] text-chart-2"
                                        >
                                            {category}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </li>
                )
            })}
        </ul>
    )
}
