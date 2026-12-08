import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ExternalLink } from "lucide-react"
import { GameEmbed } from "@/components/game-embed"
import { ThemeToggle } from "@/components/theme-toggle"
import { projects, getProject } from "@/lib/projects"

const playable = projects.filter((p) => p.playUrl)

export function generateStaticParams() {
  return playable.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) return { title: "Play" }
  return { title: `Play ${project.title} - Geuel John Rivera`, description: project.summary }
}

export default async function PlayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project || !project.playUrl) notFound()

  return (
    <main className="flex h-[100dvh] flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 sm:px-6 py-2.5">
        <Link
          href={`/projects/${project.slug}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors min-h-10"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Back to project</span>
          <span className="sm:hidden">Back</span>
        </Link>
        <h1 className="truncate text-sm font-semibold">{project.title}</h1>
        <div className="flex items-center gap-2">
          {project.demo && (
            <a
              href={project.demo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground hover:text-primary transition-colors min-h-10 px-2"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Open on host</span>
            </a>
          )}
          <ThemeToggle />
        </div>
      </header>

      <div className="flex-1 p-2 sm:p-4">
        <GameEmbed src={project.playUrl} title={project.title} className="h-full" />
      </div>
    </main>
  )
}
