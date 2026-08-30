import { GitHubIcon } from '~/components/brand/BrandIcons'
import CNCFLogo from '~/images/cncf-stacked-logo.png'
import type { OpenSourceProject } from '~/lib/types'
import { cn } from '~/lib/utils'

type Props = {
    projects: OpenSourceProject[]
}

const orgLogos: Record<string, { src: string; width: number }> = {
    'Apache Software Foundation': {
        src: 'https://www.apache.org/foundation/press/kit/feather.svg',
        width: 20,
    },
    'Cloud Native Computing Foundation': { src: CNCFLogo, width: 30 },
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
                return (
                    <li
                        key={project.slug}
                        className={cn([
                            'm-0 p-0',
                            'border bg-card/40',
                            'transition-[transform,box-shadow] duration-300 ease-in-out hover:-translate-y-2',
                            'shadow-lg hover:shadow-primary/30 dark:hover:shadow-primary/10',
                        ])}
                    >
                        <div className="flex flex-col gap-2 p-8">
                            <strong className="block font-serif text-xl">
                                {project.title}
                            </strong>
                            <div
                                className="[&_p]:my-0 [&_p]:text-sm [&_p]:font-light [&_p+p]:mt-2"
                                dangerouslySetInnerHTML={{
                                    __html: project.descriptionHtml,
                                }}
                            />
                            <div className="inline-flex items-center gap-10">
                                <div className="inline-flex items-center gap-4">
                                    {logo && project.organization && (
                                        <img
                                            className="m-0"
                                            src={logo.src}
                                            alt={project.organization}
                                            width={logo.width}
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    )}
                                    <a
                                        href={project.github}
                                        target="_blank"
                                        rel="noreferrer noopener"
                                        aria-label={`${project.title} on GitHub`}
                                    >
                                        <GitHubIcon size={30} />
                                    </a>
                                </div>
                                {project.categories.length > 0 && (
                                    <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                                        {project.categories.map(category => (
                                            <li
                                                key={category}
                                                className="mx-0 border bg-card/60 px-2 py-1 text-xs font-medium text-primary"
                                            >
                                                {category}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </li>
                )
            })}
        </ul>
    )
}
