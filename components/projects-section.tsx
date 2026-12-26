import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ProjectCard } from "@/components/project-card"
import { projects } from "@/lib/projects"

const featured = projects.slice(0, 4)

export function ProjectsSection() {
  return (
    <section id="projects" className="py-20 sm:py-24 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10 sm:mb-14">
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary/85 mb-1.5">
            // Selected Work
          </p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.025em] mb-3 sm:mb-4 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            Featured Projects
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto">
            Flagship work spanning multimodal deepfake forensics, Web3 OAuth security, full-stack platforms, and
            reinforcement learning
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {featured.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>

        <div className="text-center mt-10 sm:mt-12">
          <Button
            size="lg"
            className="min-h-12 px-6 bg-primary hover:bg-primary/90 text-primary-foreground group active:scale-[0.98] transition-transform"
            asChild
          >
            <Link href="/projects">
              View All {projects.length} Projects
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
