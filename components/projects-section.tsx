import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { ProjectCard } from "@/components/project-card"
import { projects } from "@/lib/projects"

const flagship = projects[0]
const secondary = projects.slice(1, 4)

export function ProjectsSection() {
  return (
    <section id="projects" className="py-16 sm:py-24 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Left-aligned editorial header with right-aligned index rail */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-8 sm:mb-10 border-b border-border/60">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary/85 mb-1.5">
              02 / Selected Work
            </p>
            <h2 className="heading-gradient-hover inline-block text-3xl sm:text-5xl font-bold tracking-[-0.025em]">
              Featured Projects
            </h2>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5">
            <p className="text-muted-foreground text-sm sm:text-base max-w-md md:text-right leading-relaxed">
              Multimodal deepfake forensics, passwordless OAuth security, production web systems, and RL agents.
            </p>
            <span className="text-[11px] font-mono text-primary/80">
              SHOWING 04 OF {String(projects.length).padStart(2, "0")} SHIPPED
            </span>
          </div>
        </div>

        {/* Asymmetric Editorial Bento: Flagship 2-col spotlight + 3-col secondary rail */}
        <div className="space-y-6 sm:space-y-7">
          {flagship && <ProjectCard project={flagship} featured indexLabel="01 · FLAGSHIP" />}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {secondary.map((project, idx) => (
              <ProjectCard
                key={project.slug}
                project={project}
                indexLabel={String(idx + 2).padStart(2, "0")}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-start sm:justify-end mt-10">
          <Link href="/projects" className="rim-glow-btn group">
            <span className="rim-glow-inner min-h-12 px-6">
              Explore All {projects.length} Projects
              <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  )
}
