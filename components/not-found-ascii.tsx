"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"
import { useTheme } from "next-themes"
import { ArrowLeft, FolderKanban } from "lucide-react"

const STREAM_GLYPHS =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン<>{}[]/\\|;:+-=*#@$%&?~^"
const DENSITY_RAMP = " .,:;-=+*#%@▓█"

/** Distance from point (px, py) to line segment (ax, ay)-(bx, by). */
function sdSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const pax = px - ax
  const pay = py - ay
  const bax = bx - ax
  const bay = by - ay
  const denom = bax * bax + bay * bay
  const h = denom > 0 ? Math.max(0, Math.min(1, (pax * bax + pay * bay) / denom)) : 0
  const dx = pax - bax * h
  const dy = pay - bay * h
  return Math.hypot(dx, dy)
}

/** Polynomial smooth minimum for organic cloth-over-hand blending. */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

interface HandPose {
  /** Global rotation in radians (gentle sway + drag inertia) */
  rot: number
  /** Horizontal & vertical 3D perspective tilt */
  tiltX: number
  tiltY: number
  /** 0..1 finger splay (spreads open as hand pushes through cloth) */
  splay: number
  /** Per-finger tip offsets (pinky, ring, middle, index, thumb) for alive motion */
  fSway: [number, number, number, number, number]
  fCurl: [number, number, number, number, number]
  /** Subtle palm breathing depth */
  breathe: number
}

/**
 * Articulated 2.5D heightfield of an upright open-palm "STOP" hand pushing through cloth from behind.
 * Input (nx, ny) is normalized around the hand center (palm ~ 0,0; up is -ny; right is +nx).
 * Returns height in [0, 1].
 */
function sampleStopHandHeight(nx: number, ny: number, pose: HandPose): number {
  if (nx < -1.35 || nx > 1.45 || ny < -1.5 || ny > 1.4) return 0

  // Apply gentle natural wrist rotation + subtle 3D perspective shear
  const cosR = Math.cos(-pose.rot)
  const sinR = Math.sin(-pose.rot)
  const rx = nx * cosR - ny * sinR
  const ry = nx * sinR + ny * cosR

  // Slight 3D perspective foreshortening when tilting
  const px = rx * (1 + pose.tiltX * ry * 0.14)
  const py = ry * (1 + pose.tiltY * rx * 0.14)

  // Palm cushion (rounded vertical oval)
  const palmDist = Math.hypot(px / 0.43, (py - 0.16) / 0.44) - 0.8

  // Wrist tapering downward (anchors opposite to sway)
  const wristDist = sdSegment(px, py, -0.02, 0.54, -0.04 - pose.rot * 0.35, 1.1) - 0.24

  // Thenar thumb pad
  const padDist = sdSegment(px, py, 0.18, 0.28, 0.38, 0.06) - 0.18

  // Splay spread factor (fingers gently open as hand pushes out)
  const sp = pose.splay
  const [sw0, sw1, sw2, sw3, sw4] = pose.fSway
  const [cu0, cu1, cu2, cu3, cu4] = pose.fCurl

  // Articulated 2-segment fingers (knuckle -> mid-joint -> fingertip) for natural organic curl & sway
  const finger2Seg = (
    bx: number,
    by: number,
    mx: number,
    my: number,
    tx: number,
    ty: number,
    radius: number,
  ) => {
    const lower = sdSegment(px, py, bx, by, mx, my) - radius
    const upper = sdSegment(px, py, mx, my, tx, ty) - radius * 0.92
    return smin(lower, upper, 0.03)
  }

  // Pinky (leftmost)
  const pinky = finger2Seg(
    -0.36,
    -0.09,
    -0.4 - sp * 0.04 + sw0 * 0.45,
    -0.41 + cu0 * 0.35,
    -0.44 - sp * 0.09 + sw0,
    -0.71 + cu0,
    0.072,
  )
  // Ring
  const ring = finger2Seg(
    -0.15,
    -0.16,
    -0.16 - sp * 0.02 + sw1 * 0.45,
    -0.57 + cu1 * 0.35,
    -0.18 - sp * 0.04 + sw1,
    -0.96 + cu1,
    0.076,
  )
  // Middle (tallest)
  const middle = finger2Seg(
    0.07,
    -0.19,
    0.07 + sw2 * 0.45,
    -0.63 + cu2 * 0.35,
    0.07 + sp * 0.01 + sw2,
    -1.06 + cu2,
    0.078,
  )
  // Index
  const index = finger2Seg(
    0.29,
    -0.14,
    0.31 + sp * 0.03 + sw3 * 0.45,
    -0.53 + cu3 * 0.35,
    0.33 + sp * 0.07 + sw3,
    -0.92 + cu3,
    0.076,
  )
  // Thumb (angled out to the right, independent natural opposable drift)
  const thumb = finger2Seg(
    0.36,
    0.2,
    0.55 + sp * 0.03 + sw4 * 0.4,
    0.02 + cu4 * 0.4,
    0.73 + sp * 0.08 + sw4,
    -0.17 + cu4,
    0.094,
  )

  let body = smin(palmDist, wristDist, 0.14)
  body = smin(body, padDist, 0.12)
  body = smin(body, thumb, 0.08)

  const fingers = Math.min(pinky, ring, middle, index)
  const d = smin(body, fingers, 0.055)

  const clothRadius = 0.14
  if (d >= clothRadius) return 0

  const t = Math.max(0, Math.min(1, (clothRadius - d) / (clothRadius + 0.3)))
  // Subtle 3D tilt depth bias + breathing mound
  const tiltBias = (px * pose.tiltX + py * pose.tiltY) * 0.08
  const palmMound = Math.exp(-((px * px) / 0.16 + ((py - 0.12) * (py - 0.12)) / 0.22)) * (0.14 + pose.breathe)
  return Math.max(0, Math.min(1, Math.pow(t, 0.68) + (palmMound + tiltBias) * t))
}

interface DropHead {
  y: number // in row units (fractional for viscous flow)
  speed: number // rows per second
  trail: number // tail length in rows
  weight: number // brightness/viscosity multiplier
}

interface StreamColumn {
  drops: DropHead[]
  glyphs: string[]
  mutateTimer: number
  dripPhase: number
}

interface Ripple {
  x: number // normalized 0..1
  y: number // normalized 0..1
  startTime: number
  strong?: boolean
}

export function NotFoundAscii() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { resolvedTheme } = useTheme()
  const themeRef = useRef<"dark" | "light">("dark")

  useEffect(() => {
    themeRef.current = resolvedTheme === "light" ? "light" : "dark"
  }, [resolvedTheme])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // If OS reduced-motion is enabled, slow the rain gently rather than freezing it completely
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const motionScale = reducedMotion ? 0.45 : 1

    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    const cellW = 13
    const cellH = 16
    let streams: StreamColumn[] = []
    let ripples: Ripple[] = []

    const pointer = {
      isDown: false,
      downAt: 0,
      targetX: 0,
      targetY: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      push: 0, // 0 = flat Matrix rain, 1 = 3D stop hand pushing through cloth on press-and-hold
    }

    const randomGlyph = () => STREAM_GLYPHS[Math.floor(Math.random() * STREAM_GLYPHS.length)]

    const createDrop = (maxRow: number, startAnywhere: boolean): DropHead => ({
      y: startAnywhere ? Math.random() * (maxRow + 18) - 10 : -(2 + Math.random() * 14),
      // Viscous Matrix liquid fall speed (rows/sec)
      speed: (6.5 + Math.random() * 12.5) * motionScale,
      trail: 13 + Math.floor(Math.random() * 20),
      weight: 0.72 + Math.random() * 0.38,
    })

    const initGrid = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      cols = Math.ceil(width / cellW) + 2
      rows = Math.ceil(height / cellH) + 2

      if (!pointer.isDown) {
        pointer.x = width * 0.5
        pointer.y = height * 0.5
        pointer.targetX = width * 0.5
        pointer.targetY = height * 0.5
      }

      streams = Array.from({ length: cols }, (_, c) => {
        const glyphs = Array.from({ length: rows }, () => randomGlyph())
        const drop1 = createDrop(rows, true)
        const drop2 = createDrop(rows, true)
        drop2.y = drop1.y - (rows * 0.52 + Math.random() * 10)
        return {
          drops: [drop1, drop2],
          glyphs,
          mutateTimer: Math.random() * 0.3,
          dripPhase: c * 0.73,
        }
      })
    }

    initGrid()

    const isInteractiveTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false
      return Boolean(target.closest("a, button, input, textarea, select"))
    }

    const spawnRipple = (clientX: number, clientY: number, strong = false) => {
      if (width <= 0 || height <= 0) return
      ripples.push({
        x: clientX / width,
        y: clientY / height,
        startTime: performance.now(),
        strong,
      })
      if (ripples.length > 8) ripples.shift()
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return
      if (isInteractiveTarget(e.target)) return

      pointer.isDown = true
      pointer.downAt = performance.now()
      pointer.targetX = e.clientX
      pointer.targetY = e.clientY
      if (pointer.push < 0.08) {
        pointer.x = e.clientX
        pointer.y = e.clientY
        pointer.vx = 0
        pointer.vy = 0
      }

      spawnRipple(e.clientX, e.clientY, false)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!pointer.isDown) return
      pointer.targetX = e.clientX
      pointer.targetY = e.clientY
    }

    const onPointerUp = () => {
      if (!pointer.isDown) return
      pointer.isDown = false
    }

    window.addEventListener("resize", initGrid)
    window.addEventListener("pointerdown", onPointerDown, { passive: true })
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerup", onPointerUp, { passive: true })
    window.addEventListener("pointercancel", onPointerUp, { passive: true })
    window.addEventListener("blur", onPointerUp)

    let rafId = 0
    let lastTime = performance.now()

    const render = (now: number) => {
      rafId = requestAnimationFrame(render)
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      const tSec = now * 0.001

      const isLight = themeRef.current === "light"
      const aspect = width > 0 && height > 0 ? width / height : 1

      if (ripples.length > 0) {
        ripples = ripples.filter((rp) => now - rp.startTime < 1850)
      }

      // Engage 3D cloth-push on deliberate press-and-hold (>140ms)
      const holdMs = pointer.isDown ? now - pointer.downAt : 0
      const isHolding = pointer.isDown && holdMs > 140

      const prevX = pointer.x
      const prevY = pointer.y
      const followRate = Math.min(1, dt * 11)
      pointer.x += (pointer.targetX - pointer.x) * followRate
      pointer.y += (pointer.targetY - pointer.y) * followRate

      // Smooth velocity for natural 3D drag tilt & wrist inertia
      const instVx = (pointer.x - prevX) / dt
      const instVy = (pointer.y - prevY) / dt
      pointer.vx += (instVx - pointer.vx) * Math.min(1, dt * 8)
      pointer.vy += (instVy - pointer.vy) * Math.min(1, dt * 8)

      const targetPush = isHolding ? 1 : 0
      pointer.push += (targetPush - pointer.push) * Math.min(1, dt * (isHolding ? 6.5 : 5.5))

      // Compute natural alive 3D hand pose (breathing + organic finger wave + drag inertia)
      const dragRot = Math.max(-0.22, Math.min(0.22, -pointer.vx * 0.00028))
      const dragTiltX = Math.max(-1, Math.min(1, pointer.vx * 0.0014))
      const dragTiltY = Math.max(-1, Math.min(1, pointer.vy * 0.0014))
      const handPose: HandPose = {
        rot: Math.sin(tSec * 1.15) * 0.055 + dragRot,
        tiltX: Math.sin(tSec * 1.4) * 0.25 + dragTiltX * 0.65,
        tiltY: Math.cos(tSec * 1.1) * 0.2 + dragTiltY * 0.65,
        // Fingers gently splay open as the hand presses out through the cloth, with subtle breathing
        splay: pointer.push * (0.85 + 0.15 * Math.sin(tSec * 1.7)),
        // Independent organic finger sway & subtle curl waves (like a real hand feeling fabric)
        fSway: [
          Math.sin(tSec * 2.1 + 0.0) * 0.038 - dragRot * 0.14,
          Math.sin(tSec * 1.85 + 1.1) * 0.028 - dragRot * 0.11,
          Math.sin(tSec * 1.7 + 2.2) * 0.024 - dragRot * 0.09,
          Math.sin(tSec * 2.0 + 3.3) * 0.032 - dragRot * 0.12,
          Math.sin(tSec * 1.6 + 4.2) * 0.045 + dragRot * 0.1,
        ],
        fCurl: [
          Math.sin(tSec * 2.3 + 0.4) * 0.048 + 0.02,
          Math.sin(tSec * 1.9 + 1.5) * 0.042 + 0.015,
          Math.sin(tSec * 1.75 + 2.6) * 0.038 + 0.01,
          Math.sin(tSec * 2.15 + 3.7) * 0.044 + 0.015,
          Math.sin(tSec * 1.8 + 4.9) * 0.052,
        ],
        breathe: Math.sin(tSec * 2.2) * 0.045,
      }

      // Clean background fill matching elcore_site theme
      ctx.fillStyle = isLight ? "#faf6f0" : "#060f0a"
      ctx.fillRect(0, 0, width, height)

      // Hand physical scale in pixels (subtle breathing pulse when held)
      const handScale =
        Math.max(135, Math.min(205, Math.min(width, height) * 0.27)) * (1 + handPose.breathe * 0.35)
      const invHandScale = 1 / handScale
      const eps = 0.04

      // Slightly orbiting key light for subtle living 3D sheen across the cloth folds
      const lx = -0.42 + Math.sin(tSec * 0.9) * 0.08
      const ly = -0.52 + Math.cos(tSec * 0.8) * 0.06
      const lz = 0.74

      const getRipple = (nx: number, ny: number) => {
        let energy = 0
        let ringFlash = 0
        for (let i = 0; i < ripples.length; i++) {
          const rp = ripples[i]
          const age = (now - rp.startTime) / 1000
          const speed = rp.strong ? 1.05 : 0.85
          const radius = age * speed
          const dist = Math.hypot((nx - rp.x) * aspect, ny - rp.y)
          const diff = dist - radius
          const band = rp.strong ? 0.12 : 0.095
          if (Math.abs(diff) < band * 2.2) {
            const fade = Math.max(0, 1 - age / 1.85)
            const wave = Math.cos((diff / band) * Math.PI * 0.5)
            const pulse = Math.max(0, wave) * fade * (rp.strong ? 1.2 : 1)
            energy += Math.sin(diff * 34) * fade * 0.7
            ringFlash = Math.max(ringFlash, Math.min(1, pulse))
          }
        }
        return { energy, ringFlash }
      }

      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      const baseFont = `600 13px var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace`
      ctx.font = baseFont

      for (let c = 0; c < cols; c++) {
        const col = streams[c]

        // Advance viscous Matrix liquid droplets smoothly downward (always flows!)
        const viscosityPulse = 0.84 + 0.16 * Math.sin(tSec * 1.9 + col.dripPhase)
        for (let d = 0; d < col.drops.length; d++) {
          const drop = col.drops[d]
          const prevRow = Math.floor(drop.y)
          drop.y += drop.speed * viscosityPulse * dt
          const nextRow = Math.floor(drop.y)

          // Flip glyph right as the viscous droplet head drips into a new row
          if (nextRow !== prevRow && nextRow >= 0 && nextRow < rows) {
            col.glyphs[nextRow] = randomGlyph()
          }

          if (drop.y - drop.trail > rows + 2) {
            col.drops[d] = createDrop(rows, false)
          }
        }

        col.mutateTimer -= dt
        if (col.mutateTimer <= 0) {
          const idx = Math.floor(Math.random() * rows)
          col.glyphs[idx] = randomGlyph()
          col.mutateTimer = 0.07 + Math.random() * 0.2
        }

        const baseX = c * cellW + cellW * 0.5
        const normX = baseX / Math.max(1, width)

        for (let r = 0; r < rows; r++) {
          const baseY = r * cellH + cellH * 0.5
          const normY = baseY / Math.max(1, height)

          // Compute viscous Matrix stream intensity & smooth downward drip offset
          let streamAlpha = 0.045
          let isHead = false
          let dropOffsetY = 0

          for (let d = 0; d < col.drops.length; d++) {
            const drop = col.drops[d]
            const distFromHead = drop.y - r
            if (distFromHead >= -0.35 && distFromHead <= drop.trail) {
              if (distFromHead < 1.15) {
                isHead = true
                streamAlpha = Math.max(streamAlpha, 0.94 * drop.weight)
                // Smooth sub-pixel liquid glide on the dripping head
                dropOffsetY = (drop.y - Math.floor(drop.y)) * cellH * 0.45
              } else {
                const frac = 1 - distFromHead / drop.trail
                const viscousTail = Math.pow(frac, 1.5) * 0.72 * drop.weight
                streamAlpha = Math.max(streamAlpha, 0.07 + viscousTail)
              }
            }
          }

          const { energy: rippleEnergy, ringFlash } =
            ripples.length > 0 ? getRipple(normX, normY) : { energy: 0, ringFlash: 0 }

          // Sample articulated 3D stop-hand cloth heightfield while user presses & holds
          let h = 0
          let nxNorm = 0
          let nyNorm = 0
          let shade = 0
          let rim = 0

          if (pointer.push > 0.01) {
            const dx = (baseX - pointer.x) * invHandScale
            const dy = (baseY - pointer.y) * invHandScale

            if (dx > -1.35 && dx < 1.45 && dy > -1.5 && dy < 1.4) {
              h = sampleStopHandHeight(dx, dy, handPose)
              if (h > 0.005) {
                const hx = sampleStopHandHeight(dx + eps, dy, handPose)
                const hy = sampleStopHandHeight(dx, dy + eps, handPose)
                const dHx = (hx - h) / eps
                const dHy = (hy - h) / eps

                const nz = 0.48
                const len = Math.hypot(-dHx, -dHy, nz) || 1
                nxNorm = -dHx / len
                nyNorm = -dHy / len
                const nzNorm = nz / len

                const diff = Math.max(0, nxNorm * lx + nyNorm * ly + nzNorm * lz)
                rim = Math.pow(1 - Math.max(0, nzNorm), 1.85)
                shade = Math.min(1, diff * 0.85 + rim * 0.55 + h * 0.25)
              }
            }
          }

          const pushH = h * pointer.push

          if (pushH < 0.02 && ringFlash < 0.08 && streamAlpha < 0.06) continue

          // Physically warp vertical ASCII lines around the moving 3D hand + ripple wave
          const warpStrength = 9.0 * pointer.push
          const drawX = baseX + nxNorm * warpStrength * (0.35 + h)
          const drawY = baseY + dropOffsetY + nyNorm * warpStrength * (0.35 + h) - pushH * 4.5 + rippleEnergy * 4.2

          let glyph = col.glyphs[r]
          if (pushH > 0.14) {
            const rampIdx = Math.min(
              DENSITY_RAMP.length - 1,
              Math.max(1, Math.floor((shade * 0.72 + pushH * 0.28) * (DENSITY_RAMP.length - 1))),
            )
            glyph = (c * 31 + r * 17 + Math.floor(now * 0.009)) % 6 === 0 ? col.glyphs[r] : DENSITY_RAMP[rampIdx]
          } else if (ringFlash > 0.42) {
            const rampIdx = Math.min(DENSITY_RAMP.length - 1, Math.floor(ringFlash * (DENSITY_RAMP.length - 1)))
            glyph = DENSITY_RAMP[rampIdx]
          }

          if (pushH > 0.02) {
            const alpha = Math.min(1, streamAlpha * 0.35 + 0.4 + shade * 0.6)
            if (isLight) {
              const rCol = Math.round(165 + shade * 75)
              const gCol = Math.round(62 + shade * 85)
              const bCol = Math.round(28 + rim * 70)
              ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`
            } else {
              const rCol = Math.round(52 + shade * 175 + rim * 30)
              const gCol = Math.round(182 + shade * 73)
              const bCol = Math.round(110 + shade * 120 + rim * 25)
              ctx.fillStyle = `rgba(${Math.min(255, rCol)}, ${Math.min(255, gCol)}, ${Math.min(255, bCol)}, ${alpha.toFixed(3)})`
            }

            if (pushH > 0.32) {
              const size = (13 + pushH * 2.8).toFixed(1)
              ctx.font = `700 ${size}px var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace`
              ctx.fillText(glyph, drawX, drawY)
              ctx.font = baseFont
            } else {
              ctx.fillText(glyph, drawX, drawY)
            }
          } else {
            const combinedAlpha = Math.min(1, streamAlpha + ringFlash * 0.65)
            if (isLight) {
              ctx.fillStyle =
                isHead || ringFlash > 0.45
                  ? `rgba(185, 72, 22, ${Math.min(0.95, combinedAlpha + 0.2).toFixed(3)})`
                  : `rgba(130, 80, 50, ${(combinedAlpha * 0.65).toFixed(3)})`
            } else {
              ctx.fillStyle =
                isHead || ringFlash > 0.45
                  ? `rgba(205, 255, 228, ${Math.min(0.98, combinedAlpha + 0.25).toFixed(3)})`
                  : `rgba(38, 212, 118, ${combinedAlpha.toFixed(3)})`
            }
            ctx.fillText(glyph, drawX, drawY)
          }
        }
      }
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("resize", initGrid)
      window.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
      window.removeEventListener("blur", onPointerUp)
    }
  }, [])

  return (
    <main className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-6 select-none">
      {/* Full-viewport viscous Matrix ASCII rain + press-ripple + articulated 3D stop-hand easter egg */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 h-full w-full select-none pointer-events-none"
      />

      {/* Foreground 404 message — zero clues about the easter egg */}
      <div className="relative z-10 pointer-events-none flex flex-col items-center text-center max-w-lg">
        <div className="dark-card-rim rounded-2xl border border-primary/25 bg-background/75 backdrop-blur-xl backdrop-saturate-180 px-8 py-9 sm:px-12 sm:py-11 shadow-2xl">
          <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.22em] text-primary mb-3">
            // access_blocked
          </p>
          <h1 className="font-mono text-4xl sm:text-6xl font-bold tracking-[-0.03em] text-foreground">
            error 404
          </h1>
          <p className="mt-3 text-base sm:text-lg text-muted-foreground font-mono">
            whoops, can&apos;t go there ;P
          </p>

          <div className="pointer-events-auto mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to elcore.
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <FolderKanban className="h-4 w-4" />
              View Projects
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
