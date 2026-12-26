import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ExternalLink, Github, Gamepad2, Maximize2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/page-header"
import { ProjectPreview } from "@/components/project-preview"
import { ProjectGallery } from "@/components/project-gallery"
import { GameEmbed } from "@/components/game-embed"
import { projects, getProject } from "@/lib/projects"

const hasLink = (url?: string) => Boolean(url && url !== "#")

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) return { title: "Project Not Found" }
  return {
    title: `${project.title} - Geuel John Rivera`,
    description: project.summary,
  }
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) notFound()

  return (
    <div className="min-h-[100dvh]">
      <PageHeader backHref="/projects" backLabel="All projects" current="projects" />

      <main className="py-10 sm:py-16 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="reveal reveal-1 flex items-center gap-2.5 flex-wrap mb-3">
            <span className="text-xs font-mono uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 rounded-full px-3 py-0.5">
              {project.category}
            </span>
            <p className="text-xs sm:text-sm text-primary/80 font-mono">{project.period}</p>
          </div>

          <h1 className="reveal reveal-1 text-3xl sm:text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            {project.title}
          </h1>
          <p className="reveal reveal-2 text-base sm:text-lg text-muted-foreground mb-5">{project.role}</p>

          {project.metrics && project.metrics.length > 0 && (
            <div className="reveal reveal-2 flex flex-wrap gap-2 mb-6">
              {project.metrics.map((metric) => (
                <span
                  key={metric}
                  className="text-xs font-mono text-foreground bg-muted/80 border border-border rounded-lg px-3 py-1"
                >
                  {metric}
                </span>
              ))}
            </div>
          )}

          <div className="reveal reveal-2 mb-8">
            <ProjectPreview
              src={project.preview}
              alt={`${project.title} preview`}
              orientation={project.previewOrientation}
              variant="detail"
            />
          </div>

          <p className="reveal reveal-3 text-base sm:text-lg leading-relaxed mb-8">{project.description}</p>

          <div className="reveal reveal-3 flex flex-wrap gap-2 mb-8">
            {project.techStack.map((tech) => (
              <Badge key={tech} variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                {tech}
              </Badge>
            ))}
          </div>

          <h2 className="reveal reveal-4 text-xl font-semibold mb-4 text-primary">Highlights</h2>
          <ul className="reveal reveal-4 space-y-3 mb-10">
            {project.highlights.map((h) => (
              <li key={h} className="flex gap-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                <span className="text-primary shrink-0">▹</span>
                {h}
              </li>
            ))}
          </ul>

          {project.gallery && project.gallery.length > 0 && (
            <div className="reveal reveal-5 mb-10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-primary">Verified Figures &amp; Benchmarks</h2>
                <span className="text-xs font-mono text-muted-foreground">Tap any chart to zoom</span>
              </div>
              <ProjectGallery items={project.gallery} />
            </div>
          )}

          {project.playUrl && (
            <div className="reveal reveal-5 mb-10 max-w-xl mx-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-primary flex items-center gap-2">
                  <Gamepad2 className="h-5 w-5" />
                  Play it here
                </h2>
                <Link
                  href={`/play/${project.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors min-h-9 px-2"
                >
                  <Maximize2 className="h-4 w-4" />
                  Fullscreen
                </Link>
              </div>
              <GameEmbed src={project.playUrl} title={project.title} className="h-[65dvh] min-h-[420px] sm:min-h-[540px]" />
            </div>
          )}

          {(hasLink(project.github) || hasLink(project.demo) || project.playUrl) && (
            <div className="reveal reveal-6 flex flex-wrap gap-3">
              {project.playUrl && (
                <Button asChild className="min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground">
                  <Link href={`/play/${project.slug}`}>
                    <Gamepad2 className="mr-2 h-4 w-4" />
                    Play Fullscreen
                  </Link>
                </Button>
              )}
              {hasLink(project.demo) && (
                <Button asChild className="min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground">
                  <a href={project.demo} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Live Site
                  </a>
                </Button>
              )}
              {hasLink(project.github) && (
                <Button asChild variant="outline" className="min-h-11 border-primary/30 hover:bg-primary/10 bg-transparent">
                  <a href={project.github} target="_blank" rel="noopener noreferrer">
                    <Github className="mr-2 h-4 w-4" />
                    View Code
                  </a>
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
