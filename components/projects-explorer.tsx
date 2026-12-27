"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowUpRight, ExternalLink, Gamepad2, Github } from "lucide-react"
import { ProjectPreview } from "@/components/project-preview"
import { projects, projectCategories, type ProjectCategory } from "@/lib/projects"

const hasLink = (url?: string) => Boolean(url && url !== "#")

export function ProjectsExplorer() {
  const [selected, setSelected] = useState<"All" | ProjectCategory>("All")

  const filtered = selected === "All" ? projects : projects.filter((p) => p.category === selected)

  return (
    <div>
      {/* Mobile-friendly horizontal scroll-snap category pills */}
      <div className="reveal reveal-2 flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-8 snap-x">
        {projectCategories.map((cat) => {
          const count = cat === "All" ? projects.length : projects.filter((p) => p.category === cat).length
          const active = selected === cat
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelected(cat)}
              className={`snap-start shrink-0 min-h-10 px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all active:scale-95 inline-flex items-center gap-2 ${
                active
                  ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25"
                  : "bg-card/60 text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
              }`}
            >
              <span>{cat}</span>
              <span
                className={`text-[11px] font-mono rounded-full px-1.5 py-0.5 ${
                  active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Responsive project cards with always-visible previews + blurred category switch */}
      <ul key={selected} className="blur-slide-in space-y-5">
        {filtered.map((project, i) => (
          <li
            key={project.slug}
            className="group relative rounded-2xl border border-border bg-card/50 backdrop-blur-sm hover:border-primary/50 transition-all duration-300 overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 sm:gap-6 p-4 sm:p-6 items-center">
              <div className="w-full">
                <ProjectPreview
                  src={project.preview}
                  alt={`${project.title} preview`}
                  orientation={project.previewOrientation}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 rounded-full px-2.5 py-0.5">
                      {project.category}
                    </span>
                    <span className="text-xs font-mono text-muted-foreground">{project.period}</span>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-muted-foreground shrink-0 transition-transform group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>

                <h2 className="text-xl sm:text-2xl font-semibold group-hover:text-primary transition-colors">
                  <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0">
                    {project.title}
                  </Link>
                </h2>

                <p className="text-xs sm:text-sm text-primary/80 font-mono mt-0.5">{project.role}</p>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{project.summary}</p>

                {project.metrics && project.metrics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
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

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {project.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="text-[11px] font-mono text-primary/85 bg-primary/10 border border-primary/20 rounded px-2 py-0.5"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-border/60">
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
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
