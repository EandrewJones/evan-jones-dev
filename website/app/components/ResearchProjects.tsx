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
                    {/* flow-root contains the floated image when the text is shorter than it */}
                    <div className="flow-root p-4">
                        {project.image && (
                            <img
                                className="float-left my-0 mb-2 mr-6 h-auto w-1/3 max-w-[300px] rounded border-2 border-ring/60"
                                src={project.image.src}
                                width={project.image.width}
                                height={project.image.height}
                                alt=""
                                loading="lazy"
                            />
                        )}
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
                        <strong className="mt-2 block font-serif text-xl">
                            {project.title}
                        </strong>
                        {project.subtitle && (
                            <span className="mt-2 block text-lg italic text-secondary-foreground">
                                {project.subtitle}
                            </span>
                        )}
                        <div
                            className="mt-2 [&_p]:my-0 [&_p]:text-sm [&_p]:font-light [&_p+p]:mt-2"
                            dangerouslySetInnerHTML={{
                                __html: project.descriptionHtml,
                            }}
                        />
                        <div className="mt-2 flex flex-row items-center space-x-4 text-xs">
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
                            <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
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
                </li>
            ))}
        </ul>
    )
}
