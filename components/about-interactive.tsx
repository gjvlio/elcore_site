"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  Github,
  GraduationCap,
  Layers,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
  Volume2,
} from "lucide-react"
import { Button } from "@/components/ui/button"

type AboutTab = "experience" | "focus" | "education"

const STATS = [
  { value: "300+", label: "Internship Hours", sub: "LexMeet Inc. (SWE)", tab: "experience" as AboutTab },
  { value: "0.8749", label: "Thesis ROC-AUC", sub: "DeepSentinel CV/AI", tab: "focus" as AboutTab },
  { value: "11", label: "Shipped Projects", sub: "AI, Web & Systems", href: "/projects" },
  { value: "DOST", label: "Merit Scholar", sub: "PUP BSCS '27", tab: "education" as AboutTab },
]

const EXPERIENCES = [
  {
    id: "lexmeet",
    role: "Full Stack Software Developer Intern",
    org: "LexMeet Inc.",
    location: "Pasig City, Philippines",
    period: "July 2026 – September 2026",
    badge: "300 hrs · SWE Internship",
    tags: ["React 18", "Vite", "Tailwind CSS", "CMS Integration", "QA & PR Reviews"],
    bullets: [
      "Developed and deployed 7+ dynamic web pages integrated with backend CMS data.",
      "Built the LexWeb Admin dashboard with modular routing across 6 main operational modules.",
      "Created a QA tracking system across 4 engineering teams, resolving 18+ functional and UI bugs.",
      "Reviewed cross-group pull requests and aligned deliverables across 300 internship hours.",
    ],
  },
  {
    id: "jobcrest",
    role: "Data Encoder / File Assistant",
    org: "Jobcrest Incorporated",
    location: "Philippines",
    period: "September 2022 – November 2023",
    badge: "Operations & Data",
    tags: ["Data Integrity", "Payroll Workflows", "Process Optimization"],
    bullets: [
      "Verified and corrected employee records across departments to keep payroll data accurate.",
      "Tracked attendance and tallied activity logs feeding the company's payroll cycle.",
      "Partnered with supervisors to streamline data validation and file-approval workflows.",
    ],
  },
  {
    id: "pcnhs",
    role: "Junior Encoder",
    org: "PCNHS School Library",
    location: "San Pedro, Laguna",
    period: "August 2020 – March 2021",
    badge: "Database Systems",
    tags: ["Cataloging", "Record Auditing", "Troubleshooting"],
    bullets: [
      "Catalogued and registered new materials into the library database while maintaining record accuracy.",
      "Troubleshot library-system errors, audited records, and resolved discrepancies.",
    ],
  },
]

const FOCUS_AREAS = [
  {
    code: "01",
    title: "AI, ML & Computer Vision",
    desc: "Co-authored DeepSentinel (tri-modal deepfake forensics thesis, 0.8749 ROC-AUC & 97.10% compound attack accuracy), trained a PyTorch PPO agent (61.5% win rate vs. Expectimax), and built MediaPipe hand-tracked audio tools.",
    links: [
      { label: "DeepSentinel", href: "/projects/deepsentinel" },
      { label: "Snake & Lenders", href: "/projects/snake-and-lenders" },
      { label: "Vocabella", href: "/projects/vocabella" },
    ],
  },
  {
    code: "02",
    title: "Full-Stack Web Engineering",
    desc: "Shipped production web platforms end-to-end — from leading a 4-person Laravel enrollment system on Render to building modular React/Vite admin dashboards during my LexMeet SWE internship.",
    links: [
      { label: "E-Tala", href: "/projects/e-tala" },
      { label: "LexWeb Admin", href: "/projects/lexweb-admin" },
      { label: "LexMeet G5", href: "/projects/lexmeet-g5" },
    ],
  },
  {
    code: "03",
    title: "Systems, Security & Languages",
    desc: "Built ChainGate (passwordless OAuth 2.0 + Sign-In with Ethereum + AI bot defense), designed Setra (C11 NFA→DFA lexer & DSL for discrete math), and wrote custom hashing & normalized SQL data layers.",
    links: [
      { label: "ChainGate", href: "/projects/chaingate" },
      { label: "Setra DSL", href: "/projects/setra" },
      { label: "Tugma", href: "/projects/tugma" },
    ],
  },
  {
    code: "04",
    title: "Community & Tech Orgs",
    desc: "Active contributor across PUP engineering communities — exploring cloud networking & security with AWS Cloud Club PUP and applied data science with Google Developer Groups PUP.",
    links: [{ label: "Browse All 11 Projects", href: "/projects" }],
  },
]

const COURSEWORK = [
  "Machine Learning & AI",
  "Computer Vision",
  "Automata Theory",
  "Data Structures & Algorithms",
  "Operating Systems",
  "Data Comms & Networking",
  "Cybersecurity",
  "Cloud Computing",
  "Object-Oriented Programming",
  "Web Development",
]

const CERTS_AND_AWARDS = [
  { title: "DOST Undergraduate Scholar Awardee", meta: "2023 – Present", kind: "Scholarship" },
  { title: "DataCamp Donates Scholar", meta: "Dec 2024 – Present", kind: "Scholarship" },
  { title: "AWS Cloud Club PUP — Security & Networking", meta: "Affiliation", kind: "Community" },
  { title: "Google Developer Groups PUP — Data Science", meta: "Affiliation", kind: "Community" },
  { title: "Intermediate Python (Associate)", meta: "DataCamp · 2025", kind: "Certification" },
  { title: "Intermediate SQL (Associate)", meta: "DataCamp · 2025", kind: "Certification" },
]

export function AboutInteractive() {
  const [activeTab, setActiveTab] = useState<AboutTab>("experience")
  const [selectedExpId, setSelectedExpId] = useState<string>("lexmeet")
  const [speaking, setSpeaking] = useState(false)

  const handlePronounce = () => {
    if (typeof window === "undefined") return
    try {
      const audio = new Audio("/geuel.mp3")
      setSpeaking(true)
      audio.onended = () => setSpeaking(false)
      audio.onerror = () => setSpeaking(false)
      void audio.play().catch(() => setSpeaking(false))
    } catch {
      setSpeaking(false)
    }
  }

  const selectedExp = EXPERIENCES.find((e) => e.id === selectedExpId) ?? EXPERIENCES[0]

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Top Bento Grid: Intro Card + Interactive Quick-Stat Tiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="reveal reveal-1 lg:col-span-7 dark-card-rim rounded-2xl border border-primary/25 bg-card/60 backdrop-blur-xl backdrop-saturate-180 p-5 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-mono text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Graduating BSCS &apos;27 · Open to SWE &amp; AI/ML Roles
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary/80" />
                San Pedro City, Laguna
              </span>
            </div>

            <h1 className="heading-gradient-hover inline-block text-3xl sm:text-5xl font-bold tracking-[-0.03em] mb-2">
              Geuel John Rivera
            </h1>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePronounce}
                aria-label="Hear how to pronounce Geuel (Gewel)"
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 hover:bg-primary/20 px-2.5 py-0.5 text-xs font-mono text-primary transition-colors cursor-pointer"
              >
                <Volume2 className={`h-3.5 w-3.5 ${speaking ? "animate-pulse" : ""}`} />
                <span>/ˈɡɛ.wɛl/</span>
                <span className="text-muted-foreground">· &ldquo;el&rdquo;</span>
              </button>
              <span className="text-[11px] font-mono text-muted-foreground">
                like &ldquo;get well soon&rdquo;, without the t
              </span>
            </div>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
              Known online as <span className="font-mono text-primary">elcore</span> — a Computer Science student at
              Polytechnic University of the Philippines and former Full-Stack SWE Intern at{" "}
              <span className="text-foreground font-medium">LexMeet Inc.</span> I build multimodal AI/CV systems,
              custom languages, and production full-stack web applications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <a
              href="/RIVERA_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="rim-glow-btn"
            >
              <span className="rim-glow-inner min-h-10 px-4 text-sm">
                <FileText className="mr-2 h-4 w-4" />
                Resume (PDF)
              </span>
            </a>
            <Button
              asChild
              variant="outline"
              className="min-h-10 rounded-full border-primary/30 hover:bg-primary/10 bg-transparent"
            >
              <Link href="/projects">
                Projects
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="icon"
              className="min-h-10 min-w-10 rounded-full border-primary/30 hover:bg-primary/10 bg-transparent"
            >
              <a href="https://github.com/gjvlio" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <Github className="h-4 w-4" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="icon"
              className="min-h-10 min-w-10 rounded-full border-primary/30 hover:bg-primary/10 bg-transparent"
            >
              <a
                href="https://linkedin.com/in/geuelrivera"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-4 w-4" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="icon"
              className="min-h-10 min-w-10 rounded-full border-primary/30 hover:bg-primary/10 bg-transparent"
            >
              <a href="mailto:gjrvlio.dev@gmail.com" aria-label="Email">
                <Mail className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>

        {/* Right 2x2 Interactive Stat Bento */}
        <div className="reveal reveal-2 lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4">
          {STATS.map((stat) =>
            stat.href ? (
              <Link
                key={stat.label}
                href={stat.href}
                className="group dark-card-rim rounded-2xl border border-border/80 bg-card/55 backdrop-blur-xl backdrop-saturate-180 p-4 sm:p-5 flex flex-col justify-between transition-all hover:border-primary/50 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <div className="flex items-start justify-between">
                  <span className="text-2xl sm:text-3xl font-bold font-mono text-primary tracking-tight">
                    {stat.value}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <div className="mt-4">
                  <p className="text-xs sm:text-sm font-semibold text-foreground">{stat.label}</p>
                  <p className="text-[11px] font-mono text-muted-foreground mt-0.5">{stat.sub}</p>
                </div>
              </Link>
            ) : (
              <button
                key={stat.label}
                type="button"
                onClick={() => stat.tab && setActiveTab(stat.tab)}
                className={`group text-left dark-card-rim rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition-all hover:-translate-y-0.5 active:scale-[0.98] ${
                  activeTab === stat.tab
                    ? "border-primary/60 bg-primary/10"
                    : "border-border/80 bg-card/55 backdrop-blur-xl backdrop-saturate-180 hover:border-primary/40"
                }`}
              >
                <span className="text-2xl sm:text-3xl font-bold font-mono text-primary tracking-tight">
                  {stat.value}
                </span>
                <div className="mt-4">
                  <p className="text-xs sm:text-sm font-semibold text-foreground">{stat.label}</p>
                  <p className="text-[11px] font-mono text-muted-foreground mt-0.5">{stat.sub}</p>
                </div>
              </button>
            ),
          )}
        </div>
      </div>

      {/* Interactive Section Switcher — single-line whitespace-nowrap on every viewport */}
      <div className="reveal reveal-3">
        <div
          role="tablist"
          aria-label="About sections"
          className="inline-flex w-full sm:w-auto items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-border/80 bg-card/60 p-1.5 backdrop-blur-md"
        >
          {[
            { id: "experience" as AboutTab, label: "Experience", shortLabel: "Experience", icon: Briefcase },
            { id: "focus" as AboutTab, label: "Focus & Builds", shortLabel: "Focus", icon: Cpu },
            { id: "education" as AboutTab, label: "Education & Awards", shortLabel: "Education", icon: GraduationCap },
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 sm:flex-initial shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-11 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-all active:scale-95 cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                }`}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab Content Area (Blurred Slide Transition) */}
      <div key={activeTab} className="blur-slide-in">
        {activeTab === "experience" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
            {/* Left Role Selector + Mobile Scroll Affordance */}
            <div className="md:col-span-4 space-y-2.5">
              {/* Mobile-only scroll affordance bar (clear 1/3 indicator + Prev/Next arrows) */}
              <div className="flex md:hidden items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-mono text-muted-foreground">
                  <span className="text-primary font-semibold">
                    0{EXPERIENCES.findIndex((e) => e.id === selectedExp.id) + 1}
                  </span>{" "}
                  / 0{EXPERIENCES.length} · swipe or tap roles
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous role"
                    onClick={() => {
                      const idx = EXPERIENCES.findIndex((e) => e.id === selectedExp.id)
                      setSelectedExpId(EXPERIENCES[(idx - 1 + EXPERIENCES.length) % EXPERIENCES.length].id)
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border/80 bg-card/70 text-foreground hover:border-primary/50 hover:text-primary active:scale-95 transition-colors cursor-pointer"
                  >
                    <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next role"
                    onClick={() => {
                      const idx = EXPERIENCES.findIndex((e) => e.id === selectedExp.id)
                      setSelectedExpId(EXPERIENCES[(idx + 1) % EXPERIENCES.length].id)
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border/80 bg-card/70 text-foreground hover:border-primary/50 hover:text-primary active:scale-95 transition-colors cursor-pointer"
                  >
                    <ChevronRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex md:flex-col gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0 snap-x">
                {EXPERIENCES.map((exp) => {
                  const isSelected = exp.id === selectedExp.id
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setSelectedExpId(exp.id)}
                      className={`snap-start shrink-0 md:shrink text-left rounded-xl border p-3.5 sm:p-4 transition-all active:scale-[0.99] w-[78vw] max-w-[260px] md:w-auto md:max-w-none cursor-pointer ${
                        isSelected
                          ? "border-primary/60 bg-primary/10 shadow-sm"
                          : "border-border/70 bg-card/50 hover:border-primary/35 hover:bg-card/80"
                      }`}
                    >
                      <p className="text-xs font-mono text-primary/90 mb-0.5">{exp.period}</p>
                      <p className="text-sm font-semibold text-foreground">{exp.org}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{exp.role}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Right Interactive Role Detail Panel */}
            <div
              key={selectedExp.id}
              className="blur-slide-in md:col-span-8 dark-card-rim rounded-2xl border border-border/80 bg-card/60 backdrop-blur-xl backdrop-saturate-180 p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                <div>
                  <span className="inline-block text-[11px] font-mono uppercase tracking-wider text-primary bg-primary/10 border border-primary/25 rounded-full px-2.5 py-0.5 mb-2">
                    {selectedExp.badge}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">{selectedExp.role}</h2>
                  <p className="text-sm font-mono text-primary mt-0.5">
                    {selectedExp.org} · <span className="text-muted-foreground">{selectedExp.location}</span>
                  </p>
                </div>
                <span className="text-xs font-mono text-muted-foreground bg-muted/60 border border-border rounded-lg px-2.5 py-1">
                  {selectedExp.period}
                </span>
              </div>

              <ul className="space-y-2.5 mb-6">
                {selectedExp.bullets.map((b) => (
                  <li key={b} className="flex gap-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                    <span className="text-primary shrink-0 mt-0.5">▹</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-1.5 pt-4 border-t border-border/60">
                {selectedExp.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-mono text-primary/90 bg-primary/10 border border-primary/20 rounded-md px-2.5 py-1"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "focus" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {FOCUS_AREAS.map((area) => (
              <div
                key={area.code}
                className="dark-card-rim rounded-2xl border border-border/80 bg-card/60 backdrop-blur-xl backdrop-saturate-180 p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-mono text-primary/80">{area.code}</span>
                    <Sparkles className="h-3.5 w-3.5 text-primary/70" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">{area.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-5">{area.desc}</p>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-border/50">
                  {area.links.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="inline-flex items-center gap-1 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-mono text-primary hover:bg-primary/20 transition-colors"
                    >
                      {l.label}
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "education" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Education Column */}
            <div className="lg:col-span-7 space-y-4">
              <div className="dark-card-rim rounded-2xl border border-border/80 bg-card/60 backdrop-blur-xl backdrop-saturate-180 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-primary mb-1">University</p>
                    <h2 className="text-lg sm:text-xl font-bold text-foreground">
                      Polytechnic University of the Philippines
                    </h2>
                    <p className="text-sm text-muted-foreground mt-0.5">Bachelor of Science in Computer Science</p>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground shrink-0">2023 – 2027</span>
                </div>
                <div className="pt-3 border-t border-border/50">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2.5 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-primary" />
                    Relevant Coursework
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {COURSEWORK.map((course) => (
                      <span
                        key={course}
                        className="rounded-lg border border-border/70 bg-background/60 px-2.5 py-1 text-xs text-foreground/85"
                      >
                        {course}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="dark-card-rim rounded-2xl border border-border/80 bg-card/50 p-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-foreground">
                    Pacita Complex Senior High School
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    STEM Strand · Consistent With High Honors Achiever
                  </p>
                </div>
                <span className="text-xs font-mono text-muted-foreground shrink-0">2021 – 2023</span>
              </div>
            </div>

            {/* Certifications & Awards Column */}
            <div className="lg:col-span-5 dark-card-rim rounded-2xl border border-border/80 bg-card/60 backdrop-blur-xl backdrop-saturate-180 p-5 sm:p-6">
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Award className="h-4 w-4 text-primary" />
                Certifications, Awards &amp; Orgs
              </h2>
              <ul className="divide-y divide-border/50">
                {CERTS_AND_AWARDS.map((item) => (
                  <li key={item.title} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-foreground/95">{item.title}</p>
                      <p className="text-[11px] font-mono text-muted-foreground mt-0.5">{item.meta}</p>
                    </div>
                    <span className="shrink-0 rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-mono text-primary">
                      {item.kind}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
