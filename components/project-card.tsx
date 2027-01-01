import Link from "next/link"
import { ArrowUpRight, ExternalLink, Github, Gamepad2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ProjectPreview } from "@/components/project-preview"
import type { Project } from "@/lib/projects"

const hasLink = (url?: string) => Boolean(url && url !== "#")

interface ProjectCardProps {
  project: Project
  /** Renders as a wide 2-column horizontal flagship spotlight on desktop. */
  featured?: boolean
  indexLabel?: string
}

export function ProjectCard({ project, featured = false, indexLabel }: ProjectCardProps) {
  return (
    <Card
      className={`group relative overflow-hidden rounded-2xl border-border/80 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 bg-card/65 backdrop-blur-md backdrop-saturate-180 ${
        featured ? "grid grid-cols-1 lg:grid-cols-12 gap-0" : "flex flex-col"
      }`}
    >
      {/* Concentric outer (16px) - padding (14-16px) -> crisp inner radius */}
      <div className={featured ? "lg:col-span-7 p-3.5 sm:p-4 lg:p-5 flex items-center" : "px-3.5 pt-3.5 sm:px-4 sm:pt-4"}>
        <div className="w-full transition-transform duration-500 ease-out group-hover:scale-[1.012]">
          <ProjectPreview
            src={project.preview}
            alt={`${project.title} preview`}
            orientation={project.previewOrientation}
          />
        </div>
      </div>

      <div className={featured ? "lg:col-span-5 flex flex-col justify-between" : "flex flex-col flex-1"}>
        <CardHeader className={featured ? "px-4 sm:px-6 lg:pt-6 pb-3" : "px-4 sm:px-5 pb-3"}>
          {/* Tier 1: Category eyebrow pill + period */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] font-mono font-medium uppercase tracking-[0.12em] text-primary">
              {indexLabel ? `${indexLabel} · ` : ""}
              {project.category}
            </span>
            <span className="text-[11px] font-mono text-muted-foreground">{project.period}</span>
          </div>

          {/* Tier 2: Display title + accented role */}
          <CardTitle
            className={`${
              featured ? "text-2xl sm:text-3xl" : "text-xl sm:text-[1.4rem]"
            } font-bold tracking-[-0.02em] text-foreground transition-colors flex items-center justify-between gap-2`}
          >
            <Link
              href={`/projects/${project.slug}`}
              className="hover:text-primary after:absolute after:inset-0 flex items-center gap-1.5"
            >
              <span>{project.title}</span>
            </Link>
            <ArrowUpRight
              aria-hidden="true"
              className="h-5 w-5 text-muted-foreground shrink-0 transition-transform duration-200 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </CardTitle>

          <p className="text-xs font-mono text-primary/85 mt-0.5">{project.role}</p>

          {/* Tier 3: Scannable high-contrast metric chips */}
          {project.metrics && project.metrics.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2.5">
              {project.metrics.map((metric) => (
                <span
                  key={metric}
                  className="inline-flex items-center rounded-md border border-border/90 bg-background/85 px-2 py-0.5 text-[11px] font-mono font-semibold text-foreground"
                >
                  {metric}
                </span>
              ))}
            </div>
          )}

          {/* Tier 4: Soft readable summary */}
          <CardDescription className="text-sm leading-relaxed text-muted-foreground pt-2.5 max-w-prose">
            {project.summary}
          </CardDescription>
        </CardHeader>

        <CardContent className={featured ? "mt-auto px-4 sm:px-6 pt-0 pb-6" : "mt-auto px-4 sm:px-5 pt-0 pb-4"}>
          {/* Distinct compact outlined tech tags */}
          <div className="flex flex-wrap gap-1.5 mb-3.5">
            {project.techStack.slice(0, featured ? 6 : 5).map((tech) => (
              <span
                key={tech}
                className="inline-flex items-center rounded-md border border-border/70 bg-muted/55 px-2 py-0.5 text-[11px] font-mono text-foreground/85"
              >
                {tech}
              </span>
            ))}
            {project.techStack.length > (featured ? 6 : 5) && (
              <span className="inline-flex items-center rounded-md border border-border/50 bg-muted/30 px-2 py-0.5 text-[11px] font-mono text-muted-foreground">
                +{project.techStack.length - (featured ? 6 : 5)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-border/60">
            {hasLink(project.github) && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg text-xs sm:text-sm text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
              >
                <Github aria-hidden="true" className="h-4 w-4" />
                Code
              </a>
            )}
            {hasLink(project.demo) && (
              <a
                href={project.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg text-xs sm:text-sm text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
              >
                <ExternalLink aria-hidden="true" className="h-4 w-4" />
                Live Site
              </a>
            )}
            {project.playUrl && (
              <Link
                href={`/play/${project.slug}`}
                className="relative z-10 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg text-xs sm:text-sm font-medium text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
              >
                <Gamepad2 aria-hidden="true" className="h-4 w-4" />
                Play
              </Link>
            )}
          </div>
        </CardContent>
      </div>
    </Card>
  )
}
