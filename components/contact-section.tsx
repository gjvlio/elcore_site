"use client"

import { useState } from "react"
import Link from "next/link"
import { Mail, Github, Linkedin, Phone, ArrowRight, Check, Copy, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const EMAIL = "gjrvlio.dev@gmail.com"

const socialLinks = [
  { icon: Github, label: "GitHub", href: "https://github.com/gjvlio", external: true },
  { icon: Linkedin, label: "LinkedIn", href: "https://linkedin.com/in/geuelrivera", external: true },
  { icon: Mail, label: "Email", href: `mailto:${EMAIL}`, external: false },
  { icon: Phone, label: "Call", href: "tel:+639947155779", external: false },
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
    <section id="contact" className="py-20 sm:py-24 px-4 sm:px-6 flex items-center">
      <div className="max-w-4xl mx-auto w-full">
        <div className="text-center mb-10 sm:mb-14">
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary/85 mb-1.5">
            // Connect
          </p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.025em] mb-3 sm:mb-4 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            Get In Touch
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            BSCS student at PUP &amp; DOST scholar open to software engineering internships, AI/ML research, and
            full-stack builds. Based in Valenzuela City, Metro Manila.
          </p>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
          <CardContent className="p-5 sm:p-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {socialLinks.map((link) => (
                <Button
                  key={link.label}
                  variant="outline"
                  className="h-24 flex-col gap-2.5 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all group bg-transparent active:scale-[0.98]"
                  asChild
                >
                  <a
                    href={link.href}
                    {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    <link.icon className="h-7 w-7 sm:h-8 sm:w-8 text-primary group-hover:text-inherit group-hover:scale-110 transition-all" />
                    <span className="text-sm">{link.label}</span>
                  </a>
                </Button>
              ))}
            </div>

            <div className="mt-6 sm:mt-8 p-5 sm:p-6 rounded-xl bg-muted/50 border border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Direct Email</p>
                <a
                  href={`mailto:${EMAIL}`}
                  className="text-base sm:text-lg font-mono text-primary hover:underline break-all"
                >
                  {EMAIL}
                </a>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyEmail}
                className="min-h-10 shrink-0 border-primary/30 hover:bg-primary/10 hover:border-primary bg-background/60 active:scale-95 transition-all"
              >
                {copied ? (
                  <>
                    <Check className="mr-2 h-4 w-4 text-primary" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4 text-primary" />
                    Copy Email
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          <Button
            size="lg"
            variant="outline"
            className="min-h-11 border-primary/30 hover:bg-primary/10 hover:border-primary group bg-transparent"
            asChild
          >
            <Link href="/about">
              More About Me
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
          <Button
            size="lg"
            className="min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground"
            asChild
          >
            <a href="/RIVERA_Resume.pdf" target="_blank" rel="noopener noreferrer">
              <FileText className="mr-2 h-4 w-4" />
              View Resume (PDF)
            </a>
          </Button>
        </div>

        <footer className="mt-14 sm:mt-16 text-center text-xs sm:text-sm text-muted-foreground">
          <p>© 2026 Geuel John Rivera (elcore). Built with Next.js &amp; Tailwind CSS.</p>
        </footer>
      </div>
    </section>
  )
}
