"use client"

import { useState } from "react"
import {
  SiPython,
  SiTypescript,
  SiJavascript,
  SiOpenjdk,
  SiPhp,
  SiC,
  SiCplusplus,
  SiLaravel,
  SiFastapi,
  SiFlask,
  SiNodedotjs,
  SiPostgresql,
  SiMysql,
  SiSqlite,
  SiSupabase,
  SiRedis,
  SiReact,
  SiNextdotjs,
  SiTailwindcss,
  SiVite,
  SiHtml5,
  SiCss3,
  SiBootstrap,
  SiFigma,
  SiPytorch,
  SiHuggingface,
  SiOpencv,
  SiScikitlearn,
  SiTensorflow,
  SiPandas,
  SiNumpy,
  SiDocker,
  SiGit,
  SiGithub,
  SiGithubactions,
  SiLinux,
  SiVercel,
  SiRender,
  SiStreamlit,
  SiFirebase,
  SiPostman,
} from "react-icons/si"

const techStacks = [
  {
    code: "01",
    category: "AI & Vision",
    technologies: [
      { name: "PyTorch", icon: SiPytorch, accent: "group-hover/chip:text-[#EE4C2C]" },
      { name: "Hugging Face", icon: SiHuggingface, accent: "group-hover/chip:text-[#FFD21E]" },
      { name: "OpenCV", icon: SiOpencv, accent: "group-hover/chip:text-[#5C3EE8]" },
      { name: "Scikit-learn", icon: SiScikitlearn, accent: "group-hover/chip:text-[#F7931E]" },
      { name: "TensorFlow", icon: SiTensorflow, accent: "group-hover/chip:text-[#FF6F00]" },
      { name: "Pandas", icon: SiPandas, accent: "group-hover/chip:text-primary" },
      { name: "NumPy", icon: SiNumpy, accent: "group-hover/chip:text-[#4DABCF]" },
    ],
  },
  {
    code: "02",
    category: "Languages",
    technologies: [
      { name: "Python", icon: SiPython, accent: "group-hover/chip:text-[#3776AB]" },
      { name: "TypeScript", icon: SiTypescript, accent: "group-hover/chip:text-[#3178C6]" },
      { name: "JavaScript", icon: SiJavascript, accent: "group-hover/chip:text-[#F7DF1E]" },
      { name: "Java", icon: SiOpenjdk, accent: "group-hover/chip:text-[#E76F00]" },
      { name: "PHP", icon: SiPhp, accent: "group-hover/chip:text-[#777BB4]" },
      { name: "C", icon: SiC, accent: "group-hover/chip:text-[#A8B9CC]" },
      { name: "C++", icon: SiCplusplus, accent: "group-hover/chip:text-[#00599C]" },
    ],
  },
  {
    code: "03",
    category: "Frontend",
    technologies: [
      { name: "React", icon: SiReact, accent: "group-hover/chip:text-[#61DAFB]" },
      { name: "Next.js", icon: SiNextdotjs, accent: "group-hover/chip:text-foreground" },
      { name: "Tailwind CSS", icon: SiTailwindcss, accent: "group-hover/chip:text-[#06B6D4]" },
      { name: "Vite", icon: SiVite, accent: "group-hover/chip:text-[#646CFF]" },
      { name: "Bootstrap", icon: SiBootstrap, accent: "group-hover/chip:text-[#7952B3]" },
      { name: "HTML5", icon: SiHtml5, accent: "group-hover/chip:text-[#E34F26]" },
      { name: "CSS3", icon: SiCss3, accent: "group-hover/chip:text-[#1572B6]" },
      { name: "Figma", icon: SiFigma, accent: "group-hover/chip:text-[#F24E1E]" },
    ],
  },
  {
    code: "04",
    category: "Backend & Data",
    technologies: [
      { name: "Laravel", icon: SiLaravel, accent: "group-hover/chip:text-[#FF2D20]" },
      { name: "FastAPI", icon: SiFastapi, accent: "group-hover/chip:text-[#009688]" },
      { name: "Node.js", icon: SiNodedotjs, accent: "group-hover/chip:text-[#339933]" },
      { name: "Flask", icon: SiFlask, accent: "group-hover/chip:text-foreground" },
      { name: "PostgreSQL", icon: SiPostgresql, accent: "group-hover/chip:text-[#4169E1]" },
      { name: "MySQL", icon: SiMysql, accent: "group-hover/chip:text-[#4479A1]" },
      { name: "Supabase", icon: SiSupabase, accent: "group-hover/chip:text-[#3ECF8E]" },
      { name: "Redis", icon: SiRedis, accent: "group-hover/chip:text-[#DC382D]" },
      { name: "SQLite", icon: SiSqlite, accent: "group-hover/chip:text-[#0F80CC]" },
    ],
  },
  {
    code: "05",
    category: "Cloud & Tools",
    technologies: [
      { name: "Docker", icon: SiDocker, accent: "group-hover/chip:text-[#2496ED]" },
      { name: "Git", icon: SiGit, accent: "group-hover/chip:text-[#F05032]" },
      { name: "GitHub", icon: SiGithub, accent: "group-hover/chip:text-foreground" },
      { name: "GH Actions", icon: SiGithubactions, accent: "group-hover/chip:text-[#2088FF]" },
      { name: "Linux", icon: SiLinux, accent: "group-hover/chip:text-foreground" },
      { name: "Vercel", icon: SiVercel, accent: "group-hover/chip:text-foreground" },
      { name: "Render", icon: SiRender, accent: "group-hover/chip:text-foreground" },
      { name: "Streamlit", icon: SiStreamlit, accent: "group-hover/chip:text-[#FF4B4B]" },
      { name: "Firebase", icon: SiFirebase, accent: "group-hover/chip:text-[#FFCA28]" },
      { name: "Postman", icon: SiPostman, accent: "group-hover/chip:text-[#FF6C37]" },
    ],
  },
]

const categories = ["All", ...techStacks.map((s) => s.category)]

export function TechStackSection() {
  const [selected, setSelected] = useState<string>("All")

  const visibleStacks = selected === "All" ? techStacks : techStacks.filter((s) => s.category === selected)

  return (
    <section id="stack" className="relative w-full py-14 sm:py-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        {/* Compact editorial header + inline category switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary/85 mb-1.5">
              01 / Stack &amp; Tooling
            </p>
            <h2 className="heading-gradient-hover inline-block text-3xl sm:text-4xl font-bold tracking-[-0.025em]">
              Tech Stack
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 snap-x">
            {categories.map((cat) => {
              const active = selected === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelected(cat)}
                  className={`snap-start shrink-0 min-h-10 px-3.5 py-1.5 rounded-full text-xs font-mono border transition-colors active:scale-95 cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card/50 text-muted-foreground border-border/70 hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>

        {/* Single sleek dark-glass index panel (concentric radius + 1px top rim highlight + blurred tab switch) */}
        <div
          key={selected}
          className="blur-slide-in dark-card-rim rounded-2xl border border-border/80 bg-card/65 backdrop-blur-xl backdrop-saturate-180 divide-y divide-border/50 overflow-hidden"
        >
          {visibleStacks.map((stack) => (
            <div
              key={stack.category}
              className="px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-6"
            >
              <div className="sm:w-40 shrink-0 flex items-baseline gap-2">
                <span className="text-[11px] font-mono text-primary/70">{stack.code}</span>
                <h3 className="text-xs sm:text-sm font-mono font-semibold text-foreground/90 tracking-tight">
                  {stack.category}
                </h3>
              </div>

              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {stack.technologies.map((tech) => {
                  const Icon = tech.icon
                  return (
                    <span
                      key={tech.name}
                      className="group/chip inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/55 px-2.5 py-1.5 text-xs font-medium text-foreground/85 transition-colors duration-150 hover:border-primary/40 hover:bg-background/90 hover:text-foreground"
                    >
                      <Icon
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors duration-150 ${tech.accent}`}
                      />
                      <span>{tech.name}</span>
                    </span>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
