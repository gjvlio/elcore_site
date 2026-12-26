"use client"

import type React from "react"
import { useEffect, useRef } from "react"
import type { TiltVector } from "@/hooks/use-device-tilt"

export interface AsciiRipple {
  x: number // normalized 0..1
  y: number // normalized 0..1
  startTime: number
  strong?: boolean
}

export interface AsciiCapybara {
  id: number
  x: number // normalized 0..1
  y: number // normalized 0..1
  startTime: number
}

interface AsciiHeroCanvasProps {
  theme: "dark" | "light"
  tiltRef: React.RefObject<TiltVector>
  ripplesRef: React.RefObject<AsciiRipple[]>
  capybarasRef: React.RefObject<AsciiCapybara[]>
}

const GLYPH_RAMP = " ·.:-=+*#%░▒"

const CAPYBARA_ART = [
  "  ▄▄▄▄▄▄▄   ",
  " █████████▄ ",
  " █████▀████ ",
  " ██████████ ",
  "  ██    ██  ",
]

/** Precompute color LUTs once per theme so the render loop allocates zero strings. */
function buildPalettes(dark: boolean) {
  const steps = 12
  const primary: string[] = []
  const warm: string[] = []
  const cool: string[] = []
  const ripple: string[] = []

  for (let i = 0; i < steps; i++) {
    const f = i / (steps - 1)
    if (dark) {
      primary.push(`rgba(74,222,138,${(0.07 + f * 0.56).toFixed(2)})`)
      warm.push(`rgba(245,172,92,${(0.08 + f * 0.54).toFixed(2)})`)
      cool.push(`rgba(94,234,212,${(0.06 + f * 0.46).toFixed(2)})`)
      ripple.push(`rgba(205,255,228,${(0.26 + f * 0.66).toFixed(2)})`)
    } else {
      primary.push(`rgba(195,92,32,${(0.07 + f * 0.48).toFixed(2)})`)
      warm.push(`rgba(128,64,28,${(0.07 + f * 0.44).toFixed(2)})`)
      cool.push(`rgba(218,125,52,${(0.06 + f * 0.42).toFixed(2)})`)
      ripple.push(`rgba(225,84,22,${(0.24 + f * 0.62).toFixed(2)})`)
    }
  }
  return { primary, warm, cool, ripple, steps }
}

/**
 * Full-page generative ASCII art backdrop:
 * - Zero rain clutter; smoothly morphs across 5 architectural patterns
 *   (Domain-Warped Silk Contours, Dual-Emitter Moiré Interference, Logarithmic Spiral,
 *   Voronoi-style Crystal Ridges, and Harmonic Braids).
 * - Soft optical safe-zone behind the centered hero title so typography always leads.
 * - Seamlessly fades to subtle ambient texture as the user scrolls past the hero.
 * - Low-end mobile optimized (adaptive DPR, cell grid, 30fps cap, color LUTs).
 */
export function AsciiHeroCanvas({ theme, tiltRef, ripplesRef, capybarasRef }: AsciiHeroCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const themeRef = useRef(theme)

  const pointerRef = useRef({
    active: false,
    targetX: 0.5,
    targetY: 0.5,
    x: 0.5,
    y: 0.5,
  })

  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      pointerRef.current.active = true
      pointerRef.current.targetX = Math.max(0, Math.min(1, e.clientX / Math.max(1, window.innerWidth)))
      pointerRef.current.targetY = Math.max(0, Math.min(1, e.clientY / Math.max(1, window.innerHeight)))
    }
    const handlePointerLeave = () => {
      pointerRef.current.active = false
      pointerRef.current.targetX = 0.5
      pointerRef.current.targetY = 0.5
    }
    window.addEventListener("pointermove", handlePointerMove, { passive: true })
    document.addEventListener("mouseleave", handlePointerLeave)
    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      document.removeEventListener("mouseleave", handlePointerLeave)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrapper = wrapperRef.current
    if (!canvas || !wrapper) return
    const ctx = canvas.getContext("2d", { alpha: false })
    if (!ctx) return

    let rafId = 0
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const cores = navigator.hardwareConcurrency || 4
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8
    const isLowEnd = cores <= 4 || mem <= 4 || window.innerWidth < 640
    const targetFrameMs = isLowEnd ? 1000 / 30 : 1000 / 55

    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let cellW = 11
    let cellH = 16
    let offsetX = 0
    let offsetY = 0

    const rebuildGrid = () => {
      const dpr = isLowEnd ? 1 : Math.min(1.5, window.devicePixelRatio || 1)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const compact = width < 560
      cellW = isLowEnd ? (compact ? 11 : 13) : compact ? 10 : 11
      cellH = isLowEnd ? (compact ? 17 : 19) : compact ? 15 : 16
      cols = Math.max(1, Math.floor(width / cellW))
      rows = Math.max(1, Math.floor(height / cellH))
      offsetX = (width - cols * cellW) * 0.5
      offsetY = (height - rows * cellH) * 0.5

      ctx.font = `600 ${isLowEnd ? 12 : compact ? 11 : 13}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
      ctx.textBaseline = "top"
    }

    rebuildGrid()
    let resizeTimer = 0
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(rebuildGrid, 140)
    }
    window.addEventListener("resize", onResize, { passive: true })

    // Track scroll for both seamless fade-out and disabling the hero title safe-zone once scrolled
    let heroPresence = 1
    const updateScrollFade = () => {
      const vh = Math.max(1, window.innerHeight)
      const progress = Math.max(0, Math.min(1, (window.scrollY - vh * 0.12) / (vh * 0.95)))
      const eased = progress * progress * (3 - 2 * progress)
      heroPresence = 1 - eased
      const scrollOpacity = 1 - eased * 0.85 // 1.0 in hero -> 0.15 subtle ambient floor down to footer
      wrapper.style.opacity = scrollOpacity.toFixed(3)
    }
    updateScrollFade()
    window.addEventListener("scroll", updateScrollFade, { passive: true })

    let cachedDark = themeRef.current === "dark"
    let pal = buildPalettes(cachedDark)
    let lastDraw = 0

    const render = (now: number) => {
      rafId = requestAnimationFrame(render)
      if (document.hidden) return
      if (now - lastDraw < targetFrameMs) return
      lastDraw = now

      const dark = themeRef.current === "dark"
      if (dark !== cachedDark) {
        cachedDark = dark
        pal = buildPalettes(dark)
      }

      const p = pointerRef.current
      p.x += (p.targetX - p.x) * 0.08
      p.y += (p.targetY - p.y) * 0.08
      const tilt = tiltRef.current ?? { x: 0, y: 0 }
      const steerX = (p.x - 0.5) * 2 + tilt.x * 0.85
      const steerY = (p.y - 0.5) * 2 - tilt.y * 0.85

      if (ripplesRef.current && ripplesRef.current.length > 0) {
        ripplesRef.current = ripplesRef.current.filter((r) => now - r.startTime < 1750)
      }
      if (capybarasRef.current && capybarasRef.current.length > 0) {
        capybarasRef.current = capybarasRef.current.filter((c) => now - c.startTime < 13000)
      }
      const ripples = ripplesRef.current ?? []
      const capybaras = capybarasRef.current ?? []
      const hasRipples = ripples.length > 0

      ctx.fillStyle = dark ? "#07100c" : "#faf4ec"
      ctx.fillRect(0, 0, width, height)

      const t = reducedMotion ? 0 : now * 0.001
      const aspect = width / Math.max(1, height)

      // Smoothly cycle across 5 architectural patterns (~8s per pattern, seamless cross-fade)
      const numPatterns = 5
      const cycle = (t * 0.115) % numPatterns
      const w0 = Math.max(0, 1 - Math.min(Math.abs(cycle - 0), Math.abs(cycle - numPatterns))) // Silk Topographics
      const w1 = Math.max(0, 1 - Math.abs(cycle - 1)) // Dual-Emitter Moiré Interference
      const w2 = Math.max(0, 1 - Math.abs(cycle - 2)) // Logarithmic Spiral Vortex
      const w3 = Math.max(0, 1 - Math.abs(cycle - 3)) // Faceted Crystal Ridges
      const w4 = Math.max(0, 1 - Math.abs(cycle - 4)) // Harmonic Ribbon Braids

      // Precompute orbiting emitters for Moiré pattern
      const e1x = Math.cos(t * 0.45) * 1.45 - steerX * 0.4
      const e1y = Math.sin(t * 0.35) * 1.05 - steerY * 0.35
      const e2x = -Math.cos(t * 0.38) * 1.55 + steerX * 0.4
      const e2y = Math.cos(t * 0.48) * 0.95 + steerY * 0.35

      const maxIdx = pal.steps - 1
      const rampMax = GLYPH_RAMP.length - 1
      const isNarrow = width < 640

      for (let c = 0; c < cols; c++) {
        const nx = (c + 0.5) / cols
        const cx = (nx - 0.5) * 5.2 + steerX * 0.72
        const pxBase = offsetX + c * cellW

        for (let r = 0; r < rows; r++) {
          const ny = (r + 0.5) / rows
          const cy = (ny - 0.5) * 3.8 + steerY * 0.55

          // Soft elliptical safe-zone behind the centered hero title so typography stays crisp & dominant
          let titleClearance = 1
          if (heroPresence > 0.02) {
            const rx = isNarrow ? 0.42 : 0.31
            const ry = isNarrow ? 0.27 : 0.25
            const ellDist = Math.hypot((nx - 0.5) / rx, (ny - 0.47) / ry)
            // Inside ellipse: dimmed cleanly to ~14% so edges frame the title without overshadowing it
            const mask = ellDist < 1.35 ? 0.14 + 0.86 * Math.max(0, Math.min(1, (ellDist - 0.62) / 0.73)) : 1
            titleClearance = 1 - heroPresence * (1 - mask)
          }

          // Tap / click concentric shockwave ripple
          let rippleEnergy = 0
          let ringFlash = 0
          if (hasRipples) {
            for (let i = 0; i < ripples.length; i++) {
              const rp = ripples[i]
              const age = (now - rp.startTime) * 0.001
              const radius = age * (rp.strong ? 1.0 : 0.84)
              const dist = Math.hypot((nx - rp.x) * aspect, ny - rp.y)
              const diff = dist - radius
              const band = rp.strong ? 0.12 : 0.095
              if (Math.abs(diff) < band * 2.1) {
                const fade = Math.max(0, 1 - age / 1.75)
                const pulse = Math.max(0, Math.cos((diff / band) * 1.5708)) * fade * (rp.strong ? 1.2 : 1)
                rippleEnergy += Math.sin(diff * 32) * fade * 0.75
                if (pulse > ringFlash) ringFlash = pulse > 1 ? 1 : pulse
              }
            }
          }

          // Mouse hover proximity wake (kept gentle inside the title safe-zone)
          let hover = 0
          if (p.active) {
            const hDist = Math.hypot((nx - p.x) * aspect, ny - p.y)
            if (hDist < 0.22) hover = (1 - hDist / 0.22) * (0.35 + 0.65 * titleClearance)
          }

          // Evaluate blended generative pattern field
          let field = 0
          if (w0 > 0.01) {
            // 0: Domain-Warped Silk Topographics
            const wx = cx + 0.55 * Math.sin(cy * 1.3 + t * 0.6)
            const wy = cy + 0.55 * Math.cos(cx * 1.15 - t * 0.5)
            field += w0 * (Math.sin(wx * 1.35 + t * 0.75) + 0.6 * Math.cos(wy * 1.55 - wx * 0.65 - t * 0.55))
          }
          if (w1 > 0.01) {
            // 1: Dual-Emitter Moiré Interference
            const d1 = Math.hypot(cx - e1x, cy - e1y)
            const d2 = Math.hypot(cx - e2x, cy - e2y)
            field += w1 * (Math.sin(d1 * 2.8 - t * 1.6) + Math.sin(d2 * 2.8 - t * 1.35)) * 0.78
          }
          if (w2 > 0.01) {
            // 2: Logarithmic Spiral Vortex
            const rad = Math.hypot(cx * 0.8, cy * 0.95)
            const ang = Math.atan2(cy, cx)
            field += w2 * (Math.sin(rad * 2.5 - t * 1.25 + ang * 3) + 0.4 * Math.cos(rad * 1.4 - ang * 2 + t * 0.6))
          }
          if (w3 > 0.01) {
            // 3: Faceted Crystal / Diamond Ridges
            const u = Math.abs(Math.sin(cx * 1.15 + cy * 0.75 + t * 0.45))
            const v = Math.abs(Math.cos(cx * 0.75 - cy * 1.25 - t * 0.38))
            field += w3 * ((1 - Math.abs(u - v) * 2.2) * 1.35)
          }
          if (w4 > 0.01) {
            // 4: Harmonic Ribbon Braids
            const braidA = Math.sin(cx * 1.8 + Math.sin(cy * 2.1 + t * 0.9) * 1.2 - t * 0.7)
            const braidB = Math.cos(cy * 1.9 + Math.cos(cx * 1.6 - t * 0.8) * 1.1 + t * 0.55)
            field += w4 * (braidA * 0.85 + braidB * 0.75)
          }

          field += rippleEnergy * 1.65

          // Primary crisp contour bands + delicate secondary harmonic hairline
          const primaryBand = Math.abs(Math.sin(field * 2.15))
          const fineBand = Math.abs(Math.sin(field * 4.3))
          const isPrimary = primaryBand > 0.81
          const isFine = fineBand > 0.93 && titleClearance > 0.45

          if (!isPrimary && !isFine && ringFlash < 0.16 && hover < 0.32) continue

          const py = offsetY + r * cellH + rippleEnergy * 4.5

          if (ringFlash > 0.2) {
            const ci = Math.min(maxIdx, Math.floor(ringFlash * maxIdx))
            ctx.fillStyle = pal.ripple[ci]
            const ch = GLYPH_RAMP[Math.min(rampMax, Math.max(2, Math.floor(ringFlash * rampMax)))]
            ctx.fillText(ch, pxBase, py)
          } else {
            const baseStrength = isPrimary
              ? Math.max(0, (primaryBand - 0.77) / 0.23)
              : isFine
                ? 0.26
                : 0
            const intensity = Math.min(1, (baseStrength + hover * 0.48) * titleClearance)
            if (intensity < 0.08) continue

            const ci = Math.min(maxIdx, Math.floor(intensity * maxIdx))
            ctx.fillStyle = field > 0.55 ? pal.warm[ci] : field < -0.55 ? pal.cool[ci] : pal.primary[ci]
            const ch = GLYPH_RAMP[Math.min(rampMax, Math.max(1, Math.floor(intensity * rampMax)))]
            ctx.fillText(ch, pxBase, py)
          }
        }
      }

      // Spawned ASCII Capybara easter eggs
      for (let i = 0; i < capybaras.length; i++) {
        const capy = capybaras[i]
        const age = (now - capy.startTime) * 0.001
        const fadeIn = Math.min(1, age / 0.35)
        const fadeOut = age > 10.5 ? Math.max(0, 1 - (age - 10.5) / 2.5) : 1
        const alpha = fadeIn * fadeOut * 0.92
        const bobY = Math.sin(age * 2.4 + capy.id) * 5

        const startCol = Math.floor(capy.x * cols - 6)
        const startRow = Math.floor(capy.y * rows - 2.5)

        ctx.fillStyle = dark ? `rgba(145,255,195,${alpha.toFixed(2)})` : `rgba(215,95,30,${alpha.toFixed(2)})`
        for (let lr = 0; lr < CAPYBARA_ART.length; lr++) {
          const line = CAPYBARA_ART[lr]
          const py = offsetY + (startRow + lr) * cellH + bobY
          for (let lc = 0; lc < line.length; lc++) {
            const ch = line[lc]
            if (ch !== " ") ctx.fillText(ch, offsetX + (startCol + lc) * cellW, py)
          }
        }
      }
    }

    rafId = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(rafId)
      window.clearTimeout(resizeTimer)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("scroll", updateScrollFade)
    }
  }, [tiltRef, ripplesRef, capybarasRef])

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-75 will-change-[opacity]"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
