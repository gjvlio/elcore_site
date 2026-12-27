"use client"

import type React from "react"
import { useEffect, useState, useRef, useCallback } from "react"
import { useTheme } from "next-themes"
import { Compass } from "lucide-react"
import { TypingText } from "@/components/typing-text"
import { AsciiHeroCanvas, type AsciiCapybara, type AsciiRipple } from "@/components/ascii-hero-canvas"
import { Navigation } from "@/components/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { TechStackSection } from "@/components/tech-stack-section"
import { ProjectsSection } from "@/components/projects-section"
import { ContactSection } from "@/components/contact-section"
import { useDeviceTilt } from "@/hooks/use-device-tilt"

const HOLD_DURATION_MS = 500
const MOVE_CANCEL_PX = 14

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern)
    } catch {
      // Ignore on browsers that disallow vibration
    }
  }
}

export default function Portfolio() {
  const { resolvedTheme } = useTheme()
  const theme = resolvedTheme === "light" ? "light" : "dark"
  const [scrolled, setScrolled] = useState(false)

  const {
    tiltRef,
    isTouchDevice,
    motionSupported,
    motionActive,
    motionStatus,
    statusMessage,
    reducedMotion,
    toggleMotion,
  } = useDeviceTilt()

  const heroTiltRef = useRef<HTMLDivElement>(null)
  const ripplesRef = useRef<AsciiRipple[]>([])
  const capybarasRef = useRef<AsciiCapybara[]>([])
  const capyIdRef = useRef(0)

  const activePointerRef = useRef<{
    id: number
    clientX: number
    clientY: number
    normX: number
    normY: number
    spawnedByHold: boolean
  } | null>(null)
  const holdTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const triggerRipple = useCallback((normX: number, normY: number, strong = false) => {
    ripplesRef.current.push({
      x: normX,
      y: normY,
      startTime: performance.now(),
      strong,
    })
    if (ripplesRef.current.length > 6) {
      ripplesRef.current.shift()
    }
  }, [])

  const spawnCapybara = useCallback((normX: number, normY: number) => {
    capybarasRef.current.push({
      id: capyIdRef.current++,
      x: Math.max(0.08, Math.min(0.92, normX)),
      y: Math.max(0.12, Math.min(0.84, normY)),
      startTime: performance.now(),
    })
    if (capybarasRef.current.length > 6) {
      capybarasRef.current.shift()
    }
  }, [])

  const clearHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }, [])

  useEffect(() => clearHold, [clearHold])

  // Subtle GPU 3D tilt on hero foreground card (pauses automatically when scrolled past hero)
  useEffect(() => {
    if (reducedMotion) return
    let rafId = 0
    let curX = 0
    let curY = 0

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      if (window.scrollY > window.innerHeight * 0.9 || document.hidden) return

      const target = tiltRef.current
      curX += (target.x - curX) * 0.1
      curY += (target.y - curY) * 0.1

      if (heroTiltRef.current) {
        if (Math.abs(curX) < 0.002 && Math.abs(curY) < 0.002) {
          heroTiltRef.current.style.transform = ""
        } else {
          const rotY = curX * 6
          const rotX = curY * 5
          const tx = curX * 8
          const ty = -curY * 6
          heroTiltRef.current.style.transform = `perspective(900px) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
        }
      }
    }

    rafId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafId)
  }, [tiltRef, reducedMotion])

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return
    if ((e.target as HTMLElement).closest(".hero-interactive")) return

    const normX = e.clientX / Math.max(1, window.innerWidth)
    const normY = e.clientY / Math.max(1, window.innerHeight)

    activePointerRef.current = {
      id: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      normX,
      normY,
      spawnedByHold: false,
    }

    // Silent secret 500ms hold spawns an ASCII capybara (no visible loading ring)
    clearHold()
    holdTimerRef.current = window.setTimeout(() => {
      const current = activePointerRef.current
      if (!current) return
      current.spawnedByHold = true
      triggerRipple(current.normX, current.normY, true)
      spawnCapybara(current.normX, current.normY)
      vibrate([18, 28, 35])
      activePointerRef.current = null
      holdTimerRef.current = null
    }, HOLD_DURATION_MS)
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const current = activePointerRef.current
    if (!current || current.id !== e.pointerId) return

    const dist = Math.hypot(e.clientX - current.clientX, e.clientY - current.clientY)
    if (dist > MOVE_CANCEL_PX) {
      clearHold()
      activePointerRef.current = null
    }
  }

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const current = activePointerRef.current
    if (!current || current.id !== e.pointerId) return

    clearHold()
    if (!current.spawnedByHold) {
      triggerRipple(current.normX, current.normY, false)
      vibrate(10)
    }
    activePointerRef.current = null
  }

  const handleCanvasPointerCancel = () => {
    clearHold()
    activePointerRef.current = null
  }

  const handleEasterEgg = (centerX: number, centerY: number) => {
    vibrate([15, 25, 25, 25, 40])
    const cx = (centerX + 1) / 2
    const cy = (1 - centerY) / 2

    triggerRipple(cx, cy, true)
    const burstCount = isTouchDevice ? 4 : 6
    for (let i = 0; i < burstCount; i++) {
      setTimeout(() => {
        const angle = (i / burstCount) * Math.PI * 2
        const rx = isTouchDevice ? 0.28 : 0.24
        const ry = isTouchDevice ? 0.22 : 0.26
        const nx = cx + Math.cos(angle) * rx
        const ny = cy + Math.sin(angle) * ry
        spawnCapybara(nx, ny)
        triggerRipple(nx, ny, false)
      }, i * 110)
    }
  }

  const scrollToProjects = () => {
    document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <main className="relative">
      {/* Full-Page Interactive ASCII Backdrop — seamlessly fades to subtle ambient after the hero */}
      <AsciiHeroCanvas
        theme={theme}
        tiltRef={tiltRef}
        ripplesRef={ripplesRef}
        capybarasRef={capybarasRef}
      />

      {/* Hero Section */}
      <section className="relative z-10 h-[100dvh] min-h-[580px] w-full overflow-hidden">
        <div
          className="absolute inset-0 touch-pan-y select-none"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerCancel}
          onContextMenu={(e) => {
            if (!(e.target as HTMLElement).closest(".hero-interactive")) {
              e.preventDefault()
            }
          }}
        >
          {/* Soft center radial vignette so hero typography stays razor-sharp over live ASCII */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(250,244,236,0.76)_0%,rgba(250,244,236,0.28)_48%,transparent_76%)] dark:bg-[radial-gradient(circle_at_50%_48%,rgba(7,16,12,0.7)_0%,rgba(7,16,12,0.22)_48%,transparent_76%)]"
          />
        </div>

        {/* Center Hero Content */}
        <div
          className={`hero-interactive absolute inset-0 flex items-center justify-center transition-all duration-700 pointer-events-none pb-12 sm:pb-8 ${
            scrolled ? "opacity-0 scale-110" : "opacity-100 scale-100"
          }`}
        >
          <div ref={heroTiltRef} className="w-full will-change-transform">
            <TypingText onEasterEgg={handleEasterEgg} onExploreProjects={scrollToProjects} />
          </div>
        </div>

        {/* Top-Left Mobile Tilt Pill (only shown on touch devices supporting gyro) */}
        {motionSupported && (
          <div className="hero-interactive absolute top-5 left-4 sm:top-8 sm:left-8 z-50 flex flex-col items-start gap-2 max-w-[70vw]">
            <button
              type="button"
              onClick={toggleMotion}
              aria-pressed={motionActive}
              className={`inline-flex items-center gap-1.5 min-h-10 rounded-full px-3.5 text-xs font-mono border backdrop-blur-md backdrop-saturate-180 transition-all active:scale-95 ${
                motionActive && motionStatus === "active"
                  ? "bg-primary/20 border-primary/50 text-primary"
                  : motionStatus === "denied" || motionStatus === "insecure" || motionStatus === "no-sensor"
                    ? "bg-destructive/15 border-destructive/40 text-destructive"
                    : "bg-background/60 border-primary/25 text-muted-foreground hover:text-primary"
              }`}
            >
              <Compass className={`h-3.5 w-3.5 ${motionActive ? "animate-spin [animation-duration:8s]" : ""}`} />
              <span>
                {motionActive
                  ? motionStatus === "no-sensor"
                    ? "No Gyro Signal"
                    : "Tilt On"
                  : motionStatus === "needs-permission"
                    ? "Enable Tilt"
                    : motionStatus === "insecure"
                      ? "Tilt Needs HTTPS"
                      : motionStatus === "denied"
                        ? "Tilt Blocked"
                        : "Tilt Off"}
              </span>
            </button>
            {statusMessage && (
              <p className="rounded-lg border border-border bg-background/85 px-2.5 py-1.5 text-[11px] text-muted-foreground backdrop-blur-md shadow-sm">
                {statusMessage}
              </p>
            )}
          </div>
        )}

        {/* Top-Right Theme Toggle */}
        <div className="hero-interactive absolute top-5 right-4 sm:top-8 sm:right-8 z-50">
          <ThemeToggle />
        </div>

        {/* Clean Scroll Indicator Only (keeps easter eggs a true secret!) */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-6 sm:bottom-8 z-40 flex justify-center transition-opacity duration-500 ${
            scrolled ? "opacity-0" : "opacity-100"
          }`}
        >
          <button
            type="button"
            aria-label="Scroll to content"
            onClick={scrollToProjects}
            className="hero-interactive pointer-events-auto animate-bounce p-1"
          >
            <div className="w-6 h-9 rounded-full border-2 border-primary/80 flex items-start justify-center p-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            </div>
          </button>
        </div>
      </section>

      {/* Navigation Bar */}
      <Navigation scrolled={scrolled} />

      {/* Content sections sit cleanly above the subtly faded ambient ASCII canvas */}
      <div className="relative z-10 bg-gradient-to-b from-transparent via-background/75 to-background/85">
        <TechStackSection />
        <ProjectsSection />
        <ContactSection />
      </div>
    </main>
  )
}
