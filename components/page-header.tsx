import Link from "next/link"
import { ArrowLeft, FileText } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

interface PageHeaderProps {
  backHref: string
  backLabel: string
  current?: "projects" | "about"
}

export function PageHeader({ backHref, backLabel, current }: PageHeaderProps) {
  const showNestedBack = backHref !== "/"

  return (
    <header className="sticky top-0 z-40 backdrop-blur-lg backdrop-saturate-180 bg-background/85 border-b border-border">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Identical elcore. brand anchor + optional nested back breadcrumb on detail pages */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="text-lg sm:text-2xl font-bold font-mono shrink-0 min-h-11 flex items-center"
          >
            <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              elcore.
            </span>
          </Link>

          {showNestedBack && (
            <>
              <span aria-hidden="true" className="hidden sm:inline text-border/80 font-mono text-sm select-none">
                /
              </span>
              <Link
                href={backHref}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs sm:text-sm font-mono text-muted-foreground hover:text-primary transition-colors min-h-11 truncate"
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{backLabel}</span>
              </Link>
            </>
          )}
        </div>

        {/* Identical nav items, sizing, spacing & 44px touch targets as homepage Navigation */}
        <div className="flex items-center gap-0.5 sm:gap-4 shrink-0">
          <Link
            href="/projects"
            aria-current={current === "projects" ? "page" : undefined}
            className={`inline-flex items-center text-xs sm:text-base font-medium min-h-11 px-2 sm:px-3 rounded-lg transition-colors active:bg-primary/10 ${
              current === "projects" ? "text-primary bg-primary/10" : "text-foreground hover:text-primary"
            }`}
          >
            Projects
          </Link>
          <Link
            href="/about"
            aria-current={current === "about" ? "page" : undefined}
            className={`inline-flex items-center text-xs sm:text-base font-medium min-h-11 px-2 sm:px-3 rounded-lg transition-colors active:bg-primary/10 ${
              current === "about" ? "text-primary bg-primary/10" : "text-foreground hover:text-primary"
            }`}
          >
            About
          </Link>
          <Link
            href="/#contact"
            className="inline-flex items-center text-xs sm:text-base text-foreground hover:text-primary transition-colors font-medium min-h-11 px-2 sm:px-3 rounded-lg active:bg-primary/10"
          >
            Contact
          </Link>
          <a
            href="/RIVERA_Resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-primary border border-primary/30 bg-primary/10 hover:bg-primary/20 transition-colors min-h-10 px-3.5 rounded-full"
          >
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
            Resume
          </a>
          <div className="ml-1">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  )
}
