"use client"

import Link from "next/link"
import { FileText } from "lucide-react"
import { ThemeToggle } from "./theme-toggle"

interface NavigationProps {
  scrolled: boolean
}

export function Navigation({ scrolled }: NavigationProps) {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
        scrolled ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      <div className="backdrop-blur-lg backdrop-saturate-180 bg-background/85 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Logo */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="text-xl sm:text-2xl font-bold font-mono shrink-0 min-h-10 flex items-center"
          >
            <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              elcore.
            </span>
          </button>

          {/* Nav Links — comfortable touch targets on mobile */}
          <div className="flex items-center gap-1 sm:gap-5">
            <button
              type="button"
              onClick={() => scrollToSection("projects")}
              className="text-sm sm:text-base text-foreground hover:text-primary transition-colors font-medium px-2.5 py-2 rounded-lg active:bg-primary/10"
            >
              Projects
            </button>
            <Link
              href="/about"
              className="text-sm sm:text-base text-foreground hover:text-primary transition-colors font-medium px-2.5 py-2 rounded-lg active:bg-primary/10"
            >
              About
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection("contact")}
              className="text-sm sm:text-base text-foreground hover:text-primary transition-colors font-medium px-2.5 py-2 rounded-lg active:bg-primary/10"
            >
              Contact
            </button>
            <a
              href="/RIVERA_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-primary border border-primary/30 bg-primary/10 hover:bg-primary/20 transition-colors px-3 py-1.5 rounded-full"
            >
              <FileText className="h-3.5 w-3.5" />
              Resume
            </a>
            <div className="ml-1">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
