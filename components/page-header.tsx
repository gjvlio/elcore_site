import Link from "next/link"
import { ArrowLeft, FileText } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

interface PageHeaderProps {
  backHref: string
  backLabel: string
  current?: "projects" | "about"
}

export function PageHeader({ backHref, backLabel, current }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-lg bg-background/85 border-b border-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors min-h-10 py-2 pr-2"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="truncate">{backLabel}</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-4">
          <Link
            href="/projects"
            className={`text-sm font-medium px-2.5 py-2 rounded-lg transition-colors ${
              current === "projects" ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary"
            }`}
          >
            Projects
          </Link>
          <Link
            href="/about"
            className={`text-sm font-medium px-2.5 py-2 rounded-lg transition-colors ${
              current === "about" ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary"
            }`}
          >
            About
          </Link>
          <a
            href="/RIVERA_Resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-primary border border-primary/30 bg-primary/10 hover:bg-primary/20 transition-colors px-3 py-1.5 rounded-full"
          >
            <FileText className="h-3.5 w-3.5" />
            Resume
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
