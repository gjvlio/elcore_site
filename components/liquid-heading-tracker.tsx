"use client"

import { useEffect } from "react"

/**
 * Smooth, spring-damped liquid color sheen for `.heading-gradient-hover` display titles.
 * Updates `el.style.backgroundImage` directly on rAF while hovering/settling so
 * Chromium's `background-clip: text` layer always repaints smoothly (0% idle CPU/GPU).
 */
export function LiquidHeadingTracker() {
  useEffect(() => {
    let activeEl: HTMLElement | null = null
    let hovering = false
    let targetX = 0
    let targetY = 0
    let curX = 0
    let curY = 0
    let curR = 0
    let curAlpha = 0
    let rafId = 0

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const applyLiquidGradient = (el: HTMLElement, x: number, y: number, r: number, a: number) => {
      const isDark = document.documentElement.classList.contains("dark")
      const px = `${x.toFixed(1)}px`
      const py = `${y.toFixed(1)}px`
      const rad = `${r.toFixed(1)}px`

      if (isDark) {
        el.style.backgroundImage =
          `radial-gradient(circle ${rad} at ${px} ${py}, ` +
          `rgba(167, 243, 208, ${(0.95 * a).toFixed(3)}) 0%, ` +
          `rgba(251, 191, 36, ${(0.72 * a).toFixed(3)}) 42%, ` +
          `rgba(52, 211, 153, ${(0.32 * a).toFixed(3)}) 74%, ` +
          `transparent 100%), ` +
          `linear-gradient(105deg, var(--primary) 0%, var(--secondary) 52%, var(--accent) 100%)`
      } else {
        el.style.backgroundImage =
          `radial-gradient(circle ${rad} at ${px} ${py}, ` +
          `rgba(253, 224, 71, ${(0.95 * a).toFixed(3)}) 0%, ` +
          `rgba(244, 63, 94, ${(0.75 * a).toFixed(3)}) 42%, ` +
          `rgba(234, 88, 12, ${(0.32 * a).toFixed(3)}) 74%, ` +
          `transparent 100%), ` +
          `linear-gradient(105deg, var(--primary) 0%, var(--secondary) 52%, var(--accent) 100%)`
      }
    }

    const resetEl = (el: HTMLElement) => {
      el.style.backgroundImage = ""
    }

    const tick = () => {
      if (!activeEl) {
        stopLoop()
        return
      }

      const targetR = hovering ? 220 : 0
      const targetAlpha = hovering ? 1 : 0

      curX += (targetX - curX) * 0.14
      curY += (targetY - curY) * 0.14
      curR += (targetR - curR) * 0.09
      curAlpha += (targetAlpha - curAlpha) * 0.1

      applyLiquidGradient(activeEl, curX, curY, curR, curAlpha)

      if (!hovering && curAlpha < 0.01 && curR < 1.5) {
        resetEl(activeEl)
        activeEl = null
        stopLoop()
        return
      }

      rafId = requestAnimationFrame(tick)
    }

    const ensureLoop = () => {
      if (!rafId) rafId = requestAnimationFrame(tick)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const target = (e.target as HTMLElement | null)?.closest?.(".heading-gradient-hover") as HTMLElement | null

      if (!target) {
        hovering = false
        return
      }

      const rect = target.getBoundingClientRect()
      const nx = e.clientX - rect.left
      const ny = e.clientY - rect.top

      if (activeEl !== target) {
        if (activeEl) resetEl(activeEl)
        activeEl = target
        curX = nx
        curY = ny
        curR = 0
        curAlpha = 0
      }

      targetX = nx
      targetY = ny
      hovering = true
      ensureLoop()
    }

    const onLeave = () => {
      hovering = false
    }

    document.addEventListener("pointermove", onPointerMove, { passive: true })
    document.addEventListener("mouseleave", onLeave)
    return () => {
      document.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("mouseleave", onLeave)
      stopLoop()
    }
  }, [])

  return null
}
