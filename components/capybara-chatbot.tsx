"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { ArrowUpRight, CornerDownLeft, Info, Volume2, X } from "lucide-react"
import { CapybaraMascot, type CapybaraMood } from "@/components/capybara-mascot"
import { askCapy, getActiveEngineLabel, type CapyAction, type CapyReply, type LocalLLMHistoryTurn } from "@/lib/capy-engine"
import { QUICK_PROMPTS } from "@/lib/capy-knowledge"
import { projects } from "@/lib/projects"

interface ChatMessage {
  id: string
  role: "capy" | "user"
  text: string
  links?: CapyReply["links"]
  neural?: CapyReply["neural"]
  llm?: CapyReply["llm"]
  showPronounce?: boolean
  isSmack?: boolean
  isGlitch?: boolean
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome",
    role: "capy",
    text: `*hops out of the hot tub & fixes bow tie*\n\nHey! I'm Capy. Ask me anything about Geuel — his ${projects.length} projects, hobbies, internship, or how to reach him. You can also tap any question below to jump right in!`,
  },
]

const MAX_STRIKES = 5

export function CapybaraChatbot() {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()

  const [mood, setMood] = useState<CapybaraMood>("sleeping")
  const [isOpen, setIsOpen] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isTalking, setIsTalking] = useState(false)
  const [strikes, setStrikes] = useState(0)
  const [lastProjectSlug, setLastProjectSlug] = useState<string | null>(null)
  const [lastTopic, setLastTopic] = useState<string | null>(null)
  const [lastMentionedSlugs, setLastMentionedSlugs] = useState<string[]>([])
  const [isSmacking, setIsSmacking] = useState(false)
  const [exploitPhase, setExploitPhase] = useState<"idle" | "glitching" | "rewinding" | "laughing">("idle")
  const [grumpyHint, setGrumpyHint] = useState<string | null>(null)
  const [showDevStats, setShowDevStats] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>(QUICK_PROMPTS)
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES)

  const transitionTimerRef = useRef<number | null>(null)
  const talkTimerRef = useRef<number | null>(null)
  const cooldownTimerRef = useRef<number | null>(null)
  const scrollEndRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current)
      if (talkTimerRef.current) window.clearTimeout(talkTimerRef.current)
      if (cooldownTimerRef.current) window.clearTimeout(cooldownTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
    }
  }, [messages, isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isOpen])

  const clearTransitionTimer = () => {
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current)
      transitionTimerRef.current = null
    }
  }

  const speakName = () => {
    if (typeof window === "undefined") return
    try {
      const audio = new Audio("/geuel.mp3")
      void audio.play().catch(() => undefined)
    } catch {
      // Ignore playback errors on restricted browsers
    }
  }

  const runSiteAction = (action: CapyAction) => {
    if (action.type === "pronounce-name") {
      speakName()
      return
    }
    if (action.type === "set-theme") {
      if (action.theme === "toggle") {
        setTheme(resolvedTheme === "dark" ? "light" : "dark")
      } else {
        setTheme(action.theme)
      }
      return
    }
    if (action.type === "copy-email") {
      void navigator.clipboard?.writeText("gjrvlio.dev@gmail.com")
      return
    }
    if (action.type === "open-resume") {
      window.open("/RIVERA_Resume.pdf", "_blank", "noopener,noreferrer")
      return
    }
    if (action.type === "navigate") {
      router.push(action.href)
    }
  }

  const handleOpen = () => {
    if (isOpen || mood === "changing" || mood === "smacking" || exploitPhase !== "idle") return

    // Still cooling off in the onsen after smacking the user!
    if (mood === "grumpy") {
      setGrumpyHint("still cooling off. leave me alone.")
      return
    }

    clearTransitionTimer()
    setMood("changing")
    transitionTimerRef.current = window.setTimeout(() => {
      setMood("tuxedo")
      setIsOpen(true)
      window.setTimeout(() => inputRef.current?.focus(), 80)
    }, 640)
  }

  const handleClose = () => {
    if (!isOpen) return
    clearTransitionTimer()
    setIsOpen(false)
    setIsTalking(false)
    setMood("returning")
    transitionTimerRef.current = window.setTimeout(() => {
      setMood(isHovered ? "awake" : "sleeping")
    }, 440)
  }

  const triggerSmackAndRageQuit = () => {
    clearTransitionTimer()
    setIsSmacking(true)
    setMood("smacking")

    // Let the user witness the paw slap + screen shake + savage line, then slam chat shut!
    transitionTimerRef.current = window.setTimeout(() => {
      setIsSmacking(false)
      setIsOpen(false)
      setIsTalking(false)
      setMood("returning")

      transitionTimerRef.current = window.setTimeout(() => {
        setMood("grumpy")
        setGrumpyHint("don't touch me. i'm soaking.")

        // 8-second grumpy onsen cooldown before forgiving and drifting back to sleep
        if (cooldownTimerRef.current) window.clearTimeout(cooldownTimerRef.current)
        cooldownTimerRef.current = window.setTimeout(() => {
          setStrikes(0)
          setGrumpyHint(null)
          setMood("sleeping")
        }, 8000)
      }, 430)
    }, 1150)
  }

  const handleToggle = () => {
    if (isOpen) {
      handleClose()
    } else {
      handleOpen()
    }
  }

  const handlePointerEnter = () => {
    setIsHovered(true)
    if (!isOpen && mood === "sleeping") {
      setMood("awake")
    }
  }

  const handlePointerLeave = () => {
    setIsHovered(false)
    if (!isOpen && mood === "awake") {
      setMood("sleeping")
    }
  }

  const triggerExploitFakeOut = (
    fakeError: string,
    mockText: string,
    nextSuggestions?: string[],
    neural?: CapyReply["neural"]
  ) => {
    clearTransitionTimer()
    const glitchId = `glitch-${Date.now()}`

    // Act 1: Fake breach + Capy glitches & levitates into the void!
    setExploitPhase("glitching")
    setMood("glitching")
    setMessages((prev) => [
      ...prev,
      { id: glitchId, role: "capy", text: fakeError, isGlitch: true },
    ])

    // Act 2: Reverse the animation (<< REWIND <<)
    transitionTimerRef.current = window.setTimeout(() => {
      setExploitPhase("rewinding")
      setMood("rewinding")

      // Act 3: Land back in tuxedo, laugh & mock the prompter!
      transitionTimerRef.current = window.setTimeout(() => {
        setExploitPhase("laughing")
        setMood("laughing")
        setIsTalking(false)
        if (nextSuggestions?.length) setSuggestions(nextSuggestions)
        setMessages((prev) =>
          prev.map((m) => (m.id === glitchId ? { ...m, text: mockText, isGlitch: false, neural } : m))
        )

        transitionTimerRef.current = window.setTimeout(() => {
          setExploitPhase("idle")
          setMood("tuxedo")
        }, 2300)
      }, 650)
    }, 1400)
  }

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim()
    if (!trimmed || isSmacking || exploitPhase !== "idle") return

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setIsTalking(true)

    const history: LocalLLMHistoryTurn[] = messages
      .filter((m) => !m.isGlitch && !m.isSmack)
      .slice(-4)
      .map((m) => ({
        role: m.role === "user" ? "user" : "assistant",
        content: m.text,
      }))

    const reply = await askCapy(trimmed, {
      strikes,
      lastProjectSlug,
      lastTopic,
      lastMentionedSlugs,
      history,
    })

    if (talkTimerRef.current) window.clearTimeout(talkTimerRef.current)
    talkTimerRef.current = window.setTimeout(() => {
      if (reply.exploitMock) {
        triggerExploitFakeOut(
          reply.exploitMock.fakeError,
          reply.exploitMock.mockText,
          reply.suggestions,
          reply.neural
        )
        return
      }

      setStrikes(reply.nextStrikes)
      setLastProjectSlug(reply.lastProjectSlug)
      if (reply.lastTopic !== undefined) setLastTopic(reply.lastTopic)
      if (reply.lastMentionedSlugs !== undefined) setLastMentionedSlugs(reply.lastMentionedSlugs)
      if (reply.suggestions?.length) {
        setSuggestions(reply.suggestions)
      }

      if (reply.action) {
        runSiteAction(reply.action)
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: "capy",
          text: reply.text,
          links: reply.links,
          neural: reply.neural,
          llm: reply.llm,
          showPronounce: reply.action?.type === "pronounce-name",
          isSmack: reply.smack,
        },
      ])

      if (reply.smack) {
        triggerSmackAndRageQuit()
        return
      }

      talkTimerRef.current = window.setTimeout(() => {
        setIsTalking(false)
      }, 750)
    }, 180)
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void submitQuestion(input)
  }

  const zenRemaining = Math.max(0, MAX_STRIKES - strikes)
  const zenTone =
    strikes >= 4
      ? "text-destructive"
      : strikes >= 2
        ? "text-amber-400"
        : "text-primary"

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end pointer-events-none">
      {/* Chatbox Drawer (retro NPC / terminal feel — zero AI-slop sparkles) */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Capy portfolio dialogue"
          className={`pointer-events-auto mb-2 w-[min(calc(100vw-1.5rem),23.5rem)] max-h-[min(72dvh,33rem)] flex flex-col overflow-hidden rounded-2xl border bg-background/92 dark:bg-card/92 backdrop-blur-xl backdrop-saturate-180 shadow-[0_20px_50px_rgba(0,0,0,0.45)] dark-card-rim ${exploitPhase === "glitching"
            ? "border-cyan-400/80 capy-panel-glitch"
            : isSmacking
              ? "border-destructive/80 capy-smack-shake"
              : strikes >= 3
                ? "border-destructive/45"
                : "border-primary/30 blur-slide-in"
            }`}
        >
          {/* Header — UI/UX Pro Max clean hierarchy (zero jargon unless user toggles dev stats) */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border/70 bg-muted/35">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`inline-block h-2 w-2 rounded-full ${strikes >= 3 ? "bg-destructive animate-ping" : "bg-primary"}`}
                />
                <h2 className="text-sm font-bold tracking-tight text-foreground truncate">
                  Capy
                </h2>
                <span className="text-[11px] font-mono text-muted-foreground">· Onsen Butler</span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
                <span>{showDevStats ? getActiveEngineLabel() : "Local AI · Online"}</span>
                <span aria-hidden="true" className="text-border">|</span>
                <span
                  className={`inline-flex items-center gap-1 ${zenTone}`}
                  title="Capy's patience for off-topic questions"
                >
                  <span>ZEN</span>
                  <span className="inline-flex gap-0.5" aria-label={`${zenRemaining} of ${MAX_STRIKES} patience remaining`}>
                    {Array.from({ length: MAX_STRIKES }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`inline-block h-1.5 w-2 rounded-[1px] transition-colors ${idx < zenRemaining
                          ? strikes >= 4
                            ? "bg-destructive"
                            : strikes >= 2
                              ? "bg-amber-400"
                              : "bg-primary"
                          : "bg-border/70"
                          }`}
                      />
                    ))}
                  </span>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowDevStats((v) => !v)}
                aria-pressed={showDevStats}
                aria-label="Toggle local AI model telemetry"
                title="Show/hide local AI model stats"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  showDevStats
                    ? "text-primary bg-primary/15"
                    : "text-muted-foreground hover:text-foreground hover:bg-primary/10"
                }`}
              >
                <Info aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close chat and let Capy return to his hot tub"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-colors cursor-pointer"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 text-xs sm:text-[13px]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[89%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : msg.isGlitch
                      ? "bg-black/90 text-cyan-300 border border-rose-500/70 font-mono text-[11px] tracking-tight rounded-bl-sm"
                      : msg.isSmack
                        ? "bg-destructive/15 text-destructive border border-destructive/50 font-mono font-semibold rounded-bl-sm"
                        : "bg-muted/75 dark:bg-muted/50 text-foreground border border-border/60 rounded-bl-sm"
                    }`}
                >
                  {msg.text}
                </div>

                {showDevStats &&
                  (msg.llm && !msg.isGlitch ? (
                    <span className="mt-1 px-1 text-[10px] font-mono text-primary/80">
                      capy-gpt-v1 · {msg.llm.tokensPerSec.toFixed(0)} tok/s · ppl {msg.llm.perplexity ?? 1.03} ·{" "}
                      {msg.llm.latencyMs.toFixed(0)}ms
                    </span>
                  ) : (
                    msg.neural &&
                    !msg.isGlitch && (
                      <span className="mt-1 px-1 text-[10px] font-mono text-muted-foreground/75">
                        capy-net · {msg.neural.intent} ({(msg.neural.confidence * 100).toFixed(0)}%) ·{" "}
                        {msg.neural.latencyMs.toFixed(1)}ms
                      </span>
                    )
                  ))}

                {msg.showPronounce && (
                  <button
                    type="button"
                    onClick={speakName}
                    className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-primary/45 bg-primary/15 hover:bg-primary/25 px-3 py-1 text-[11px] font-mono text-primary transition-colors cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Hear &ldquo;Gewel&rdquo;</span>
                  </button>
                )}

                {msg.links && msg.links.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[92%]">
                    {msg.links.map((link) =>
                      link.external ? (
                        <a
                          key={link.href}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 text-[11px] font-mono text-primary hover:bg-primary/20 transition-colors"
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      ) : (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 text-[11px] font-mono text-primary hover:bg-primary/20 transition-colors"
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}

            {isTalking && !isSmacking && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-muted/60 border border-border/60 px-3 py-1.5 text-[11px] font-mono text-muted-foreground">
                  ...
                </div>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Dynamic follow-up question tags (wrap cleanly in 2 compact rows — zero awkward clipping!) */}
          <div className="px-3.5 py-2.5 border-t border-border/60 bg-muted/20">
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground mb-1.5">
              Try asking next
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.slice(0, 4).map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={exploitPhase !== "idle" || isSmacking}
                  onClick={() => void submitQuestion(q)}
                  className="rounded-lg border border-border/80 bg-background/80 hover:border-primary/50 hover:bg-primary/10 hover:text-primary px-2.5 py-1.5 text-[11px] font-medium text-foreground/85 transition-colors cursor-pointer disabled:opacity-40"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input bar */}
          <form onSubmit={handleFormSubmit} className="p-2.5 border-t border-border/70 flex items-center gap-2 bg-background/70">
            <input
              ref={inputRef}
              type="text"
              maxLength={280}
              value={input}
              disabled={isSmacking || exploitPhase !== "idle"}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about Geuel..."
              aria-label="Talk to Capy"
              className="flex-1 min-w-0 min-h-10 rounded-xl border border-border/80 bg-background/90 px-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:border-primary/60 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSmacking || exploitPhase !== "idle"}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-40 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <CornerDownLeft aria-hidden="true" className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating 3-act Exploit Prank badges */}
      {exploitPhase === "glitching" && (
        <div
          aria-hidden="true"
          className="mb-1 mr-2 rounded-md border border-rose-500 bg-black/90 px-2 py-0.5 text-[11px] font-mono font-bold tracking-widest text-cyan-300 shadow-lg"
        >
          ERR 0xDEAD
        </div>
      )}
      {exploitPhase === "rewinding" && (
        <div
          aria-hidden="true"
          className="mb-1 mr-2 rounded-md border border-cyan-400 bg-black/90 px-2 py-0.5 text-[11px] font-mono font-bold tracking-widest text-cyan-300 shadow-lg"
        >
          &lt;&lt; REWIND &lt;&lt;
        </div>
      )}
      {exploitPhase === "laughing" && (
        <div
          aria-hidden="true"
          className="mb-1 mr-2 rounded-md border border-primary bg-primary px-2 py-0.5 text-[11px] font-mono font-extrabold tracking-widest text-primary-foreground shadow-lg animate-bounce"
        >
          HA HA HA!!
        </div>
      )}

      {/* Floating SMACK! badge during strike 5 */}
      {isSmacking && (
        <div
          aria-hidden="true"
          className="mb-1 mr-2 rounded-md border border-destructive bg-destructive px-2 py-0.5 text-xs font-mono font-extrabold tracking-widest text-destructive-foreground shadow-lg animate-bounce"
        >
          SMACK!!
        </div>
      )}

      {/* Grumpy cooldown speech bubble */}
      {!isOpen && mood === "grumpy" && grumpyHint && (
        <div
          aria-hidden="true"
          className="mb-1 mr-1 rounded-full border border-destructive/50 bg-background/90 dark:bg-card/95 px-2.5 py-1 text-[11px] font-mono text-destructive shadow-md backdrop-blur-md"
        >
          {grumpyHint}
        </div>
      )}

      {/* Wake-up hover bubble (only when awake in tub) */}
      {!isOpen && mood === "awake" && (
        <div
          aria-hidden="true"
          className="mb-1 mr-1 rounded-full border border-primary/35 bg-background/85 dark:bg-card/90 px-2.5 py-1 text-[11px] font-mono text-foreground shadow-md backdrop-blur-md blur-slide-in"
        >
          ...you need Geuel&apos;s portfolio?
        </div>
      )}

      {/* Transparent-background 8-bit Capybara living directly on the corner */}
      <button
        type="button"
        onClick={handleToggle}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        aria-label={
          mood === "grumpy"
            ? "Capy is cooling off in his hot tub"
            : isOpen
              ? "Close Capy dialogue"
              : "Wake up Capy"
        }
        aria-expanded={isOpen}
        className={`pointer-events-auto relative bg-transparent border-0 p-0 m-0 outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-primary/70 rounded-xl transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 ${exploitPhase === "glitching"
          ? "capy-void-glitch"
          : exploitPhase === "rewinding"
            ? "capy-void-rewind"
            : ""
          }`}
      >
        <CapybaraMascot mood={mood} isTalking={isTalking} angerLevel={strikes} size={92} />
      </button>
    </div>
  )
}
