import { Separator } from '~/components/ui/separator'
import type { ResearchProject } from '~/lib/types'
import { calendarDate, cn } from '~/lib/utils'

type Props = {
    projects: ResearchProject[]
}

const linkStyle =
    'text-muted-foreground hover:text-primary/70 focus:text-primary/70'

export default function ResearchProjects({ projects }: Props) {
    if (projects.length === 0) {
        return (
            <div className="mx-auto my-8 text-red-500">No projects found.</div>
        )
    }

    return (
        <ul className="my-8 flex list-none flex-col gap-8 p-0">
            {projects.map(project => (
                <li
                    key={project.slug}
                    className={cn([
                        'm-0 p-0',
                        'border bg-card/40',
                        'transition-[transform,box-shadow] duration-300 ease-in-out hover:-translate-y-2',
                        'shadow-lg hover:shadow-primary/30 dark:hover:shadow-primary/10',
                    ])}
                >
                    <div className="flex flex-col items-center gap-3 p-4 md:flex-row md:gap-6">
                        {project.image && (
                            <div className="w-full md:w-1/3">
                                <img
                                    className="mx-auto my-0 h-auto w-full overflow-hidden rounded border-2 border-ring/60"
                                    src={project.image.src}
                                    width={project.image.width}
                                    height={project.image.height}
                                    alt=""
                                    loading="lazy"
                                />
                            </div>
                        )}
                        <div className="flex w-full flex-col gap-2 md:w-2/3">
                            <span className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <time className="text-xs font-bold text-primary">
                                    {calendarDate(project.datePublished)}
                                </time>
                                <span className="ml-auto text-xs text-muted-foreground">
                                    {project.status === 'Published' ? (
                                        project.link ? (
                                            <a
                                                href={project.link}
                                                className={linkStyle}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                {project.publication}
                                            </a>
                                        ) : (
                                            project.publication
                                        )
                                    ) : (
                                        'Working Paper'
                                    )}
                                </span>
                            </span>
                            <strong className="block font-serif text-xl">
                                {project.title}
                            </strong>
                            {project.subtitle && (
                                <span className="block text-lg italic text-secondary-foreground">
                                    {project.subtitle}
                                </span>
                            )}
                            <div
                                className="[&_p]:my-0 [&_p]:text-sm [&_p]:font-light"
                                dangerouslySetInnerHTML={{
                                    __html: project.descriptionHtml,
                                }}
                            />
                            <div className="flex flex-row items-center space-x-4 text-xs">
                                {project.manuscript && (
                                    <a
                                        className={linkStyle}
                                        href={project.manuscript}
                                        download
                                    >
                                        PDF
                                    </a>
                                )}
                                {project.slides && (
                                    <>
                                        <Separator
                                            orientation="vertical"
                                            className="h-4"
                                        />
                                        <a
                                            className={linkStyle}
                                            href={project.slides}
                                            download
                                        >
                                            Slides
                                        </a>
                                    </>
                                )}
                            </div>
                            {project.categories.length > 0 && (
                                <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                                    {project.categories.map(category => (
                                        <li
                                            key={category}
                                            className="m-0 border bg-card/60 px-2 py-1 text-xs font-medium text-primary"
                                        >
                                            {category}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    )
}
