"use client"

import type React from "react"
import { useEffect, useState, useRef, useCallback } from "react"
import { useTheme } from "next-themes"
import { Compass, Hand, MousePointerClick } from "lucide-react"
import { Canvas } from "@react-three/fiber"
import { TypingText } from "@/components/typing-text"
import { GeometricShapes, type Shape } from "@/components/geometric-shapes"
import { MovingGrid } from "@/components/moving-grid"
import { Navigation } from "@/components/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { TechStackSection } from "@/components/tech-stack-section"
import { ProjectsSection } from "@/components/projects-section"
import { ContactSection } from "@/components/contact-section"
import { useDeviceTilt } from "@/hooks/use-device-tilt"

const HOLD_DURATION_MS = 500
const MOVE_CANCEL_PX = 12
const MAX_SHAPES = 6

interface HoldIndicator {
  x: number
  y: number
  progress: number
}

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
  const [shapes, setShapes] = useState<Shape[]>([])
  const [holdIndicator, setHoldIndicator] = useState<HoldIndicator | null>(null)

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

  const shapeIdRef = useRef(0)
  const shapeQueueRef = useRef<number[]>([])
  const activePointerRef = useRef<{
    id: number
    startTime: number
    clientX: number
    clientY: number
    normX: number
    normY: number
    spawnedByHold: boolean
  } | null>(null)
  const holdRafRef = useRef<number | null>(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const spawnShape = useCallback((x: number, y: number, isCapybara: boolean) => {
    const newShapeId = shapeIdRef.current++

    if (shapeQueueRef.current.length >= MAX_SHAPES) {
      const oldestId = shapeQueueRef.current.shift()
      if (oldestId !== undefined) {
        setShapes((prev) => prev.filter((s) => s.id !== oldestId))
      }
    }

    shapeQueueRef.current.push(newShapeId)

    setShapes((prev) => [
      ...prev,
      {
        id: newShapeId,
        x,
        y,
        type: Math.floor(Math.random() * 5),
        isCapybara,
      },
    ])

    setTimeout(() => {
      setShapes((prev) => prev.filter((s) => s.id !== newShapeId))
      shapeQueueRef.current = shapeQueueRef.current.filter((id) => id !== newShapeId)
    }, 60000)
  }, [])

  const clearHold = useCallback(() => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current)
      holdRafRef.current = null
    }
    setHoldIndicator(null)
  }, [])

  useEffect(() => clearHold, [clearHold])

  // Subtle 60fps GPU 3D parallax on the hero foreground so phone tilt & desktop cursor feel unmistakable
  useEffect(() => {
    if (reducedMotion) return
    let rafId = 0
    let curX = 0
    let curY = 0

    const animate = () => {
      const target = tiltRef.current
      curX += (target.x - curX) * 0.12
      curY += (target.y - curY) * 0.12

      if (heroTiltRef.current) {
        if (Math.abs(curX) < 0.002 && Math.abs(curY) < 0.002) {
          heroTiltRef.current.style.transform = ""
        } else {
          const rotY = curX * 7
          const rotX = curY * 6
          const tx = curX * 10
          const ty = -curY * 8
          heroTiltRef.current.style.transform = `perspective(900px) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
        }
      }
      rafId = requestAnimationFrame(animate)
    }

    rafId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafId)
  }, [tiltRef, reducedMotion])

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return
    if ((e.target as HTMLElement).closest(".hero-interactive")) return

    const rect = e.currentTarget.getBoundingClientRect()
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const normY = -((e.clientY - rect.top) / rect.height) * 2 + 1
    const startTime = performance.now()

    activePointerRef.current = {
      id: e.pointerId,
      startTime,
      clientX: e.clientX,
      clientY: e.clientY,
      normX,
      normY,
      spawnedByHold: false,
    }

    const tick = () => {
      const current = activePointerRef.current
      if (!current) return
      const elapsed = performance.now() - current.startTime
      const progress = Math.min(1, elapsed / HOLD_DURATION_MS)

      if (elapsed > 110) {
        setHoldIndicator({
          x: current.clientX - rect.left,
          y: current.clientY - rect.top,
          progress,
        })
      }

      if (elapsed >= HOLD_DURATION_MS) {
        current.spawnedByHold = true
        spawnShape(current.normX, current.normY, true)
        vibrate([18, 28, 35])
        clearHold()
        activePointerRef.current = null
        return
      }

      holdRafRef.current = requestAnimationFrame(tick)
    }

    holdRafRef.current = requestAnimationFrame(tick)
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const current = activePointerRef.current
    if (!current || current.id !== e.pointerId) return

    const dist = Math.hypot(e.clientX - current.clientX, e.clientY - current.clientY)
    // User is scrolling/swiping — cancel tap/hold cleanly so touch scrolling stays natural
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
      spawnShape(current.normX, current.normY, false)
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
    const burstCount = isTouchDevice ? 6 : 8

    for (let i = 0; i < burstCount; i++) {
      setTimeout(() => {
        const angle = (i / burstCount) * Math.PI * 2
        const radius = isTouchDevice ? 0.35 + Math.random() * 0.25 : 0.4 + Math.random() * 0.3
        const x = Math.max(-0.85, Math.min(0.85, centerX + Math.cos(angle) * radius))
        const y = Math.max(-0.75, Math.min(0.75, centerY + Math.sin(angle) * radius))
        spawnShape(x, y, true)
      }, i * 95)
    }
  }

  const scrollToProjects = () => {
    document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" })
  }

  const ringRadius = 24
  const ringCircumference = 2 * Math.PI * ringRadius

  return (
    <main className="relative">
      {/* Hero Section with 3D Canvas — uses 100dvh so mobile browser toolbars never clip controls */}
      <section className="relative h-[100dvh] min-h-[580px] w-full overflow-hidden">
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
          <Canvas
            dpr={[1, 2]}
            camera={{ position: [0, 0, 5], fov: 75 }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
          >
            <ambientLight intensity={0.55} />
            <pointLight position={[10, 10, 10]} intensity={1} />
            <MovingGrid theme={theme} tiltRef={tiltRef} />
            <GeometricShapes shapes={shapes} theme={theme} />
          </Canvas>

          {/* Visual hold-to-spawn capybara charge ring */}
          {holdIndicator && (
            <div
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
              style={{ left: holdIndicator.x, top: holdIndicator.y }}
            >
              <svg width="60" height="60" viewBox="0 0 60 60" className="-rotate-90 drop-shadow-md">
                <circle
                  cx="30"
                  cy="30"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-primary/20"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - holdIndicator.progress)}
                  className="text-primary"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-base">🐹</span>
            </div>
          )}
        </div>

        {/* Center Hero Content */}
        <div
          className={`hero-interactive absolute inset-0 flex items-center justify-center transition-all duration-700 pointer-events-none pb-16 sm:pb-8 ${
            scrolled ? "opacity-0 scale-125" : "opacity-100 scale-100"
          }`}
        >
          <div ref={heroTiltRef} className="w-full will-change-transform">
            <TypingText onEasterEgg={handleEasterEgg} onExploreProjects={scrollToProjects} />
          </div>
        </div>

        {/* Top-Left Device Tilt Pill (shown on mobile/touch devices with orientation support) */}
        {motionSupported && (
          <div className="hero-interactive absolute top-5 left-4 sm:top-8 sm:left-8 z-50 flex flex-col items-start gap-2 max-w-[70vw]">
            <button
              type="button"
              onClick={toggleMotion}
              aria-pressed={motionActive}
              className={`inline-flex items-center gap-1.5 min-h-10 rounded-full px-3.5 text-xs font-mono border backdrop-blur-md transition-all active:scale-95 ${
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
                    : "3D Tilt On"
                  : motionStatus === "needs-permission"
                    ? "Enable 3D Tilt"
                    : motionStatus === "insecure"
                      ? "Tilt Needs HTTPS"
                      : motionStatus === "denied"
                        ? "Tilt Blocked"
                        : "3D Tilt Off"}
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

        {/* Non-overlapping Bottom HUD (scroll cue + adaptive touch/mouse easter-egg hint) */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-8 z-40 flex flex-col items-center gap-3 px-4 transition-opacity duration-500 ${
            scrolled ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3.5 py-1.5 text-[11px] sm:text-xs text-muted-foreground backdrop-blur-md">
            {isTouchDevice ? (
              <Hand className="h-3.5 w-3.5 shrink-0 text-primary animate-pulse" />
            ) : (
              <MousePointerClick className="h-3.5 w-3.5 shrink-0 text-primary animate-pulse" />
            )}
            <span>
              {isTouchDevice ? "tap anywhere, hold" : "click anywhere, hold"}{" "}
              <span className="text-primary">(or tap &ldquo;e&rdquo;)</span> for 🐹
            </span>
          </div>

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

      {/* Tech Stack Section */}
      <TechStackSection />

      {/* Projects Section */}
      <ProjectsSection />

      {/* Contact Section */}
      <ContactSection />
    </main>
  )
}
