"use client"

import { useState, useEffect } from "react"
import { ArrowDown, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"

interface TypingTextProps {
  onEasterEgg?: (x: number, y: number) => void
  onExploreProjects?: () => void
}

const BIO_TOKENS: Array<{ text: string; accent?: boolean }> = [
  { text: "BS" },
  { text: "Computer" },
  { text: "Science" },
  { text: "@" },
  { text: "PUP" },
  { text: "—" },
  { text: "building" },
  { text: "AI/ML", accent: true },
  { text: "&", accent: true },
  { text: "Computer", accent: true },
  { text: "Vision", accent: true },
  { text: "systems," },
  { text: "full-stack", accent: true },
  { text: "web", accent: true },
  { text: "apps,", accent: true },
  { text: "and" },
  { text: "custom" },
  { text: "languages" },
  { text: "shipped" },
  { text: "to" },
  { text: "production." },
]

export function TypingText({ onEasterEgg, onExploreProjects }: TypingTextProps) {
  const [text, setText] = useState("")
  const [isTypingComplete, setIsTypingComplete] = useState(false)
  const fullText = "elcore."

  useEffect(() => {
    let currentIndex = 0
    const typingInterval = setInterval(() => {
      if (currentIndex <= fullText.length) {
        setText(fullText.slice(0, currentIndex))
        currentIndex++
      } else {
        setIsTypingComplete(true)
        clearInterval(typingInterval)
      }
    }, 125)

    return () => clearInterval(typingInterval)
  }, [])

  const renderText = () => {
    return text.split("").map((char, index) => {
      if (char === "e" && isTypingComplete) {
        return (
          <span
            key={index}
            role="button"
            tabIndex={0}
            aria-label="e"
            onClick={(e) => {
              e.stopPropagation()
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
              const centerX = rect.left + rect.width / 2
              const centerY = rect.top + rect.height / 2
              const x = (centerX / window.innerWidth) * 2 - 1
              const y = -(centerY / window.innerHeight) * 2 + 1
              onEasterEgg?.(x, y)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                const x = ((rect.left + rect.width / 2) / window.innerWidth) * 2 - 1
                const y = -((rect.top + rect.height / 2) / window.innerHeight) * 2 + 1
                onEasterEgg?.(x, y)
              }
            }}
            className="cursor-pointer pointer-events-auto focus-visible:outline-none"
          >
            {char}
          </span>
        )
      }
      return <span key={index}>{char}</span>
    })
  }

  return (
    <div className="text-center z-10 relative w-full max-w-3xl mx-auto px-4 sm:px-6">
      <p className="mb-3 sm:mb-4 font-light tracking-[0.28em] uppercase text-xs sm:text-sm md:text-base bg-gradient-to-r from-primary/90 via-secondary/90 to-accent/90 bg-clip-text text-transparent">
        Geuel John Rivera · This is
      </p>
      <h1 className="inline-flex items-center justify-center text-5xl sm:text-7xl md:text-9xl font-bold font-mono tracking-[-0.03em] drop-shadow-[0_0_40px_rgba(225,120,40,0.35)] dark:drop-shadow-[0_0_40px_rgba(68,255,136,0.5)]">
        <span className="heading-gradient-hover pointer-events-auto cursor-default">
          {renderText()}
        </span>
        <span
          className={`inline-block w-1 sm:w-1.5 h-12 sm:h-20 md:h-32 bg-primary ml-1.5 sm:ml-2 ${
            isTypingComplete ? "cursor-blink" : ""
          }`}
        />
      </h1>

      <div className="mt-6 sm:mt-8 max-w-2xl mx-auto">
        <div className="dark-card-rim backdrop-blur-xl backdrop-saturate-180 bg-background/55 dark:bg-background/70 rounded-2xl px-4 py-3.5 sm:px-6 sm:py-4 border border-primary/25 shadow-[0_0_30px_rgba(225,120,40,0.1)] dark:shadow-[0_0_30px_rgba(68,255,136,0.12)]">
          <p className="text-sm sm:text-base md:text-lg font-light leading-relaxed text-foreground/90">
            {BIO_TOKENS.map((tok, i) => (
              <span
                key={i}
                style={{ animationDelay: `${0.18 + i * 0.028}s` }}
                className={`word-reveal mr-1.5 ${tok.accent ? "font-medium text-primary" : ""}`}
              >
                {tok.text}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* Quick touch-friendly actions with Starter-Brain Rim Glow primary CTA */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 pointer-events-auto">
        <button type="button" onClick={onExploreProjects} className="rim-glow-btn cursor-pointer">
          <span className="rim-glow-inner">
            Explore Projects
            <ArrowDown className="ml-2 h-4 w-4" />
          </span>
        </button>
        <Button
          size="lg"
          variant="outline"
          asChild
          className="min-h-11 rounded-full px-5 bg-background/60 backdrop-blur-md backdrop-saturate-180 border-primary/35 hover:bg-primary/10 hover:border-primary active:scale-[0.98] transition-transform"
        >
          <a href="/RIVERA_Resume.pdf" target="_blank" rel="noopener noreferrer">
            <FileText className="mr-2 h-4 w-4 text-primary" />
            Resume
          </a>
        </Button>
      </div>
    </div>
  )
}
