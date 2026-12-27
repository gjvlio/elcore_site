"use client"

import { useEffect, useState } from "react"
import { loadCapyGPT } from "@/lib/capy-gpt"
import { loadCapyNet } from "@/lib/capy-neural"

const MATRIX_CHARS = "01アイウエオカキクケコ#@%$*+=-:."
const BOOT_KEY = "elcore_capy_booted_v1"

function makeMatrixRow(seed: number, cols = 34): string {
  let s = ""
  for (let i = 0; i < cols; i++) {
    s += MATRIX_CHARS[(seed * 7 + i * 13 + ((seed + i) % 5)) % MATRIX_CHARS.length]
  }
  return s
}

export function MatrixBootLoader() {
  const [visible, setVisible] = useState(false)
  const [fading, setFading] = useState(false)
  const [progress, setProgress] = useState(12)
  const [stageText, setStageText] = useState("INITIALIZING LOCAL WEIGHTS...")
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    const alreadyBooted = typeof window !== "undefined" && sessionStorage.getItem(BOOT_KEY) === "1"

    // Always pre-load both tiny self-hosted Int8 binaries (2.83 MB total, 0 external CDNs)
    const bootModels = async () => {
      if (!alreadyBooted) {
        setVisible(true)
        setProgress(22)
        setStageText("MOUNTING CAPY-NET v3 (1.35 MB INT8)...")
      }

      try {
        await loadCapyNet()
        if (cancelled) return
        if (!alreadyBooted) {
          setProgress(58)
          setStageText("MOUNTING CAPY-GPT v1 (1.48 MB LLM)...")
        }
        await loadCapyGPT()
        if (cancelled) return
        if (!alreadyBooted) {
          setProgress(100)
          setStageText("KV-CACHE ONLINE · 0 EXTERNAL API")
          sessionStorage.setItem(BOOT_KEY, "1")
          window.setTimeout(() => {
            if (!cancelled) setFading(true)
          }, 260)
          window.setTimeout(() => {
            if (!cancelled) setVisible(false)
          }, 580)
        }
      } catch {
        // Silent fallback to instant local engine — never block the user!
        if (!cancelled) {
          setVisible(false)
        }
      }
    }

    void bootModels()

    // Safety cap: never block slow mobile connections for more than 3.2s
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        sessionStorage.setItem(BOOT_KEY, "1")
        setFading(true)
        window.setTimeout(() => setVisible(false), 260)
      }
    }, 3200)

    return () => {
      cancelled = true
      window.clearTimeout(safetyTimer)
    }
  }, [])

  useEffect(() => {
    if (!visible) return
    const id = window.setInterval(() => setTick((t) => t + 1), 95)
    return () => window.clearInterval(id)
  }, [visible])

  if (!visible) return null

  const filled = Math.round((progress / 100) * 18)
  const bar = `${"█".repeat(filled)}${"░".repeat(Math.max(0, 18 - filled))}`

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-background/88 dark:bg-[#050c08]/92 backdrop-blur-md transition-opacity duration-300 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="w-[min(92vw,24rem)] rounded-xl border border-primary/45 bg-background/95 dark:bg-[#07130d]/95 p-4 shadow-[0_0_45px_rgba(16,185,129,0.22)] font-mono text-xs">
        <div className="flex items-center justify-between text-[11px] text-primary/90 border-b border-primary/25 pb-2 mb-3">
          <span>╔═ ELCORE // LOCAL LLM BOOT ═╗</span>
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem(BOOT_KEY, "1")
              setVisible(false)
            }}
            className="text-[10px] text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          >
            [skip]
          </button>
        </div>

        {/* Live Matrix ASCII Rain Box */}
        <pre
          aria-hidden="true"
          className="mb-3 overflow-hidden rounded-lg border border-primary/20 bg-black/80 px-2.5 py-2 text-[10px] leading-[1.35] text-emerald-400/80 select-none"
        >
          {`${makeMatrixRow(tick, 34)}\n${makeMatrixRow(tick + 3, 34)}\n${makeMatrixRow(tick + 7, 34)}`}
        </pre>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-foreground/90">
            <span className="truncate pr-2">&gt; {stageText}</span>
            <span className="text-primary font-bold shrink-0">{progress}%</span>
          </div>
          <div className="text-primary tracking-wider text-[11px]">[{bar}]</div>
          <p className="text-[10px] text-muted-foreground pt-1">
            self-hosted int8 weights · 2.83 MB · zero cloud APIs
          </p>
        </div>
      </div>
    </div>
  )
}
