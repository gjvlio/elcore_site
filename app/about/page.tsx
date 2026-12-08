import type { Metadata } from "next"
import Link from "next/link"
import { FileText, Github, Linkedin, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PageHeader } from "@/components/page-header"

export const metadata: Metadata = {
  title: "About - elcore.",
  description:
    "About Geuel John Rivera (elcore) — BSCS student at PUP, DOST scholar, AI/ML researcher, and full-stack developer.",
}

const focusTimeline = [
  {
    label: "2023–2027",
    text: "BS Computer Science at Polytechnic University of the Philippines (PUP). DOST Undergraduate Scholar.",
  },
  {
    label: "AI & Vision",
    text: "Co-authored DeepSentinel, a tri-modal deepfake forensics thesis (0.8749 ROC-AUC on FakeAVCeleb, 97.10% on compound attacks), and trained a PyTorch PPO agent (61.5% win rate vs. Expectimax).",
  },
  {
    label: "Full-Stack",
    text: "Led a 4-person team to ship E-Tala (live Laravel enrollment platform on Render), built ChainGate (passwordless OAuth 2.0 + SIWE middleware), and delivered LexWeb/LexMeet React apps on Vercel.",
  },
  {
    label: "Systems",
    text: "Designed Setra, a statically typed domain-specific language for discrete mathematics (sets, relations, BFS/DFS graphs), alongside custom hashing and relational data layers.",
  },
  {
    label: "Seeking",
    text: "Software engineering, full-stack, or AI/ML internship opportunities.",
  },
]

const experience = [
  {
    role: "Data Encoder / File Assistant",
    org: "Jobcrest Incorporated",
    period: "Sept 2022 – Nov 2023",
    bullets: [
      "Verified and corrected employee records across departments to keep payroll data accurate.",
      "Tracked attendance and tallied activity data feeding the company's payroll cycle.",
      "Partnered with supervisors to streamline data and file-approval workflows.",
    ],
  },
  {
    role: "Junior Encoder",
    org: "PCNHS School Library",
    period: "Aug 2020 – Mar 2021",
    bullets: [
      "Catalogued and registered materials into the library database while maintaining record accuracy.",
      "Troubleshot library-system errors, audited records, and resolved discrepancies.",
    ],
  },
]

const certsAndAffiliations = [
  "DOST Undergraduate Scholar Awardee (2023–Present)",
  "DataCamp Donates Scholar (Dec 2024–Present)",
  "AWS Cloud Club PUP — Security & Networking",
  "Google Developer Groups PUP — Data Science",
  "Intermediate Python (Associate), DataCamp (2025)",
  "Intermediate SQL (Associate), DataCamp (2025)",
]

export default function AboutPage() {
  return (
    <div className="min-h-[100dvh]">
      <PageHeader backHref="/" backLabel="Home" current="about" />

      <main className="py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto w-full">
          <h1 className="reveal reveal-1 text-4xl sm:text-5xl font-bold mb-5 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            About Me
          </h1>

          <p className="reveal reveal-2 text-base sm:text-lg text-muted-foreground leading-relaxed mb-8">
            I&apos;m <span className="text-foreground font-medium">Geuel John Rivera</span> (
            <span className="font-mono text-primary">elcore</span>), a BS Computer Science student at PUP building
            AI/ML &amp; computer vision systems, custom programming languages, and production full-stack web apps. Based
            in Valenzuela City, Metro Manila.
          </p>

          <div className="reveal reveal-2 flex flex-wrap gap-3 mb-12">
            <Button asChild className="min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground">
              <a href="/RIVERA_Resume.pdf" target="_blank" rel="noopener noreferrer">
                <FileText className="mr-2 h-4 w-4" />
                View Resume (PDF)
              </a>
            </Button>
            <Button asChild variant="outline" className="min-h-11 border-primary/30 hover:bg-primary/10 bg-transparent">
              <Link href="/projects">Browse Projects</Link>
            </Button>
            <Button asChild variant="outline" size="icon" className="min-h-11 min-w-11 border-primary/30 bg-transparent">
              <a href="https://github.com/gjvlio" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <Github className="h-4 w-4" />
              </a>
            </Button>
            <Button asChild variant="outline" size="icon" className="min-h-11 min-w-11 border-primary/30 bg-transparent">
              <a
                href="https://linkedin.com/in/geuelrivera"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-4 w-4" />
              </a>
            </Button>
            <Button asChild variant="outline" size="icon" className="min-h-11 min-w-11 border-primary/30 bg-transparent">
              <a href="mailto:gjrvlio.dev@gmail.com" aria-label="Email">
                <Mail className="h-4 w-4" />
              </a>
            </Button>
          </div>

          {/* Focus & Highlights — stacks vertically on mobile so text never gets squeezed */}
          <h2 className="reveal reveal-2 text-2xl font-semibold mb-4 text-primary">Overview</h2>
          <div className="space-y-3.5">
            {focusTimeline.map((item, i) => (
              <Card
                key={item.label}
                className={`reveal reveal-${Math.min(i + 2, 6)} bg-card/50 backdrop-blur-sm border-primary/20`}
              >
                <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row gap-2 sm:gap-6">
                  <span className="text-primary font-mono text-sm sm:text-base font-semibold sm:w-28 shrink-0">
                    {item.label}
                  </span>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{item.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Experience */}
          <h2 className="reveal reveal-4 text-2xl font-semibold mt-14 mb-4 text-primary">Experience</h2>
          <div className="space-y-4">
            {experience.map((exp) => (
              <Card key={exp.org} className="bg-card/50 backdrop-blur-sm border-border">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3">
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-foreground">{exp.role}</h3>
                      <p className="text-sm font-mono text-primary/90">{exp.org}</p>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">{exp.period}</span>
                  </div>
                  <ul className="space-y-1.5">
                    {exp.bullets.map((b) => (
                      <li key={b} className="text-sm text-muted-foreground flex gap-2.5 leading-relaxed">
                        <span className="text-primary shrink-0">▹</span>
                        {b}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Certifications, Awards & Affiliations */}
          <h2 className="reveal reveal-5 text-2xl font-semibold mt-14 mb-4 text-primary">
            Certifications, Awards &amp; Affiliations
          </h2>
          <ul className="reveal reveal-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {certsAndAffiliations.map((c) => (
              <li
                key={c}
                className="text-sm sm:text-base text-muted-foreground flex gap-2.5 p-3.5 rounded-xl border border-border bg-card/40"
              >
                <span className="text-primary shrink-0">▹</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  )
}
