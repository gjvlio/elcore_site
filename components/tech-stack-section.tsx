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
    category: "AI / ML & Vision",
    technologies: [
      { name: "PyTorch", icon: SiPytorch, color: "text-[#EE4C2C]" },
      { name: "Hugging Face", icon: SiHuggingface, color: "text-[#FFD21E]" },
      { name: "OpenCV", icon: SiOpencv, color: "text-[#5C3EE8]" },
      { name: "Scikit-learn", icon: SiScikitlearn, color: "text-[#F7931E]" },
      { name: "TensorFlow", icon: SiTensorflow, color: "text-[#FF6F00]" },
      { name: "Pandas", icon: SiPandas, color: "text-foreground" },
      { name: "NumPy", icon: SiNumpy, color: "text-[#4DABCF]" },
    ],
  },
  {
    category: "Languages",
    technologies: [
      { name: "Python", icon: SiPython, color: "text-[#3776AB]" },
      { name: "TypeScript", icon: SiTypescript, color: "text-[#3178C6]" },
      { name: "JavaScript", icon: SiJavascript, color: "text-[#F7DF1E]" },
      { name: "Java", icon: SiOpenjdk, color: "text-[#E76F00]" },
      { name: "PHP", icon: SiPhp, color: "text-[#777BB4]" },
      { name: "C", icon: SiC, color: "text-[#A8B9CC]" },
      { name: "C++", icon: SiCplusplus, color: "text-[#00599C]" },
    ],
  },
  {
    category: "Frontend & UI",
    technologies: [
      { name: "React", icon: SiReact, color: "text-[#61DAFB]" },
      { name: "Next.js", icon: SiNextdotjs, color: "text-foreground" },
      { name: "Tailwind CSS", icon: SiTailwindcss, color: "text-[#06B6D4]" },
      { name: "Vite", icon: SiVite, color: "text-[#646CFF]" },
      { name: "Bootstrap", icon: SiBootstrap, color: "text-[#7952B3]" },
      { name: "HTML5", icon: SiHtml5, color: "text-[#E34F26]" },
      { name: "CSS3", icon: SiCss3, color: "text-[#1572B6]" },
      { name: "Figma", icon: SiFigma, color: "text-[#F24E1E]" },
    ],
  },
  {
    category: "Backend & Data",
    technologies: [
      { name: "Laravel", icon: SiLaravel, color: "text-[#FF2D20]" },
      { name: "FastAPI", icon: SiFastapi, color: "text-[#009688]" },
      { name: "Node.js", icon: SiNodedotjs, color: "text-[#339933]" },
      { name: "Flask", icon: SiFlask, color: "text-foreground" },
      { name: "PostgreSQL", icon: SiPostgresql, color: "text-[#4169E1]" },
      { name: "MySQL", icon: SiMysql, color: "text-[#4479A1]" },
      { name: "Supabase", icon: SiSupabase, color: "text-[#3ECF8E]" },
      { name: "Redis", icon: SiRedis, color: "text-[#DC382D]" },
      { name: "SQLite", icon: SiSqlite, color: "text-[#0F80CC]" },
    ],
  },
  {
    category: "Tools & Cloud",
    technologies: [
      { name: "Docker", icon: SiDocker, color: "text-[#2496ED]" },
      { name: "Git", icon: SiGit, color: "text-[#F05032]" },
      { name: "GitHub", icon: SiGithub, color: "text-foreground" },
      { name: "GH Actions", icon: SiGithubactions, color: "text-[#2088FF]" },
      { name: "Linux", icon: SiLinux, color: "text-foreground" },
      { name: "Vercel", icon: SiVercel, color: "text-foreground" },
      { name: "Render", icon: SiRender, color: "text-foreground" },
      { name: "Streamlit", icon: SiStreamlit, color: "text-[#FF4B4B]" },
      { name: "Firebase", icon: SiFirebase, color: "text-[#FFCA28]" },
      { name: "Postman", icon: SiPostman, color: "text-[#FF6C37]" },
    ],
  },
]

const categories = ["All", ...techStacks.map((s) => s.category)]

export function TechStackSection() {
  const [selected, setSelected] = useState<string>("All")

  const visibleStacks = selected === "All" ? techStacks : techStacks.filter((s) => s.category === selected)

  return (
    <section id="stack" className="relative w-full py-20 sm:py-24 px-4 sm:px-6 bg-background">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-3 sm:mb-4 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            Tech Stack
          </h2>
          <p className="text-base sm:text-xl text-muted-foreground">
            Technologies and frameworks I ship with across AI, web, and systems
          </p>
        </div>

        {/* Mobile-friendly horizontal filter strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-8 sm:mb-10 sm:justify-center snap-x">
          {categories.map((cat) => {
            const active = selected === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelected(cat)}
                className={`snap-start shrink-0 min-h-10 px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all active:scale-95 ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25"
                    : "bg-card/60 text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>

        <div
          className={`grid gap-6 ${
            visibleStacks.length === 1 ? "grid-cols-1 max-w-3xl mx-auto" : "grid-cols-1 md:grid-cols-2"
          }`}
        >
          {visibleStacks.map((stack, idx) => {
            // Make the 5th card span both columns on desktop when showing "All" so there's no awkward orphan gap
            const spanFull = selected === "All" && visibleStacks.length % 2 === 1 && idx === visibleStacks.length - 1
            return (
              <div
                key={stack.category}
                className={`group relative p-5 sm:p-7 rounded-2xl border border-border bg-card/50 backdrop-blur-sm hover:border-primary/50 transition-all duration-300 ${
                  spanFull ? "md:col-span-2" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xl sm:text-2xl font-semibold text-primary">{stack.category}</h3>
                  <span className="text-xs font-mono text-muted-foreground">{stack.technologies.length} tools</span>
                </div>
                <div
                  className={`grid gap-2.5 sm:gap-3 ${
                    spanFull
                      ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-5"
                      : visibleStacks.length === 1
                        ? "grid-cols-2 sm:grid-cols-3"
                        : "grid-cols-2"
                  }`}
                >
                  {stack.technologies.map((tech) => {
                    const Icon = tech.icon
                    return (
                      <div
                        key={tech.name}
                        className="flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-background/60 border border-transparent hover:border-primary/25 hover:bg-background transition-all duration-200"
                      >
                        <Icon className={`text-2xl sm:text-3xl shrink-0 ${tech.color}`} />
                        <span className="text-xs sm:text-sm font-medium truncate">{tech.name}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
