"use client"

import { useEffect, useRef } from "react"

export type CapybaraMood =
  | "sleeping"
  | "awake"
  | "changing"
  | "tuxedo"
  | "smacking"
  | "glitching"
  | "rewinding"
  | "laughing"
  | "returning"
  | "grumpy"

interface CapybaraMascotProps {
  mood: CapybaraMood
  isTalking?: boolean
  angerLevel?: number
  size?: number
  className?: string
}

const GRID = 32

// Crisp 8-bit palette
const C = {
  outline: "#2B1B10",
  fur: "#A67346",
  furLight: "#C79667",
  furDark: "#7D522D",
  snout: "#8C5D36",
  nose: "#3A2212",
  cheek: "#F08CAE",
  eye: "#1A120D",
  eyeGlint: "#FFFFFF",
  // Yuzu orange on head
  yuzu: "#F59E0B",
  yuzuHi: "#FDE047",
  leaf: "#22C55E",
  // Hinoki wooden hot tub
  wood: "#8A5A32",
  woodLight: "#B57D4B",
  woodDark: "#5A371B",
  hoop: "#3F4952",
  // Hot spring water & steam
  water: "#38BDF8",
  waterLight: "#A7F3D0",
  waterDeep: "#0EA5E9",
  steam: "rgba(236, 253, 245, 0.72)",
  steamSoft: "rgba(236, 253, 245, 0.38)",
  zzz: "#A7F3D0",
  zzzDark: "#10B981",
  // Tuxedo outfit
  tux: "#151922",
  tuxHi: "#2B3344",
  shirt: "#F8FAFC",
  bowtie: "#10B981",
  bowtieHi: "#6EE7B7",
  gold: "#FBBF24",
  // FX & Anger
  puff: "#F8FAFC",
  puffMid: "#D1FAE5",
  sparkle: "#FDE047",
  splash: "#7DD3FC",
  anger: "#EF4444",
  angerHi: "#FCA5A5",
  impact: "#FFFFFF",
  glitchCyan: "#22D3EE",
  glitchMagenta: "#F43F5E",
  tear: "#7DD3FC",
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function drawYuzu(ctx: CanvasRenderingContext2D, x: number, y: number) {
  px(ctx, x, y + 1, 4, 3, C.yuzu)
  px(ctx, x + 1, y, 2, 1, C.yuzu)
  px(ctx, x + 1, y + 1, 1, 1, C.yuzuHi)
  px(ctx, x + 2, y - 1, 2, 1, C.leaf)
}

function drawAngerVein(ctx: CanvasRenderingContext2D, x: number, y: number, pulse: boolean) {
  const col = pulse ? C.anger : C.angerHi
  // Classic 8-bit anime anger cross-vein (💢)
  px(ctx, x, y, 1, 2, col)
  px(ctx, x - 1, y + 1, 2, 1, col)
  px(ctx, x + 2, y, 1, 2, col)
  px(ctx, x + 2, y + 1, 2, 1, col)
  px(ctx, x, y + 3, 1, 2, col)
  px(ctx, x - 1, y + 3, 2, 1, col)
  px(ctx, x + 2, y + 3, 1, 2, col)
  px(ctx, x + 2, y + 3, 2, 1, col)
}

function drawCapyHead(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  options: {
    eyesOpen: boolean
    blinking?: boolean
    talking?: boolean
    earLift?: number
    blush?: boolean
    withYuzu?: boolean
    angry?: boolean
    grumpyEyes?: boolean
    laughEyes?: boolean
    glitchEyes?: boolean
  }
) {
  const {
    eyesOpen,
    blinking = false,
    talking = false,
    earLift = 0,
    blush = false,
    withYuzu = true,
    angry = false,
    grumpyEyes = false,
    laughEyes = false,
    glitchEyes = false,
  } = options

  // Ears
  px(ctx, ox + 2, oy - 1 - earLift, 2, 2, C.outline)
  px(ctx, ox + 2, oy - earLift, 1, 1, C.furDark)
  px(ctx, ox + 9, oy - 1 - earLift, 2, 2, C.outline)
  px(ctx, ox + 10, oy - earLift, 1, 1, C.furDark)

  // Head silhouette
  px(ctx, ox + 1, oy, 11, 1, C.outline)
  px(ctx, ox, oy + 1, 13, 6, C.outline)
  px(ctx, ox + 1, oy + 7, 11, 1, C.outline)

  // Main fur fill
  px(ctx, ox + 1, oy + 1, 11, 6, C.fur)
  px(ctx, ox + 2, oy + 1, 7, 1, C.furLight)
  // Chunky rectangular capybara snout
  px(ctx, ox + 7, oy + 3, 5, 4, C.snout)
  px(ctx, ox + 8, oy + 3, 3, 1, C.furLight)

  // Nose
  px(ctx, ox + 10, oy + 4, 2, 2, C.nose)
  px(ctx, ox + 10, oy + 3, 1, 1, C.outline)

  // Mouth
  if (talking) {
    px(ctx, ox + 8, oy + 6, 2, 1, C.outline)
  } else {
    px(ctx, ox + 9, oy + 6, 2, 1, C.furDark)
  }

  // Eyes
  if (glitchEyes) {
    // Glitching X X eyes
    px(ctx, ox + 3, oy + 2, 1, 1, C.glitchCyan)
    px(ctx, ox + 5, oy + 2, 1, 1, C.glitchMagenta)
    px(ctx, ox + 4, oy + 3, 1, 1, C.impact)
    px(ctx, ox + 3, oy + 4, 1, 1, C.glitchMagenta)
    px(ctx, ox + 5, oy + 4, 1, 1, C.glitchCyan)

    px(ctx, ox + 8, oy + 2, 1, 1, C.glitchMagenta)
    px(ctx, ox + 10, oy + 2, 1, 1, C.glitchCyan)
    px(ctx, ox + 9, oy + 3, 1, 1, C.impact)
    px(ctx, ox + 8, oy + 4, 1, 1, C.glitchCyan)
    px(ctx, ox + 10, oy + 4, 1, 1, C.glitchMagenta)
  } else if (laughEyes) {
    // Happy mocking ^ ^ eyes + tiny pixel laugh tear!
    px(ctx, ox + 3, oy + 3, 1, 1, C.eye)
    px(ctx, ox + 4, oy + 2, 1, 1, C.eye)
    px(ctx, ox + 5, oy + 3, 1, 1, C.eye)
    px(ctx, ox + 8, oy + 3, 1, 1, C.eye)
    px(ctx, ox + 9, oy + 2, 1, 1, C.eye)
    px(ctx, ox + 10, oy + 3, 1, 1, C.eye)
    px(ctx, ox + 2, oy + 4, 1, 1, C.tear)
  } else if (grumpyEyes) {
    // Furrowed grumpy eyes (> <)
    px(ctx, ox + 3, oy + 2, 2, 1, C.eye)
    px(ctx, ox + 4, oy + 3, 2, 1, C.eye)
    px(ctx, ox + 9, oy + 2, 2, 1, C.eye)
    px(ctx, ox + 8, oy + 3, 2, 1, C.eye)
  } else if (!eyesOpen || blinking) {
    px(ctx, ox + 3, oy + 3, 3, 1, C.eye)
    px(ctx, ox + 8, oy + 3, 2, 1, C.eye)
  } else {
    px(ctx, ox + 3, oy + 2, 2, 2, C.eye)
    px(ctx, ox + 3, oy + 2, 1, 1, C.eyeGlint)
    px(ctx, ox + 8, oy + 2, 2, 2, C.eye)
    px(ctx, ox + 8, oy + 2, 1, 1, C.eyeGlint)
    // Angry diagonal brows
    if (angry) {
      px(ctx, ox + 3, oy + 1, 2, 1, C.outline)
      px(ctx, ox + 4, oy + 2, 2, 1, C.outline)
      px(ctx, ox + 8, oy + 2, 2, 1, C.outline)
      px(ctx, ox + 9, oy + 1, 2, 1, C.outline)
    }
  }

  if (blush) {
    px(ctx, ox + 2, oy + 5, 2, 1, C.cheek)
    px(ctx, ox + 7, oy + 5, 1, 1, C.cheek)
  }

  if (withYuzu) {
    // Slightly tilted yuzu when angry!
    drawYuzu(ctx, ox + (angry ? 5 : 4), oy - 3)
  }
}

function drawOnsenTub(ctx: CanvasRenderingContext2D, frame: number) {
  px(ctx, 3, 19, 26, 1, C.outline)
  px(ctx, 4, 20, 24, 2, C.woodLight)

  px(ctx, 5, 20, 22, 2, C.water)
  const waveShift = frame % 4 < 2 ? 0 : 1
  px(ctx, 6 + waveShift, 20, 4, 1, C.waterLight)
  px(ctx, 18 - waveShift, 20, 5, 1, C.waterLight)
  px(ctx, 11 + waveShift, 21, 6, 1, C.waterDeep)

  px(ctx, 3, 22, 26, 8, C.outline)
  px(ctx, 4, 22, 24, 7, C.wood)

  for (let x = 7; x <= 25; x += 4) {
    px(ctx, x, 22, 1, 7, C.woodDark)
    px(ctx, x + 1, 22, 1, 7, C.woodLight)
  }

  px(ctx, 4, 22, 24, 1, C.woodLight)
  px(ctx, 4, 24, 24, 1, C.hoop)
  px(ctx, 4, 27, 24, 1, C.hoop)
  px(ctx, 5, 29, 22, 1, C.outline)
}

function drawSteam(ctx: CanvasRenderingContext2D, frame: number, intense = false) {
  const phase = frame % 6
  const wisps = intense
    ? [
        { baseX: 5, offset: 0 },
        { baseX: 11, offset: 2 },
        { baseX: 21, offset: 4 },
        { baseX: 26, offset: 1 },
      ]
    : [
        { baseX: 6, offset: 0 },
        { baseX: 24, offset: 3 },
        { baseX: 20, offset: 1 },
      ]
  for (const w of wisps) {
    const step = (phase + w.offset) % 6
    const y = 17 - step * 2
    const x = w.baseX + (step % 2 === 0 ? 0 : 1)
    if (y >= 3) {
      px(ctx, x, y, 1, 2, step < 3 ? C.steam : C.steamSoft)
    }
  }
}

function drawZzz(ctx: CanvasRenderingContext2D, frame: number) {
  const step = frame % 8
  const y1 = 10 - Math.floor(step / 2)
  const x1 = 22 + Math.floor(step / 3)

  if (step < 6) {
    px(ctx, x1, y1, 3, 1, C.zzz)
    px(ctx, x1 + 1, y1 + 1, 1, 1, C.zzzDark)
    px(ctx, x1, y1 + 2, 3, 1, C.zzz)
  }

  const step2 = (step + 4) % 8
  const y2 = 6 - Math.floor(step2 / 2)
  const x2 = 25 + Math.floor(step2 / 3)
  if (step2 < 6 && y2 >= 1) {
    px(ctx, x2, y2, 4, 1, C.zzz)
    px(ctx, x2 + 2, y2 + 1, 1, 1, C.zzzDark)
    px(ctx, x2 + 1, y2 + 2, 1, 1, C.zzzDark)
    px(ctx, x2, y2 + 3, 4, 1, C.zzz)
  }
}

function drawTuxedoBody(ctx: CanvasRenderingContext2D, ox: number, oy: number, talking: boolean, frame: number) {
  px(ctx, ox + 1, oy, 11, 1, C.outline)
  px(ctx, ox, oy + 1, 13, 10, C.outline)
  px(ctx, ox + 1, oy + 1, 11, 9, C.tux)

  px(ctx, ox + 3, oy + 1, 1, 5, C.tuxHi)
  px(ctx, ox + 9, oy + 1, 1, 5, C.tuxHi)

  px(ctx, ox + 4, oy + 1, 5, 2, C.shirt)
  px(ctx, ox + 5, oy + 3, 3, 3, C.shirt)
  px(ctx, ox + 6, oy + 6, 1, 2, C.shirt)

  px(ctx, ox + 4, oy + 2, 2, 2, C.bowtie)
  px(ctx, ox + 7, oy + 2, 2, 2, C.bowtie)
  px(ctx, ox + 6, oy + 2, 1, 2, C.bowtieHi)

  px(ctx, ox + 9, oy + 5, 2, 1, C.gold)

  const pawLift = talking && frame % 2 === 1 ? 1 : 0
  px(ctx, ox - 1, oy + 4 - pawLift, 2, 3, C.outline)
  px(ctx, ox, oy + 5 - pawLift, 1, 1, C.furLight)
  px(ctx, ox + 12, oy + 4, 2, 3, C.outline)
  px(ctx, ox + 12, oy + 5, 1, 1, C.furLight)

  px(ctx, ox + 2, oy + 11, 3, 2, C.outline)
  px(ctx, ox + 3, oy + 11, 1, 1, C.tuxHi)
  px(ctx, ox + 8, oy + 11, 3, 2, C.outline)
  px(ctx, ox + 9, oy + 11, 1, 1, C.tuxHi)
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  mood: CapybaraMood,
  isTalking: boolean,
  angerLevel: number,
  frame: number
) {
  ctx.clearRect(0, 0, GRID, GRID)

  if (mood === "sleeping") {
    const bob = frame % 6 < 3 ? 0 : 1
    drawSteam(ctx, frame)
    px(ctx, 9, 18 + bob, 13, 3, C.outline)
    px(ctx, 10, 18 + bob, 11, 3, C.fur)
    drawCapyHead(ctx, 9, 11 + bob, { eyesOpen: false, blush: true, withYuzu: true })
    drawOnsenTub(ctx, frame)
    drawZzz(ctx, frame)
    return
  }

  if (mood === "grumpy") {
    const jitter = frame % 2 === 0 ? 0 : 1
    drawSteam(ctx, frame, true)
    px(ctx, 9, 18, 13, 3, C.outline)
    px(ctx, 10, 18, 11, 3, C.fur)
    drawCapyHead(ctx, 9 + (jitter ? 0 : 0), 11, {
      eyesOpen: false,
      grumpyEyes: true,
      blush: false,
      withYuzu: true,
    })
    drawOnsenTub(ctx, frame)
    drawAngerVein(ctx, 23, 6, frame % 2 === 0)
    return
  }

  if (mood === "awake") {
    const bob = frame % 8 < 4 ? 0 : 1
    drawSteam(ctx, frame)
    px(ctx, 9, 17 + bob, 13, 4, C.outline)
    px(ctx, 10, 17 + bob, 11, 4, C.fur)
    drawCapyHead(ctx, 9, 10 + bob, {
      eyesOpen: true,
      blinking: frame % 16 === 0,
      earLift: 1,
      blush: true,
      withYuzu: true,
    })
    drawOnsenTub(ctx, frame)

    if (frame < 10 || frame % 12 < 5) {
      px(ctx, 25, 6, 2, 4, C.gold)
      px(ctx, 25, 11, 2, 1, C.gold)
    }
    return
  }

  if (mood === "changing") {
    const step = Math.min(frame, 6)
    if (step < 3) {
      const hopY = step === 0 ? 8 : step === 1 ? 4 : 5
      drawOnsenTub(ctx, frame)
      px(ctx, 5 - step, 17 - step, 2, 2, C.splash)
      px(ctx, 25 + step, 16 - step, 2, 2, C.splash)
      px(ctx, 14, 18 - step, 2, 1, C.waterLight)
      px(ctx, 10, hopY + 7, 11, 5, C.outline)
      px(ctx, 11, hopY + 8, 9, 3, C.fur)
      drawCapyHead(ctx, 9, hopY, { eyesOpen: true, earLift: 1, withYuzu: true })
    } else if (step < 5) {
      const r = step === 3 ? 6 : 8
      px(ctx, 16 - r, 16 - r, r * 2, r * 2, C.puffMid)
      px(ctx, 16 - r + 2, 16 - r + 2, (r - 2) * 2, (r - 2) * 2, C.puff)
      px(ctx, 5, 7, 2, 2, C.sparkle)
      px(ctx, 25, 8, 2, 2, C.sparkle)
      px(ctx, 6, 23, 2, 2, C.bowtieHi)
      px(ctx, 24, 22, 2, 2, C.bowtieHi)
    } else {
      drawTuxedoBody(ctx, 9, 17, false, frame)
      drawCapyHead(ctx, 9, 9, { eyesOpen: true, earLift: 1, withYuzu: true })
      px(ctx, 4, 10, 2, 2, C.sparkle)
      px(ctx, 26, 12, 2, 2, C.sparkle)
      px(ctx, 24, 6, 1, 1, C.bowtieHi)
    }
    return
  }

  if (mood === "smacking") {
    const step = frame % 6
    const lungeX = step >= 2 && step <= 4 ? -3 : 0
    drawTuxedoBody(ctx, 9 + lungeX, 17, false, frame)
    drawCapyHead(ctx, 9 + lungeX, 9, {
      eyesOpen: true,
      angry: true,
      earLift: 1,
      withYuzu: step < 2, // Yuzu flies off from the sheer force of the smack!
    })
    drawAngerVein(ctx, 23 + lungeX, 5, step % 2 === 0)

    if (step < 2) {
      // Wind-up paw raised back
      px(ctx, 21, 12, 4, 4, C.outline)
      px(ctx, 22, 13, 2, 2, C.furLight)
    } else {
      // BIG 8-BIT FORWARD PAW SLAP + impact starburst!
      px(ctx, 2, 12, 7, 5, C.outline)
      px(ctx, 3, 13, 5, 3, C.fur)
      px(ctx, 3, 13, 2, 2, C.furLight)
      // Impact starburst lines
      px(ctx, 1, 9, 2, 2, C.sparkle)
      px(ctx, 5, 7, 2, 2, C.impact)
      px(ctx, 1, 18, 2, 2, C.anger)
      px(ctx, 0, 13, 2, 2, C.impact)
      // Flying yuzu!
      drawYuzu(ctx, Math.min(27, 16 + step * 3), Math.max(1, 5 - step))
    }
    return
  }

  if (mood === "glitching") {
    const shift = frame % 2 === 0 ? -2 : 2
    drawTuxedoBody(ctx, 9 + (frame % 3 === 0 ? 1 : 0), 17, false, frame)
    drawCapyHead(ctx, 9 + shift, 9, {
      eyesOpen: true,
      glitchEyes: true,
      earLift: 1,
      withYuzu: frame % 3 !== 0,
    })
    // Horizontal neon void-glitch scanline slices & dissolving static pixels
    const sliceY1 = 6 + ((frame * 5) % 18)
    const sliceY2 = 12 + ((frame * 7) % 14)
    px(ctx, 4, sliceY1, 24, 2, C.glitchCyan)
    px(ctx, 6, sliceY2, 20, 1, C.glitchMagenta)
    px(ctx, 2 + ((frame * 3) % 8), 4 + (frame % 6), 2, 2, C.glitchCyan)
    px(ctx, 22 + (frame % 6), 8 + ((frame * 2) % 10), 2, 2, C.glitchMagenta)
    px(ctx, 8 + ((frame * 4) % 14), 2, 2, 1, C.impact)
    return
  }

  if (mood === "rewinding") {
    const jitter = frame % 2 === 0 ? -1 : 1
    drawTuxedoBody(ctx, 9, 17, false, frame)
    drawCapyHead(ctx, 9 + jitter, 9, {
      eyesOpen: true,
      earLift: 1,
      withYuzu: true,
    })
    // Cyan rewind scanlines & << chevrons
    px(ctx, 3, 10 + (frame % 3) * 5, 26, 1, C.glitchCyan)
    px(ctx, 3, 5, 2, 1, C.glitchCyan)
    px(ctx, 2, 6, 2, 1, C.glitchCyan)
    px(ctx, 3, 7, 2, 1, C.glitchCyan)
    px(ctx, 7, 5, 2, 1, C.glitchCyan)
    px(ctx, 6, 6, 2, 1, C.glitchCyan)
    px(ctx, 7, 7, 2, 1, C.glitchCyan)
    return
  }

  if (mood === "laughing") {
    const bounce = frame % 2 === 0 ? 0 : -2
    drawTuxedoBody(ctx, 9, 17 + bounce, true, frame)
    drawCapyHead(ctx, 9, 9 + bounce, {
      eyesOpen: true,
      laughEyes: true,
      talking: frame % 2 === 0,
      blush: true,
      earLift: frame % 2 === 0 ? 1 : 0,
      withYuzu: true,
    })
    // Floating pixel laugh sparks!
    const hiY = 3 + (frame % 3)
    px(ctx, 24, hiY, 2, 1, C.sparkle)
    px(ctx, 25, hiY + 2, 1, 2, C.bowtieHi)
    px(ctx, 4, hiY + 1, 2, 1, C.sparkle)
    return
  }

  if (mood === "returning") {
    const step = Math.min(frame, 4)
    const dropY = 6 + step * 2
    drawOnsenTub(ctx, frame)
    if (step >= 2) {
      px(ctx, 5, 17, 2, 2, C.splash)
      px(ctx, 25, 17, 2, 2, C.splash)
    }
    drawCapyHead(ctx, 9, Math.min(dropY, 11), {
      eyesOpen: step < 2,
      grumpyEyes: angerLevel >= 4,
      blush: angerLevel < 4,
      withYuzu: true,
    })
    return
  }

  // Default: "tuxedo" butler mode
  const rageShake = angerLevel >= 4 && frame % 2 === 0 ? 1 : 0
  const breathe = angerLevel >= 3 ? 0 : frame % 12 < 6 ? 0 : 1
  const talkingTick = isTalking && frame % 2 === 1
  const blinking = !isTalking && angerLevel < 3 && frame % 22 === 0

  drawTuxedoBody(ctx, 9 + rageShake, 17 + breathe, isTalking, frame)
  drawCapyHead(ctx, 9 + rageShake, 9 + breathe, {
    eyesOpen: true,
    blinking,
    talking: talkingTick,
    earLift: isTalking && frame % 4 < 2 ? 1 : angerLevel >= 3 ? 1 : 0,
    withYuzu: true,
    angry: angerLevel >= 2,
  })

  if (angerLevel >= 3) {
    drawAngerVein(ctx, 23 + rageShake, 5, frame % 2 === 0)
  }
}

export function CapybaraMascot({
  mood,
  isTalking = false,
  angerLevel = 0,
  size = 92,
  className = "",
}: CapybaraMascotProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.imageSmoothingEnabled = false

    let frame = 0
    drawScene(ctx, mood, isTalking, angerLevel, frame)

    const intervalMs =
      mood === "glitching"
        ? 75
        : mood === "rewinding"
          ? 85
          : mood === "laughing"
            ? 110
            : mood === "smacking"
              ? 90
              : mood === "changing" || mood === "returning"
                ? 95
                : angerLevel >= 4 || mood === "grumpy"
                  ? 125
                  : isTalking
                    ? 130
                    : 210

    const timer = window.setInterval(() => {
      if (document.hidden) return
      frame += 1
      drawScene(ctx, mood, isTalking, angerLevel, frame)
    }, intervalMs)

    return () => window.clearInterval(timer)
  }, [mood, isTalking, angerLevel])

  return (
    <canvas
      ref={canvasRef}
      width={GRID}
      height={GRID}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        imageRendering: "pixelated",
      }}
      className={`block select-none pointer-events-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.38)] ${className}`}
    />
  )
}
