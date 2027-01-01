"use client"

import { useState } from "react"
import Link from "next/link"
import { Mail, Github, Linkedin, Phone, ArrowRight, ArrowUpRight, Check, Copy, FileText, FolderKanban } from "lucide-react"

const EMAIL = "gjrvlio.dev@gmail.com"
const PHONE = "+63 994 715 5779"

const quickLinks = [
  {
    icon: Github,
    label: "GitHub",
    handle: "@gjvlio",
    href: "https://github.com/gjvlio",
    external: true,
  },
  {
    icon: Linkedin,
    label: "LinkedIn",
    handle: "/in/geuelrivera",
    href: "https://linkedin.com/in/geuelrivera",
    external: true,
  },
  {
    icon: FolderKanban,
    label: "All Projects",
    handle: "11 builds & demos",
    href: "/projects",
    external: false,
  },
]

export function ContactSection() {
  const [copied, setCopied] = useState(false)

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(12)
      }
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // Fallback if clipboard API is unavailable
    }
  }

  return (
    <section id="contact" className="py-16 sm:py-22 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto w-full">
        {/* Left-aligned editorial header matching 01 / 02 / 03 rhythm */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-8 border-b border-border/60">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary/85 mb-1.5">
              03 / Connect
            </p>
            <h2 className="heading-gradient-hover inline-block text-3xl sm:text-5xl font-bold tracking-[-0.025em]">
              Get In Touch
            </h2>
          </div>
          <p className="text-muted-foreground text-sm sm:text-base max-w-md md:text-right leading-relaxed">
            Graduating BSCS student at PUP, former LexMeet SWE Intern &amp; DOST scholar open to software engineering,
            full-stack, and AI/ML opportunities.
          </p>
        </div>

        {/* Single Compact Asymmetric Contact Bento */}
        <div className="dark-card-rim rounded-2xl border border-border/80 bg-card/65 backdrop-blur-xl backdrop-saturate-180 overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-border/50">
          {/* Left: Direct Contact & Primary Actions */}
          <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-mono text-primary mb-5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                San Pedro City, Laguna · Available for roles
              </div>

              {/* Direct Email Row */}
              <div className="rounded-xl border border-border/70 bg-background/55 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-0.5">
                    Direct Email
                  </p>
                  <a
                    href={`mailto:${EMAIL}`}
                    className="inline-flex items-center gap-2 text-sm sm:text-base font-mono text-primary hover:underline break-all"
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    {EMAIL}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center justify-center gap-1.5 min-h-9 shrink-0 rounded-lg border border-primary/30 bg-card/70 px-3 text-xs font-mono text-foreground hover:border-primary hover:bg-primary/10 active:scale-95 transition-all cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-primary" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-primary" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              {/* Direct Phone Row */}
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-border/50 bg-background/35 px-3.5 py-2.5 text-xs sm:text-sm">
                <span className="font-mono text-muted-foreground">Phone</span>
                <a
                  href="tel:+639947155779"
                  className="inline-flex items-center gap-1.5 font-mono text-foreground/90 hover:text-primary transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  {PHONE}
                </a>
              </div>
            </div>

            {/* Integrated Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="/RIVERA_Resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="rim-glow-btn"
              >
                <span className="rim-glow-inner min-h-10 px-4 text-xs sm:text-sm">
                  <FileText className="mr-2 h-4 w-4" />
                  View Resume (PDF)
                </span>
              </a>
              <Link
                href="/about"
                className="group inline-flex items-center gap-1.5 min-h-10 rounded-full border border-border/80 bg-background/50 px-4 text-xs sm:text-sm font-medium text-foreground hover:border-primary/40 hover:bg-primary/10 transition-colors"
              >
                More About Me
                <ArrowRight className="h-3.5 w-3.5 text-primary group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          </div>

          {/* Right: Compact Quick Links Rail */}
          <div className="md:col-span-5 p-4 sm:p-5 flex flex-col justify-center gap-2">
            <p className="px-2 pb-1 text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
              Elsewhere
            </p>
            {quickLinks.map((item) => {
              const Icon = item.icon
              const content = (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground group-hover:border-primary/40 group-hover:text-primary transition-colors">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground leading-tight">{item.label}</p>
                      <p className="text-xs font-mono text-muted-foreground truncate mt-0.5">{item.handle}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </>
              )
              const cls =
                "group flex items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2.5 hover:border-border/70 hover:bg-background/60 transition-all active:scale-[0.99]"
              return item.external ? (
                <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {content}
                </a>
              ) : (
                <Link key={item.label} href={item.href} className={cls}>
                  {content}
                </Link>
              )
            })}
          </div>
        </div>

        <footer className="mt-10 sm:mt-12 text-center text-xs text-muted-foreground font-mono">
          <p>© 2027 Geuel John Rivera (elcore). Built with Next.js &amp; Tailwind CSS.</p>
        </footer>
      </div>
    </section>
  )
}
