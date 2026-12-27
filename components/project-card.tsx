import Link from "next/link"
import { ArrowUpRight, ExternalLink, Github, Gamepad2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ProjectPreview } from "@/components/project-preview"
import type { Project } from "@/lib/projects"

const hasLink = (url?: string) => Boolean(url && url !== "#")

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Card className="group relative flex flex-col overflow-hidden rounded-2xl hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10 bg-card/55 backdrop-blur-md backdrop-saturate-180">
      {/* Concentric outer (16px) - padding (12-16px) -> crisp inner radius */}
      <div className="px-3.5 pt-3.5 sm:px-4 sm:pt-4">
        <div className="transition-transform duration-500 ease-out group-hover:scale-[1.015]">
          <ProjectPreview
            src={project.preview}
            alt={`${project.title} preview`}
            orientation={project.previewOrientation}
          />
        </div>
      </div>

      <CardHeader className="px-4 sm:px-6 pb-3">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 rounded-full px-2.5 py-0.5">
            {project.category}
          </span>
          <span className="text-xs font-mono text-muted-foreground">{project.period}</span>
        </div>

        <CardTitle className="text-xl sm:text-2xl transition-colors flex items-center justify-between gap-2">
          <Link
            href={`/projects/${project.slug}`}
            className="hover:text-primary after:absolute after:inset-0 flex items-center gap-1.5"
          >
            <span>{project.title}</span>
          </Link>
          <ArrowUpRight className="h-5 w-5 text-muted-foreground shrink-0 transition-transform group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </CardTitle>

        <p className="text-xs sm:text-sm text-primary/80 font-mono">{project.role}</p>

        {project.metrics && project.metrics.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {project.metrics.map((metric) => (
              <span
                key={metric}
                className="text-[11px] font-mono text-foreground/90 bg-muted/80 border border-border rounded-md px-2 py-0.5"
              >
                {metric}
              </span>
            ))}
          </div>
        )}

        <CardDescription className="text-sm sm:text-base leading-relaxed pt-2">{project.summary}</CardDescription>
      </CardHeader>

      <CardContent className="mt-auto px-4 sm:px-6 pt-0 pb-5">
        <div className="mb-4">
          <div className="flex flex-wrap gap-1.5">
            {project.techStack.slice(0, 6).map((tech) => (
              <Badge
                key={tech}
                variant="secondary"
                className="text-[11px] bg-primary/10 text-primary border-primary/20"
              >
                {tech}
              </Badge>
            ))}
            {project.techStack.length > 6 && (
              <Badge variant="secondary" className="text-[11px] bg-muted text-muted-foreground">
                +{project.techStack.length - 6}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
          {hasLink(project.github) && (
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-10 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg text-xs sm:text-sm text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
            >
              <Github className="h-4 w-4" />
              Code
            </a>
          )}
          {hasLink(project.demo) && (
            <a
              href={project.demo}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-10 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg text-xs sm:text-sm text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Live Site
            </a>
          )}
          {project.playUrl && (
            <Link
              href={`/play/${project.slug}`}
              className="relative z-10 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg text-xs sm:text-sm font-medium text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
            >
              <Gamepad2 className="h-4 w-4" />
              Play
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
