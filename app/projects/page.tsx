import type { Metadata } from "next"
import { PageHeader } from "@/components/page-header"
import { ProjectsExplorer } from "@/components/projects-explorer"

export const metadata: Metadata = {
  title: "Projects - Geuel John Rivera",
  description:
    "All projects by Geuel John Rivera — multimodal AI/ML, computer vision, Web3 security, custom languages, and full-stack web apps.",
}

export default function ProjectsPage() {
  return (
    <div className="min-h-[100dvh]">
      <PageHeader backHref="/" backLabel="Home" current="projects" />

      <main className="py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="reveal reveal-1 mb-8 sm:mb-10">
            <h1 className="text-4xl sm:text-5xl font-bold mb-3 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              All Projects
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg max-w-2xl">
              Everything I&apos;ve been building — from multimodal deepfake forensics and custom DSLs to full-stack
              production apps and reinforcement-learning agents.
            </p>
          </div>

          <ProjectsExplorer />
        </div>
      </main>
    </div>
  )
}
