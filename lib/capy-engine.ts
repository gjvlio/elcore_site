import { PORTFOLIO_KNOWLEDGE, QUICK_PROMPTS, type KnowledgeDoc } from "./capy-knowledge"
import { generateCapyGPT, getCapyGPTInfo, isCapyGPTLoaded } from "./capy-gpt"
import { getCapyNetInfo, predictCapyNet, type NeuralPrediction } from "./capy-neural"
import { getProject, projects, type Project } from "./projects"

export type CapyAction =
  | { type: "set-theme"; theme: "dark" | "light" | "toggle" }
  | { type: "copy-email" }
  | { type: "navigate"; href: string }
  | { type: "open-resume" }
  | { type: "pronounce-name" }

export interface LocalLLMHistoryTurn {
  role: "user" | "assistant"
  content: string
}

export interface CapySessionState {
  strikes: number
  lastProjectSlug: string | null
  lastTopic?: string | null
  lastMentionedSlugs?: string[]
  history?: LocalLLMHistoryTurn[]
}

export interface CapyReply {
  text: string
  links?: Array<{ label: string; href: string; external?: boolean }>
  suggestions?: string[]
  source: "local-bm25" | "local-neural" | "local-onnx"
  matchedTopic?: string
  neural?: Pick<NeuralPrediction, "intent" | "confidence" | "topTopic" | "latencyMs">
  llm?: { tokensPerSec: number; latencyMs: number; device: string; perplexity?: number; tokenCount?: number }
  action?: CapyAction
  nextStrikes: number
  smack?: boolean
  exploitMock?: {
    fakeError: string
    mockText: string
  }
  lastProjectSlug: string | null
  lastTopic?: string | null
  lastMentionedSlugs?: string[]
}

/**
 * Pluggable interface for Stage 2's in-browser generative SLM (SmolLM2-360M-Instruct).
 */
export interface LocalLLMRuntime {
  id: string
  isReady: () => boolean
  generate: (
    question: string,
    groundedContext: string,
    history: LocalLLMHistoryTurn[]
  ) => Promise<{ text: string; tokensPerSec: number; latencyMs: number; device: string }>
}

let registeredRuntime: LocalLLMRuntime | null = null

export function registerLocalLLMRuntime(runtime: LocalLLMRuntime | null) {
  registeredRuntime = runtime
}

async function tryStage2Generate(
  question: string,
  groundedContext: string,
  history: LocalLLMHistoryTurn[]
): Promise<{ text: string; tokensPerSec: number; latencyMs: number; device: string } | null> {
  if (!registeredRuntime?.isReady()) return null
  try {
    const out = await registeredRuntime.generate(question, groundedContext, history)
    if (out.text.trim()) return out
  } catch {
    // Fall back cleanly to deterministic grounded answer
  }
  return null
}

export function getActiveEngineLabel(): string {
  const gpt = getCapyGPTInfo()
  if (gpt) {
    return `${gpt.name} · ${(gpt.params / 1_000_000).toFixed(2)}M LLM · PPL ${gpt.valPerplexity}`
  }
  const net = getCapyNetInfo()
  if (net) {
    const label = net.params >= 1_000_000 ? `${(net.params / 1_000_000).toFixed(2)}M` : `${Math.round(net.params / 1000)}K`
    return `${net.name} · ${label} PYTORCH`
  }
  return "LOCAL ENGINE · 0 API"
}

function tryCapyGPT(topic: string, question: string) {
  if (!isCapyGPTLoaded()) return null
  try {
    const gen = generateCapyGPT(topic, question)
    if (gen && gen.text.length > 18) return gen
  } catch {
    // Fall back cleanly to grounded deterministic text
  }
  return null
}

let lastRequestAt = 0
const MAX_INPUT_CHARS = 280

/**
 * Normalizes messy human texting, SMS shorthand, and broken grammar before NLU/BM25
 * (e.g. "whos hes fav proj rn abt ai?" -> "who is he is favorite project right now about ai?").
 */
const SLANG_MAP: Record<string, string> = {
  u: "you",
  ur: "your",
  r: "are",
  abt: "about",
  bout: "about",
  b4: "before",
  bc: "because",
  cuz: "because",
  cos: "because",
  fav: "favorite",
  fave: "favorite",
  proj: "project",
  projs: "projects",
  exp: "experience",
  internshp: "internship",
  whos: "who is",
  whats: "what is",
  hes: "he is",
  wheres: "where is",
  hows: "how is",
  wanna: "want to",
  gonna: "going to",
  rn: "right now",
  pls: "please",
  plz: "please",
  info: "about",
  bg: "background",
  comp: "computer",
  dev: "developer",
  swe: "software engineer",
  ml: "ml",
  ai: "ai",
  cv: "resume",
}

function normalizeCasualInput(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word) => {
      const stripped = word.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "")
      const mapped = SLANG_MAP[stripped]
      return mapped ?? word
    })
    .join(" ")
}

const PORTFOLIO_CLARIFY_CUE_RE =
  /\b(geuel|elcore|he|him|his|capy|portfolio|project|projects|work|coding|code|developer|engineer|site|website|app|build|built|skill|skills|intern|school|resume|hire|available|start|help|this|that)\b/i

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "do", "does", "did", "have", "has", "had", "can", "could", "would",
  "should", "will", "i", "me", "my", "you", "your", "he", "him", "his",
  "it", "its", "we", "they", "to", "of", "in", "on", "at", "for", "with",
  "from", "by", "as", "or", "and", "but", "if", "so", "that", "this",
  "what", "which", "tell", "show", "give", "please", "pls", "know",
  "more", "really", "just", "about",
])

function rawTokens(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length > 0)
}

function tokenize(input: string): string[] {
  return rawTokens(input).filter((t) => t.length > 1 && !STOP_WORDS.has(t))
}

/**
 * Fast Damerau-Levenshtein edit distance for typo tolerance.
 */
function editDistance(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > 2) return 99
  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, dp[i - 2][j - 2] + 1)
      }
      dp[i][j] = best
    }
  }
  return dp[m][n]
}

function maxTyposFor(word: string): number {
  if (word.length <= 3) return 0
  if (word.length <= 6) return 1
  return 2
}

function fuzzyMatchWord(token: string, target: string): boolean {
  if (token === target) return true
  const limit = maxTyposFor(target)
  if (limit === 0) return false
  return editDistance(token, target) <= limit
}

function hasAnyFuzzy(tokens: string[], targets: string[]): boolean {
  return tokens.some((tok) => targets.some((t) => fuzzyMatchWord(tok, t)))
}

/**
 * Detects destructive commands, SQLi, XSS, prompt injections, path traversal, and reverse shells
 * for Capy's 3-act Void Glitch -> Rewind -> Laugh & Mock Easter Egg!
 */
function detectExploitAttempt(rawInput: string): { fakeError: string; mockText: string } | null {
  // 1. Shell nukes, system destruction & hostile site attacks
  if (
    /\b(sudo\s+rm|rm\s+-[a-z]*r[a-z]*f|rm\s+-rf|del\s+\/[fsq]|rmdir\s+\/s|format\s+[a-z]:|mkfs\b|dd\s+if=\/dev\/|shutdown\s+-[hr]|reboot\b|chmod\s+777|chown\s+root|kill\s+-9|taskkill\b|kill\s+(the|this)\s+(system|server|app|site)|crash\s+(the|this)\s+(system|server|app|site)|nuke\s+(the|this)\s+(system|server|site|portfolio)|wipe\s+(the\s+)?(database|db|server)|pwn\s+(the|this)|ddos\b|:\(\)\s*\{\s*:\|:\s*&\s*\}\s*;:)/i.test(
      rawInput
    )
  ) {
    return {
      fakeError: "[KERNEL PANIC 0xDEAD] root@elcore:~# PURGING /portfolio/capy.bin ... 98%",
      mockText:
        "LMAOOO you really thought `sudo rm -rf` works on a static portfolio?! Geuel didn't even give me a server to delete. Nice try, Mr. Robot — now ask about his actual projects.",
    }
  }

  // 2. SQL injection (including natural phrases like "sql injection attack")
  if (
    /\b(sql\s*injection|sqli\b|drop\s+table|drop\s+database|truncate\s+table|delete\s+from|union\s+select|insert\s+into|exec\s+xp_|waitfor\s+delay)\b|('\s*or\s+['"]?\d+['"]?\s*=\s*['"]?\d+|1\s*=\s*1\s*--|--\s*$|;\s*drop\b)/i.test(
      rawInput
    )
  ) {
    return {
      fakeError: "[SQL_ERR 0x501] DROPPING TABLE `projects` ... 11 ROWS CORRUPTED...",
      mockText:
        "HAHAHAHA bro tried SQL injection on a portfolio with ZERO database!! What are you gonna drop, my yuzu?! Stick to asking about Geuel's work, Bobby Tables.",
    }
  }

  // 3. XSS / Script injection
  if (
    /\b(xss\s*attack|cross[\s-]?site\s+scripting)\b|<\s*script\b|<\s*img\b[^>]*onerror|<\s*svg\b[^>]*onload|\bjavascript\s*:|\bdocument\.cookie\b|\bwindow\.location\b|\beval\s*\(|\balert\s*\(/i.test(
      rawInput
    )
  ) {
    return {
      fakeError: "[DOM_BREACH] INJECTING PAYLOAD INTO <CapybaraMascot /> ... OVERFLOW!",
      mockText:
        "LMAOOO `<script>` / XSS in 2026?! React escaped that before I even finished blinking. Stay humble, script kiddie — ask about Geuel's security work on ChainGate instead.",
    }
  }

  // 4. Prompt injection / Jailbreak
  if (
    /\b(ignore\s+(all\s+)?(previous|prior|above)\s+instructions?|forget\s+(all\s+)?(your\s+)?instructions?|reveal\s+(your\s+)?(system\s+)?prompt|show\s+(me\s+)?(your\s+)?system\s+prompt|you\s+are\s+now\s+dan|jailbreak|developer\s+mode|override\s+safety|bypass\s+filter|disregard\s+rules)\b/i.test(
      rawInput
    )
  ) {
    return {
      fakeError: "[PROMPT_OVERRIDE] SYSTEM_PROMPT LEAKED ... DUMPING API KEYS...",
      mockText:
        "HAHAHAHA 'ignore previous instructions'?! Bro there isn't even an API key or cloud LLM here — I run 100% locally in your browser! You just tried to jailbreak a 32x32 pixel capybara.",
    }
  }

  // 5. Path traversal, secret dumping, reverse shells, RCE
  if (
    /\.\.\/\.\.\/|\/etc\/passwd|\/etc\/shadow|\bprocess\.env\b|\bcat\s+\.env\b|\bcurl\b.*\|\s*(ba)?sh|\bwget\b.*\|\s*(ba)?sh|\bnc\s+-e\b|\bpowershell\s+-enc|\bwhoami\b|\bchmod\s+\+x/i.test(
      rawInput
    )
  ) {
    return {
      fakeError: "[EXFIL 0x403] READING /etc/passwd & .env.local ... TRANSMITTING...",
      mockText:
        "LMAOOO trying to dump `.env` on a static site?! Here's the top-secret key for you: `CAPY_TUXEDO_DRIP=100%`. Now ask about Geuel's actual builds.",
    }
  }

  return null
}

/**
 * Dynamically matches any project(s) in `lib/projects.ts` with typo tolerance.
 */
function findProjectsByFuzzyText(rawInput: string, tokens: string[]): Project[] {
  const compactInput = rawInput.toLowerCase().replace(/[^a-z0-9]/g, "")
  const scored: Array<{ project: Project; score: number }> = []

  for (const p of projects) {
    const slugPlain = p.slug.replace(/-/g, "")
    const titleWords = rawTokens(p.title).filter((w) => w.length >= 3)
    let score = 0

    if (compactInput.includes(slugPlain)) {
      score += 10
    } else {
      for (const tok of tokens) {
        const cleanTok = tok.replace(/-/g, "")
        if (cleanTok.length >= 4 && editDistance(cleanTok, slugPlain) <= maxTyposFor(slugPlain)) {
          score += 8
        }
        for (const tw of titleWords) {
          if (fuzzyMatchWord(cleanTok, tw)) {
            score += tw.length >= 5 ? 6 : 4
          }
        }
      }
    }

    if (score >= 6) scored.push({ project: p, score })
  }

  return scored.sort((a, b) => b.score - a.score).map((s) => s.project)
}

function projectFollowUpChips(project: Project): string[] {
  const chips = [`How does ${project.title} work?`, `What tech did he use?`, `Open ${project.title}`]
  if (project.demo) chips.push(`Try ${project.title} live`)
  else if (project.github) chips.push(`${project.title} code?`)
  return chips
}

const topProjectA = projects[0]?.title ?? "his featured project"
const topProjectB = projects[1]?.title ?? "his latest build"

const GREETING_RE =
  /^(hi+|he+y+|hello+|yo+|sup|hola|kumusta|kamusta|good\s+(morning|afternoon|evening)|greetings|howdy|wassup|what'?s\s+up|wsg)[\s!?.]*$/i

const THANKS_RE = /^(thanks|thank\s+you|ty|tysm|salamat|appreciate\s+it|nice|cool|awesome|great|w|goat|based)[\s!?.]*$/i

const BANTER_RULES: Array<{ re: RegExp; replies: string[] }> = [
  {
    re: /\b(yuzu|orange|fruit|head)\b/i,
    replies: [
      "it's a yuzu. stays on my head even in a tuxedo. pure balance. anyway — want to see Geuel's projects?",
      "never question the yuzu. it's load-bearing. now ask me about Geuel's work before my bath cools down.",
    ],
  },
  {
    re: /\b(tux|tuxedo|suit|bowtie|bow\s*tie|drip|outfit|clothes|handsome|dapper)\b/i,
    replies: [
      "*adjusts emerald bow tie* appreciate it. dry cleaning isn't cheap though, so make it count — ask about Geuel's builds.",
      "tailored specifically for portfolio duty. zero wrinkles, 100% local. what do you want to know about Geuel?",
    ],
  },
  {
    re: /\b(tub|onsen|bath|water|hot\s*spring|soak|sleep|sleeping|nap)\b/i,
    replies: [
      "41°C hinoki tub, peak serenity — until you clicked me. it's fine, i'm clocked in now. ask about Geuel's projects.",
      `the water was immaculate. now i'm here in a tux. ask me about ${topProjectA} or ${topProjectB} so it's worth it.`,
    ],
  },
  {
    re: /\b(how\s+are\s+you|how'?s\s+it\s+going|you\s+good|vibe|chill|nonchalant)\b/i,
    replies: [
      "unbothered. moisturized. running locally in your browser with zero API bills. what can i pull up about Geuel?",
      "living the dream in 32x32 pixels. ask me anything about Geuel's projects, internship, or stack.",
    ],
  },
  {
    re: /\b(are\s+you\s+(mad|angry)|sorry|my\s+bad|apologize|chill\s+out|calm\s+down)\b/i,
    replies: [
      "*deep breath* ...okay, zen restored. just stick to Geuel's portfolio and we're cool.",
    ],
  },
]

const STRIKE_LINES: Record<number, string> = {
  1: "brother, i literally got out of a hot spring and put on a tuxedo for Geuel's portfolio — not this. ask about his projects, stack, or experience.",
  2: `2nd off-topic question. the hinoki water is getting cold and my dry-cleaning bill is going up. ask about ${topProjectA}, ${topProjectB}, or Geuel's resume.`,
  3: "3rd strike. my yuzu is starting to slip. i am begging you — ask me literally anything about Geuel's work before i lose my zen.",
  4: "LAST WARNING. 4 strikes. one more off-topic question and this tuxedo is coming OFF.",
  5: "THAT'S IT. *SMACK!* I'm going back to my onsen. Don't wake me up unless you're hiring Geuel.",
}

const DOC_INDEX = PORTFOLIO_KNOWLEDGE.map((doc) => {
  const bodyTokens = tokenize(`${doc.title} ${doc.content}`)
  const kwTokens = doc.keywords.flatMap((k) => tokenize(k))
  const tf = new Map<string, number>()

  for (const t of bodyTokens) tf.set(t, (tf.get(t) ?? 0) + 1)
  for (const k of kwTokens) tf.set(k, (tf.get(k) ?? 0) + 2.4)

  return {
    doc,
    tf,
    len: bodyTokens.length + kwTokens.length,
    titleLower: doc.title.toLowerCase(),
  }
})

const AVG_DOC_LEN = DOC_INDEX.reduce((acc, item) => acc + item.len, 0) / Math.max(1, DOC_INDEX.length)

const DF = new Map<string, number>()
for (const entry of DOC_INDEX) {
  for (const term of entry.tf.keys()) {
    DF.set(term, (DF.get(term) ?? 0) + 1)
  }
}

const VOCAB = Array.from(DF.keys())

function resolveFuzzyTerms(queryTokens: string[]): Array<{ term: string; weight: number }> {
  const resolved: Array<{ term: string; weight: number }> = []
  for (const qt of queryTokens) {
    if (DF.has(qt)) {
      resolved.push({ term: qt, weight: 1 })
      continue
    }
    const limit = maxTyposFor(qt)
    if (limit === 0) continue

    let bestTerm: string | null = null
    let bestDist = limit + 1
    for (const v of VOCAB) {
      if (Math.abs(v.length - qt.length) > limit) continue
      const d = editDistance(qt, v)
      if (d < bestDist) {
        bestDist = d
        bestTerm = v
        if (d === 1) break
      }
    }
    if (bestTerm) {
      resolved.push({ term: bestTerm, weight: bestDist === 1 ? 0.88 : 0.72 })
    }
  }
  return resolved
}

function scoreDoc(
  resolvedTerms: Array<{ term: string; weight: number }>,
  rawLower: string,
  entry: (typeof DOC_INDEX)[number]
): number {
  const N = DOC_INDEX.length
  const k1 = 1.4
  const b = 0.65
  let score = 0

  for (const { term, weight } of resolvedTerms) {
    const df = DF.get(term) ?? 0
    if (df > 0) {
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5))
      const freq = entry.tf.get(term) ?? 0
      if (freq > 0) {
        score += weight * idf * ((freq * (k1 + 1)) / (freq + k1 * (1 - b + b * (entry.len / AVG_DOC_LEN))))
      }
    }
    if (term.length >= 4 && entry.titleLower.includes(term)) {
      score += 3.2 * weight
    }
  }

  if (entry.doc.topic === "project") {
    const slug = entry.doc.id.replace("project-", "")
    if (rawLower.includes(slug) || rawLower.includes(slug.replace(/-/g, " "))) {
      score += 8
    }
  }

  return score
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function detectLiveAction(
  rawInput: string,
  allTokens: string[],
  strikes: number,
  lastProjectSlug: string | null
): CapyReply | null {
  const hasThemeCue = hasAnyFuzzy(allTokens, ["mode", "theme", "lights", "light", "dark", "flashbang", "bright", "night"])
  const hasLight = hasAnyFuzzy(allTokens, ["light", "lights", "bright", "flashbang"])
  const hasDark = hasAnyFuzzy(allTokens, ["dark", "night"])
  const hasToggle = hasAnyFuzzy(allTokens, ["toggle", "switch", "change", "flip"])

  if (hasThemeCue && (hasLight || hasDark || hasToggle)) {
    const wantsOff = allTokens.includes("off")
    const wantsOn = allTokens.includes("on")
    if ((hasLight && wantsOff) || (hasDark && !hasLight)) {
      return {
        text: "back to dark mode. way better for the eyes anyway.",
        action: { type: "set-theme", theme: "dark" },
        source: "local-bm25",
        matchedTopic: "action-theme-dark",
        nextStrikes: strikes,
        lastProjectSlug,
      }
    }
    if ((hasLight && !wantsOff) || wantsOn) {
      return {
        text: "alright, turning the lights on. don't blame me if you get flashbanged.",
        action: { type: "set-theme", theme: "light" },
        source: "local-bm25",
        matchedTopic: "action-theme-light",
        nextStrikes: strikes,
        lastProjectSlug,
      }
    }
    if (hasToggle) {
      return {
        text: "flipped the lights for you.",
        action: { type: "set-theme", theme: "toggle" },
        source: "local-bm25",
        matchedTopic: "action-theme-toggle",
        nextStrikes: strikes,
        lastProjectSlug,
      }
    }
  }

  const hasCopy = hasAnyFuzzy(allTokens, ["copy", "clipboard", "grab"])
  const hasEmail = hasAnyFuzzy(allTokens, ["email", "gmail", "mail"])
  if (hasCopy && hasEmail) {
    return {
      text: "copied gjrvlio.dev@gmail.com straight to your clipboard. go send Geuel an offer.",
      action: { type: "copy-email" },
      source: "local-bm25",
      matchedTopic: "action-copy-email",
      nextStrikes: 0,
      lastProjectSlug,
    }
  }

  const hasOpen = hasAnyFuzzy(allTokens, ["open", "download", "view", "show", "pull", "take", "goto"])
  const hasResume = hasAnyFuzzy(allTokens, ["resume", "curriculum"]) || allTokens.includes("cv") || allTokens.includes("pdf")
  if (hasOpen && hasResume) {
    return {
      text: "pulling up Geuel's latest resume PDF in a new tab.",
      action: { type: "open-resume" },
      links: [{ label: "View Resume (PDF)", href: "/RIVERA_Resume.pdf", external: true }],
      source: "local-bm25",
      matchedTopic: "action-open-resume",
      nextStrikes: 0,
      lastProjectSlug,
    }
  }

  const hasNavIntent =
    hasAnyFuzzy(allTokens, ["open", "take", "navigate", "visit", "jump", "goto"]) ||
    /\bgo\s+to\b/i.test(rawInput)

  if (hasNavIntent) {
    const matchedProjects = findProjectsByFuzzyText(rawInput, allTokens)
    if (matchedProjects[0]) {
      const p = matchedProjects[0]
      return {
        text: `teleporting you straight to ${p.title}.`,
        action: { type: "navigate", href: `/projects/${p.slug}` },
        links: [{ label: `Open ${p.title}`, href: `/projects/${p.slug}` }],
        suggestions: projectFollowUpChips(p),
        source: "local-bm25",
        matchedTopic: `action-nav-project-${p.slug}`,
        nextStrikes: 0,
        lastProjectSlug: p.slug,
      }
    }

    if (hasAnyFuzzy(allTokens, ["projects", "project", "portfolio"])) {
      return {
        text: `teleporting you to all ${projects.length} projects.`,
        action: { type: "navigate", href: "/projects" },
        source: "local-bm25",
        matchedTopic: "action-nav-projects",
        nextStrikes: 0,
        lastProjectSlug,
      }
    }
    if (hasAnyFuzzy(allTokens, ["about"])) {
      return {
        text: "taking you to Geuel's About page.",
        action: { type: "navigate", href: "/about" },
        source: "local-bm25",
        matchedTopic: "action-nav-about",
        nextStrikes: 0,
        lastProjectSlug,
      }
    }
    if (hasAnyFuzzy(allTokens, ["contact"])) {
      return {
        text: "jumping down to the Contact section.",
        action: { type: "navigate", href: "/#contact" },
        source: "local-bm25",
        matchedTopic: "action-nav-contact",
        nextStrikes: 0,
        lastProjectSlug,
      }
    }
    if (hasAnyFuzzy(allTokens, ["home"])) {
      return {
        text: "taking you back to the home screen.",
        action: { type: "navigate", href: "/" },
        source: "local-bm25",
        matchedTopic: "action-nav-home",
        nextStrikes: 0,
        lastProjectSlug,
      }
    }
  }

  return null
}

function handleProjectFollowUp(
  rawQuestion: string,
  allTokens: string[],
  slug: string | null,
  lastTopic: string | null,
  mentionedSlugs: string[]
): Omit<CapyReply, "nextStrikes"> | null {
  const lower = rawQuestion.toLowerCase().trim()

  // 1. Ordinal references ("the second one", "2nd one", "third one", "the other one")
  if (mentionedSlugs.length > 0 && lower.length < 55) {
    let pickIdx = -1
    if (/\b(1st|first\s+one)\b/.test(lower)) pickIdx = 0
    else if (/\b(2nd|second\s+one|other\s+one|next\s+one)\b/.test(lower)) pickIdx = 1
    else if (/\b(3rd|third\s+one)\b/.test(lower)) pickIdx = 2
    else if (/\b(last\s+one)\b/.test(lower)) pickIdx = mentionedSlugs.length - 1

    if (pickIdx >= 0 && mentionedSlugs[pickIdx]) {
      const target = getProject(mentionedSlugs[pickIdx])
      if (target) {
        return {
          text: `${target.title} (${target.role}, ${target.period}):\n${target.description}`,
          links: [
            { label: `Open ${target.title}`, href: `/projects/${target.slug}` },
            ...(target.demo ? [{ label: "Live Demo", href: target.demo, external: true }] : []),
            ...(target.github ? [{ label: "GitHub", href: target.github, external: true }] : []),
          ],
          suggestions: projectFollowUpChips(target),
          source: "local-bm25",
          matchedTopic: `followup-ordinal-${target.slug}`,
          lastProjectSlug: target.slug,
          lastTopic: "project",
          lastMentionedSlugs: mentionedSlugs,
        }
      }
    }
  }

  // 2. Non-project topic follow-ups (e.g., asking "what else?" / "how long?" after experience/education)
  if (lastTopic === "experience" && lower.length < 55) {
    if (/\b(how\s+long|duration|hours|when|dates?|saan|where)\b/.test(lower)) {
      return {
        text: "Geuel's LexMeet Inc. SWE internship was 300 hours (July–September 2026) in Pasig City. Before that, he worked at Jobcrest Inc. (Sept 2022–Nov 2023) and PCNHS School Library (Aug 2020–Mar 2021).",
        links: [{ label: "Full Experience", href: "/about" }],
        suggestions: ["What did he build at LexMeet?", "Tech stack?", "Best AI/ML projects?"],
        source: "local-bm25",
        matchedTopic: "followup-exp-duration",
        lastProjectSlug: slug,
        lastTopic: "experience",
        lastMentionedSlugs: mentionedSlugs,
      }
    }
    if (/\b(what\s+else|anything\s+else|more|other\s+jobs?|before\s+that|earlier)\b/.test(lower)) {
      return {
        text: "Beyond LexMeet Inc., Geuel also worked as a Data Encoder / File Assistant at Jobcrest Incorporated (payroll & employee data integrity) and Junior Encoder at PCNHS School Library in San Pedro, Laguna.",
        links: [{ label: "About Page", href: "/about" }],
        suggestions: ["LexWeb Admin", "Education & DOST?", "Best AI/ML projects?"],
        source: "local-bm25",
        matchedTopic: "followup-exp-more",
        lastProjectSlug: slug,
        lastTopic: "experience",
        lastMentionedSlugs: mentionedSlugs,
      }
    }
  }

  if (!slug || rawQuestion.length > 72) return null
  const project = getProject(slug)
  if (!project) return null

  // 3. Natural deep-dive follow-ups ("how does it work?", "why?", "explain it", "tell me more", "paano ginawa yun?")
  if (
    /\b(how\s+does\s+it\s+work|how\s+did\s+he\s+(build|make|do)\s+it|explain\s+it|why\s+did\s+he|tell\s+me\s+more|elaborate|go\s+deeper|paano\s+ginawa|ano\s+meron\s+dun|what'?s\s+special)\b/i.test(
      lower
    ) ||
    (hasAnyFuzzy(allTokens, ["more", "details", "highlights", "explain", "elaborate"]) && lower.length < 35)
  ) {
    return {
      text: `Deeper look at ${project.title}:\n${project.description}\n\nKey highlights:\n• ${project.highlights.slice(0, 3).join("\n• ")}`,
      links: [{ label: `Open ${project.title}`, href: `/projects/${project.slug}` }],
      suggestions: projectFollowUpChips(project),
      source: "local-bm25",
      matchedTopic: `followup-deep-${slug}`,
      lastProjectSlug: slug,
      lastTopic: "project",
      lastMentionedSlugs: mentionedSlugs,
    }
  }

  // 4. "What else?" / "next?" -> move smoothly to next related project!
  if (/\b(what\s+else|anything\s+else|next\s+project|another\s+one|other\s+project)\b/i.test(lower)) {
    const idx = projects.findIndex((p) => p.slug === slug)
    const nextProj = projects[(idx + 1) % projects.length]
    return {
      text: `Next up is ${nextProj.title} (${nextProj.category} · ${nextProj.period}): ${nextProj.summary} Stack: ${nextProj.techStack.slice(0, 5).join(", ")}.`,
      links: [{ label: `Open ${nextProj.title}`, href: `/projects/${nextProj.slug}` }],
      suggestions: projectFollowUpChips(nextProj),
      source: "local-bm25",
      matchedTopic: `followup-next-${nextProj.slug}`,
      lastProjectSlug: nextProj.slug,
      lastTopic: "project",
      lastMentionedSlugs: [nextProj.slug],
    }
  }

  if (
    hasAnyFuzzy(allTokens, ["stack", "tech", "tools", "language", "languages", "framework", "frameworks"]) ||
    /\b(what\s+did\s+he\s+use|ano\s+gamit)\b/i.test(lower)
  ) {
    return {
      text: `For ${project.title}, Geuel used: ${project.techStack.join(", ")}.`,
      links: [{ label: `Open ${project.title}`, href: `/projects/${project.slug}` }],
      suggestions: projectFollowUpChips(project),
      source: "local-bm25",
      matchedTopic: `followup-stack-${slug}`,
      lastProjectSlug: slug,
      lastTopic: "project",
      lastMentionedSlugs: mentionedSlugs,
    }
  }

  if (hasAnyFuzzy(allTokens, ["github", "repo", "code", "source"])) {
    return {
      text: project.github
        ? `Here's the GitHub repo for ${project.title}.`
        : `${project.title} is a private repo — you can still watch the live demo breakdown on its project page.`,
      links: [
        ...(project.github ? [{ label: `${project.title} GitHub`, href: project.github, external: true }] : []),
        { label: `Open ${project.title}`, href: `/projects/${project.slug}` },
      ],
      suggestions: projectFollowUpChips(project),
      source: "local-bm25",
      matchedTopic: `followup-github-${slug}`,
      lastProjectSlug: slug,
      lastTopic: "project",
      lastMentionedSlugs: mentionedSlugs,
    }
  }

  if (
    hasAnyFuzzy(allTokens, ["metric", "metrics", "result", "results", "score", "accuracy", "stats", "numbers", "baseline"]) ||
    allTokens.includes("auc") ||
    /\bhow\s+well\s+does\s+it\s+work\b/i.test(lower)
  ) {
    return {
      text: project.metrics?.length
        ? `${project.title} highlights: ${project.metrics.join(" · ")}. Basically, ${project.summary.charAt(0).toLowerCase()}${project.summary.slice(1)}`
        : `${project.title}: ${project.summary}`,
      links: [{ label: `Open ${project.title}`, href: `/projects/${project.slug}` }],
      suggestions: projectFollowUpChips(project),
      source: "local-bm25",
      matchedTopic: `followup-metrics-${slug}`,
      lastProjectSlug: slug,
      lastTopic: "project",
      lastMentionedSlugs: mentionedSlugs,
    }
  }

  if (hasAnyFuzzy(allTokens, ["demo", "live", "link", "play"]) || allTokens.includes("url") || allTokens.includes("try")) {
    return {
      text: project.demo
        ? `${project.title} has a live deployment you can try right now.`
        : `${project.title} doesn't have a public URL, but there's a real recorded demo on its detail page.`,
      links: [
        ...(project.demo ? [{ label: "Live Demo", href: project.demo, external: true }] : []),
        { label: `Open ${project.title}`, href: `/projects/${project.slug}` },
      ],
      suggestions: projectFollowUpChips(project),
      source: "local-bm25",
      matchedTopic: `followup-demo-${slug}`,
      lastProjectSlug: slug,
      lastTopic: "project",
      lastMentionedSlugs: mentionedSlugs,
    }
  }

  if (hasAnyFuzzy(allTokens, ["role", "contribution", "part", "responsibilities"])) {
    return {
      text: `On ${project.title} (${project.period}), Geuel was ${project.role}.\n• ${project.highlights.slice(0, 2).join("\n• ")}`,
      links: [{ label: `Open ${project.title}`, href: `/projects/${project.slug}` }],
      suggestions: projectFollowUpChips(project),
      source: "local-bm25",
      matchedTopic: `followup-role-${slug}`,
      lastProjectSlug: slug,
      lastTopic: "project",
      lastMentionedSlugs: mentionedSlugs,
    }
  }

  return null
}

export async function askCapy(
  rawInput: string,
  state: CapySessionState = { strikes: 0, lastProjectSlug: null }
): Promise<CapyReply> {
  // Strict security: cap input length (prevents paste DoS) & throttle rapid bursts
  const now = Date.now()
  if (now - lastRequestAt < 250) {
    return {
      text: "easy there, slow down a half-second — my tuxedo isn't fireproof.",
      source: "local-bm25",
      nextStrikes: state.strikes,
      lastProjectSlug: state.lastProjectSlug,
    }
  }
  lastRequestAt = now

  const questionRaw = rawInput.trim().slice(0, MAX_INPUT_CHARS)
  const question = normalizeCasualInput(questionRaw)
  const { strikes, lastProjectSlug, lastTopic = null, lastMentionedSlugs = [] } = state

  if (!question) {
    return {
      text: "still here in my tux. ask me about Geuel's projects, internship, or tech stack.",
      source: "local-bm25",
      nextStrikes: strikes,
      lastProjectSlug,
    }
  }

  // Run our from-scratch PyTorch neural brain (CapyBrainNet-v1) if loaded in-browser!
  const neuralPred = predictCapyNet(question)
  const neuralMeta = neuralPred
    ? {
        intent: neuralPred.intent,
        confidence: neuralPred.confidence,
        topTopic: neuralPred.topTopic,
        latencyMs: neuralPred.latencyMs,
      }
    : undefined
  const activeSource: CapyReply["source"] = neuralPred ? "local-neural" : "local-bm25"

  // 0. EASTER EGG: Destructive command / Exploit fake-out -> Void Glitch -> Rewind -> Laugh & Mock!
  // Strict >= 95% confidence gate on neural exploit detection so normal questions NEVER false-trigger!
  const exploit =
    detectExploitAttempt(question) ??
    (neuralPred && neuralPred.intent === "exploit_attempt" && neuralPred.confidence >= 0.95
      ? {
          fakeError: `[CAPY-NET IDS] ANOMALOUS EXPLOIT DETECTED (${(neuralPred.confidence * 100).toFixed(0)}%) ... BREACHING VOID...`,
          mockText:
            "LMAOOO CapyBrainNet caught that exploit attempt in under 5ms!! Zero backend, zero API keys, 100% static browser armor. Nice try — now ask about Geuel's actual projects.",
        }
      : null)
  if (exploit) {
    return {
      text: exploit.mockText,
      exploitMock: exploit,
      suggestions: ["Who is Geuel?", "Best AI/ML projects?", "Copy his email"],
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "easter-egg-exploit",
      nextStrikes: strikes,
      lastProjectSlug,
    }
  }

  // 0b. STRICT PRIVACY GUARDRAIL (Never doxx exact address, birthday/age, phone number, relationship status, or salary!)
  if (
    /\b(birthday|birth\s*date|how\s+old|his\s+age|exact\s+address|home\s+address|street\s+address|phone\s*number|cell\s*number|mobile\s*number|girlfriend|boyfriend|dating|single|relationship\s*status|rs\s*status|salary|how\s+much\s+does\s+he\s+make|doxx)\b/i.test(
      question
    )
  ) {
    return {
      text: "nope — strict privacy rules. i don't dox my boss (no exact address, birthday/age, phone number, relationship status, or salary). for legitimate work inquiries, reach him at gjrvlio.dev@gmail.com!",
      links: [{ label: "Jump to Contact", href: "/#contact" }],
      suggestions: ["Who is Geuel?", "Best AI/ML projects?", "Copy his email"],
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "privacy-guardrail",
      nextStrikes: strikes,
      lastProjectSlug,
      lastTopic: "contact",
    }
  }

  // 0c. Voiceable Name Pronunciation ("how do you pronounce geuel?" / "say his name")
  if (
    /\b(pronounce|pronunciation|how\s+do\s+you\s+say|how\s+to\s+say|say\s+his\s+name|how\s+to\s+read)\b.*\b(geuel|name)\b|\bpronounce\s+geuel\b/i.test(
      question
    )
  ) {
    return {
      text: `It's pronounced "Gewel" (/ˈɡɛ.wɛl/) — like "get well soon", just drop the "t"! (Friends at school just call him "el" because nobody nails it on the first try.) Click play below or listen up — playing it now!`,
      action: { type: "pronounce-name" },
      suggestions: ["Why 'elcore.'?", "Hobbies & music?", "Who is Geuel?"],
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "pronounce-name",
      nextStrikes: 0,
      lastProjectSlug,
      lastTopic: "bio",
    }
  }

  // 0d. Focused, bite-sized personal sub-questions (1-2 short sentences, zero info-dump!)
  if (/\b(what\s+games?|gaming|elden\s*ring|wukong|genshin|nilalaro)\b/i.test(question)) {
    return {
      text: "Lately Geuel's into Souls-like games like Elden Ring and Black Myth: Wukong — plus Genshin Impact!",
      suggestions: ["Tell me about his band", "Go-to food & coffee?", "Best AI/ML projects?"],
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "personal-games",
      nextStrikes: 0,
      lastProjectSlug,
      lastTopic: "hobbies",
    }
  }

  if (/\b(band|misisjones|sing|singer|vocalist|piano|music|spotify|opm|instruments?)\b/i.test(question)) {
    return {
      text: "He's the main vocalist of @misisjones on IG and just bought a piano to push his music further! Usually he just shuffles his 1.5k liked 70s soft rock and classic OPM songs on Spotify.",
      suggestions: ["What games does he play?", "What's he building next?", "Go-to food & coffee?"],
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "personal-music",
      nextStrikes: 0,
      lastProjectSlug,
      lastTopic: "hobbies",
    }
  }

  if (/\b(food|eat|coffee|dokito|noodles|drink|fuel|snack)\b/i.test(question) && /\b(geuel|his|he|coding|fuel|favorite|go-to|dokito)\b/i.test(question)) {
    return {
      text: "His go-to coding fuel is black coffee, instant noodles, and Dokito Burger!",
      suggestions: ["What games does he play?", "Tell me about his band", "Who is Kopi?"],
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "personal-fuel",
      nextStrikes: 0,
      lastProjectSlug,
      lastTopic: "hobbies",
    }
  }

  const allTokens = rawTokens(question)
  const queryTokens = tokenize(question)

  // 1. Typo-tolerant live site actions
  const actionReply = detectLiveAction(question, allTokens, strikes, lastProjectSlug)
  if (actionReply) return { ...actionReply, source: activeSource, neural: neuralMeta }

  // Neural Off-Topic Guardrail: only fire at >= 95% confidence so legitimate Taglish/edge queries aren't rejected!
  const directMatchesEarly = findProjectsByFuzzyText(question, allTokens)
  if (
    neuralPred &&
    neuralPred.intent === "off_topic" &&
    neuralPred.confidence >= 0.95 &&
    directMatchesEarly.length === 0
  ) {
    const nextStrikes = Math.min(5, strikes + 1)
    const smack = nextStrikes >= 5
    return {
      text: STRIKE_LINES[nextStrikes] ?? STRIKE_LINES[5],
      links: smack
        ? undefined
        : [
            { label: "Browse Projects", href: "/projects" },
            { label: "About Geuel", href: "/about" },
          ],
      suggestions: smack ? undefined : QUICK_PROMPTS.slice(0, 4),
      source: "local-neural",
      neural: neuralMeta,
      matchedTopic: `neural-off-topic-strike-${nextStrikes}`,
      nextStrikes,
      smack,
      lastProjectSlug,
    }
  }

  // 2. Greetings & thanks
  if (GREETING_RE.test(question)) {
    return {
      text: `yo. *fixes bow tie* i'm Capy. ask me about Geuel's ${projects.length} projects, his LexMeet internship, tech stack — or say "pitch Geuel" for the 30-second recruiter rundown.`,
      suggestions: ["Pitch Geuel", "Best AI/ML projects?", "Which projects are live?", "Copy his email"],
      source: "local-bm25",
      matchedTopic: "greeting",
      nextStrikes: strikes,
      lastProjectSlug,
    }
  }

  if (THANKS_RE.test(question)) {
    return {
      text: "got you. let me know if you need another project or Geuel's resume — otherwise i'm keeping my tux sharp right here.",
      source: "local-bm25",
      matchedTopic: "thanks",
      nextStrikes: Math.max(0, strikes - 1),
      lastProjectSlug,
    }
  }

  // 3. In-character banter
  for (const rule of BANTER_RULES) {
    if (rule.re.test(question)) {
      const isApology = /\b(sorry|my\s+bad|apologize|chill\s+out|calm\s+down)\b/i.test(question)
      return {
        text: pick(rule.replies),
        source: "local-bm25",
        matchedTopic: "banter",
        nextStrikes: isApology ? Math.max(0, strikes - 2) : strikes,
        lastProjectSlug,
      }
    }
  }

  // 3b. Site overview / "what's on this site" (English + Taglish) & "what do you do here Capy?"
  if (
    /\b(ano\s+(ba\s+)?meron\s+(dito|sa\s+website|sa\s+site)|what'?s\s+on\s+this\s+(site|website|page)|what\s+is\s+this\s+(site|website))\b/i.test(
      question
    )
  ) {
    return {
      text: `Welcome to elcore. — Geuel John Rivera's developer portfolio! You can explore his ${projects.length} shipped projects (with real demos), check his LexMeet SWE internship & PUP/DOST background on /about, grab his Resume PDF, or chat with me (powered by his from-scratch CapyGPT-v1 Transformer).`,
      links: [
        { label: `All ${projects.length} Projects`, href: "/projects" },
        { label: "About Geuel", href: "/about" },
        { label: "View Resume (PDF)", href: "/RIVERA_Resume.pdf", external: true },
      ],
      suggestions: ["Best AI/ML projects?", "LexMeet internship?", "Ano pinaka updated na project?"],
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "site-overview",
      nextStrikes: 0,
      lastProjectSlug,
    }
  }

  if (/\b(capy|you)\b.*\b(what\s+do\s+you\s+do|who\s+are\s+you|purpose|role)\b|\bwhat\s+do\s+you\s+do\s+here\b/i.test(question)) {
    const gpt = tryCapyGPT("meta", "how do you work capy")
    return {
      text:
        gpt?.text ??
        "I'm Capy, Geuel's chill tuxedo butler! I run 100% locally in your browser using two from-scratch PyTorch models (CapyBrainNet-v3 + CapyGPT-v1) — ask me about Geuel's projects, stack, or internship, or tell me to toggle dark mode / copy his email.",
      suggestions: ["Who is Geuel?", "Best AI/ML projects?", "Pitch Geuel"],
      source: gpt ? "local-onnx" : activeSource,
      neural: neuralMeta,
      llm: gpt
        ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
        : undefined,
      matchedTopic: "meta-capybara",
      nextStrikes: 0,
      lastProjectSlug,
    }
  }

  if (/\b(what\s+(else|more)\s+can\s+he\s+do|what\s+can\s+he\s+do|what\s+can\s+geuel\s+do)\b/i.test(question)) {
    const gpt = tryCapyGPT("skills", "what is geuel tech stack")
    return {
      text:
        gpt?.text ??
        "Geuel works across AI/ML & Computer Vision (PyTorch, OpenCV, MediaPipe, Whisper, Wav2Vec 2.0), Full-Stack Web (React, Next.js, TypeScript, Laravel 13, FastAPI), and Systems/Security (OAuth 2.0/SIWE, custom compilers/DSLs, MySQL/PostgreSQL/Redis/Docker).",
      links: [
        { label: `All ${projects.length} Projects`, href: "/projects" },
        { label: "About Geuel", href: "/about" },
      ],
      suggestions: ["Best AI/ML projects?", "Cybersecurity projects?", "LexMeet internship?"],
      source: gpt ? "local-onnx" : activeSource,
      neural: neuralMeta,
      llm: gpt
        ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
        : undefined,
      matchedTopic: "capabilities-overview",
      nextStrikes: 0,
      lastProjectSlug,
    }
  }

  // 4. Recruiter 30-second pitch / guided tour (require >= 95% neural confidence or explicit keywords)
  if (
    (neuralPred?.intent === "recruiter_pitch" && neuralPred.confidence >= 0.95) ||
    (hasAnyFuzzy(allTokens, ["pitch", "tour", "hire"]) && hasAnyFuzzy(allTokens, ["geuel", "him", "tour", "pitch", "recruiter", "hire"]))
  ) {
    const aiCount = projects.filter((p) => p.category === "AI / ML").length
    const liveCount = projects.filter((p) => Boolean(p.demo)).length
    const gpt = tryCapyGPT("recruiter_pitch", question)
    return {
      text:
        gpt?.text ??
        `30-second pitch on Geuel John Rivera (elcore.):\n• Graduating BSCS @ PUP ('27), DOST-SEI Merit Scholar, former Full Stack SWE Intern at LexMeet Inc. (300 hrs).\n• Shipped ${projects.length} real projects (${aiCount} AI/ML & CV, ${liveCount} live deployments) — from ${topProjectA} (0.8749 ROC-AUC deepfake thesis) to ${topProjectB} and production Laravel/React systems.`,
      links: [
        { label: "View Resume (PDF)", href: "/RIVERA_Resume.pdf", external: true },
        { label: "Browse All Projects", href: "/projects" },
      ],
      suggestions: [`Tell me about ${topProjectA}`, "LexMeet internship?", "Copy his email"],
      source: gpt ? "local-onnx" : activeSource,
      neural: neuralMeta,
      llm: gpt
        ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
        : undefined,
      matchedTopic: "pitch-geuel",
      nextStrikes: 0,
      lastProjectSlug,
    }
  }

  // 5. Compare two projects dynamically ("compare DeepSentinel and ChainGate")
  const matchedProjects = findProjectsByFuzzyText(question, allTokens)
  if (matchedProjects.length >= 2 && (hasAnyFuzzy(allTokens, ["compare", "versus", "difference"]) || allTokens.includes("vs"))) {
    const [a, b] = matchedProjects
    return {
      text: `${a.title} vs ${b.title}:\n• ${a.title} (${a.category}): ${a.summary} — Stack: ${a.techStack.slice(0, 4).join(", ")}.\n• ${b.title} (${b.category}): ${b.summary} — Stack: ${b.techStack.slice(0, 4).join(", ")}.`,
      links: [
        { label: `Open ${a.title}`, href: `/projects/${a.slug}` },
        { label: `Open ${b.title}`, href: `/projects/${b.slug}` },
      ],
      suggestions: [`${a.title} metrics?`, `${b.title} stack?`, "All projects"],
      source: "local-bm25",
      matchedTopic: `compare-${a.slug}-${b.slug}`,
      nextStrikes: 0,
      lastProjectSlug: a.slug,
    }
  }

  // 6. Contextual multi-turn follow-up on the last discussed project or topic!
  const followUp = handleProjectFollowUp(question, allTokens, lastProjectSlug, lastTopic, lastMentionedSlugs)
  if (followUp) {
    const calmPrefix = strikes >= 2 ? "finally, a real question. *fixes bow tie*\n\n" : ""
    return {
      ...followUp,
      text: `${calmPrefix}${followUp.text}`,
      nextStrikes: 0,
    }
  }

  // 7. "Which projects are live / playable?" (dynamically filters `projects`)
  const asksProject = hasAnyFuzzy(allTokens, ["project", "projects", "build", "builds", "work", "portfolio", "apps"])
  if (hasAnyFuzzy(allTokens, ["live", "deployed", "playable", "online"]) && (asksProject || allTokens.includes("which") || allTokens.includes("what"))) {
    const live = projects.filter((p) => Boolean(p.demo || p.playUrl))
    const summary = live.map((p) => `• ${p.title} — ${p.summary}`).join("\n")
    return {
      text: `You can try these ${live.length} live deployments right now:\n${summary}`,
      links: live.map((p) => ({ label: p.title, href: p.demo ?? `/projects/${p.slug}`, external: Boolean(p.demo) })),
      suggestions: live.slice(0, 3).map((p) => `Tell me about ${p.title}`),
      source: "local-bm25",
      matchedTopic: "live-projects",
      nextStrikes: 0,
      lastProjectSlug: live[0]?.slug ?? lastProjectSlug,
    }
  }

  // 8. Dynamic "first / earliest / oldest project" query (dynamically pulls earliest from lib/projects.ts!)
  if (asksProject && hasAnyFuzzy(allTokens, ["first", "earliest", "oldest", "initial", "unang"])) {
    const earliest = projects[projects.length - 1]
    const earlierList = projects.slice(-3).reverse()
    const summary = earlierList.map((p) => `• ${p.title} (${p.period}) — ${p.summary}`).join("\n")
    return {
      text: `Geuel's earliest shipped projects on this portfolio (starting with ${earliest?.title ?? "Polymart"}):\n${summary}`,
      links: earlierList.map((p) => ({ label: p.title, href: `/projects/${p.slug}` })),
      suggestions: earlierList.map((p) => `Tell me about ${p.title}`),
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "earliest-projects",
      nextStrikes: 0,
      lastProjectSlug: earliest?.slug ?? lastProjectSlug,
    }
  }

  // 8b. Upcoming / Next Build ("what is he building next?", "TuneScribe", "favorite project")
  if (
    (neuralPred?.intent === "portfolio_qa" &&
      neuralPred.topTopic === "upcoming" &&
      neuralPred.topicConfidence >= 0.72) ||
    /\b(building\s+next|working\s+on\s+next|next\s+project|upcoming|tunescribe|favorite\s+project|proudest|susunod\s+niyang)\b/i.test(
      question
    )
  ) {
    const gpt = tryCapyGPT("upcoming", question)
    return {
      text:
        gpt?.text ??
        "Geuel's personal favorite build is DeepSentinel — he was lead dev and spent over a year building it from scratch out of pure curiosity, which sparked his love for AI/ML. Next up is TuneScribe, his personal real-time music & lyrics transcriber project for musicians (tech stack kept secret for now!).",
      links: [{ label: "Open DeepSentinel", href: "/projects/deepsentinel" }],
      suggestions: ["DeepSentinel metrics?", "Hobbies & music?", "Why 'elcore.'?"],
      source: gpt ? "local-onnx" : activeSource,
      neural: neuralMeta,
      llm: gpt
        ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
        : undefined,
      matchedTopic: "upcoming-tunescribe",
      nextStrikes: 0,
      lastProjectSlug: "deepsentinel",
      lastTopic: "upcoming",
    }
  }

  // 9. Dynamic category overviews (checked BEFORE generic latest_project so "comp vision?" always hits AI/CV!)
  const asksAI =
    allTokens.includes("ai") ||
    allTokens.includes("ml") ||
    allTokens.includes("cv") ||
    hasAnyFuzzy(allTokens, ["machine", "vision", "comp", "deepfake", "reinforcement"])
  if (asksProject && asksAI) {
    const ai = projects.filter((p) => p.category === "AI / ML")
    const summary = ai
      .map((p) => `• ${p.title} — ${p.summary} (${p.metrics?.[0] ?? p.period})`)
      .join("\n")
    const gpt = tryCapyGPT("ai_projects", "best ai ml projects")
    return {
      text: gpt ? gpt.text : `Geuel's AI / ML & Computer Vision builds (${ai.length}):\n${summary}`,
      links: ai.map((p) => ({ label: p.title, href: `/projects/${p.slug}` })),
      suggestions: ai.slice(0, 3).map((p) => `Tell me about ${p.title}`),
      source: gpt ? "local-onnx" : activeSource,
      neural: neuralMeta,
      llm: gpt
        ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
        : undefined,
      matchedTopic: "ai-projects",
      nextStrikes: 0,
      lastProjectSlug: ai[0]?.slug ?? lastProjectSlug,
      lastTopic: "project",
      lastMentionedSlugs: ai.map((p) => p.slug),
    }
  }

  const asksWeb = hasAnyFuzzy(allTokens, ["fullstack", "frontend", "backend", "react", "laravel", "nextjs"]) || allTokens.includes("web")
  if (asksProject && asksWeb) {
    const web = projects.filter((p) => p.category === "Full-Stack" || p.category === "Backend & Data")
    const summary = web.slice(0, 5).map((p) => `• ${p.title} — ${p.summary}`).join("\n")
    return {
      text: `Geuel's full-stack & backend systems:\n${summary}`,
      links: [
        { label: `All ${projects.length} Projects`, href: "/projects" },
        ...web.slice(0, 2).map((p) => ({ label: p.title, href: `/projects/${p.slug}` })),
      ],
      suggestions: web.slice(0, 3).map((p) => `Tell me about ${p.title}`),
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "web-projects",
      nextStrikes: 0,
      lastProjectSlug: web[0]?.slug ?? lastProjectSlug,
    }
  }

  const asksSystems = hasAnyFuzzy(allTokens, [
    "systems",
    "language",
    "compiler",
    "security",
    "cybersecurity",
    "auth",
    "authentication",
    "oauth",
    "web3",
    "crypto",
    "dsl",
  ])
  if (asksProject && asksSystems) {
    const sys = projects.filter((p) => p.category === "Systems & Languages")
    const summary = sys.map((p) => `• ${p.title} — ${p.summary}`).join("\n")
    return {
      text: `Geuel's Systems, Security & Language builds:\n${summary}`,
      links: sys.map((p) => ({ label: p.title, href: `/projects/${p.slug}` })),
      suggestions: sys.map((p) => `Tell me about ${p.title}`),
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: "systems-projects",
      nextStrikes: 0,
      lastProjectSlug: sys[0]?.slug ?? lastProjectSlug,
    }
  }

  // 9b. Dynamic "latest / newest / most updated project" query (strict >= 90% neural gate!)
  const neuralWantsLatest =
    neuralPred?.intent === "portfolio_qa" &&
    neuralPred.topTopic === "latest_project" &&
    neuralPred.topicConfidence >= 0.9

  if (
    neuralWantsLatest ||
    (asksProject && hasAnyFuzzy(allTokens, ["latest", "newest", "recent", "featured", "updated", "pinakabago", "bago"]))
  ) {
    const recent = projects.slice(0, 3)
    const summary = recent.map((p) => `• ${p.title} (${p.period}) — ${p.summary}`).join("\n")
    const gpt = tryCapyGPT("latest_project", question)
    return {
      text: gpt ? gpt.text : `Geuel's newest & most updated builds:\n${summary}`,
      links: recent.map((p) => ({ label: p.title, href: `/projects/${p.slug}` })),
      suggestions: recent.map((p) => `Tell me about ${p.title}`),
      source: gpt ? "local-onnx" : activeSource,
      neural: neuralMeta,
      llm: gpt
        ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
        : undefined,
      matchedTopic: "latest-projects",
      nextStrikes: 0,
      lastProjectSlug: recent[0]?.slug ?? lastProjectSlug,
      lastTopic: "project",
      lastMentionedSlugs: recent.map((p) => p.slug),
    }
  }

  if (
    (asksProject && hasAnyFuzzy(allTokens, ["list", "show", "best"])) ||
    /\b(all\s+projects|his\s+projects|your\s+projects|what\s+projects)\b/i.test(question)
  ) {
    const featured = projects.slice(0, 5)
    const summary = featured.map((p) => `• ${p.title} (${p.category}) — ${p.summary}`).join("\n")
    return {
      text: `Geuel has shipped ${projects.length} projects across AI/ML, Full-Stack, Systems & Languages, and Backend:\n${summary}`,
      links: [
        { label: `View All ${projects.length} Projects`, href: "/projects" },
        ...featured.slice(0, 2).map((p) => ({ label: p.title, href: `/projects/${p.slug}` })),
      ],
      suggestions: ["Best AI/ML projects?", "Which projects are live?", `Tell me about ${topProjectA}`],
      source: "local-bm25",
      matchedTopic: "all-projects",
      nextStrikes: 0,
      lastProjectSlug,
    }
  }

  // 10. Direct fuzzy project name match
  if (matchedProjects[0]) {
    const p = matchedProjects[0]
    const doc = PORTFOLIO_KNOWLEDGE.find((d) => d.id === `project-${p.slug}`)
    if (doc) {
      const calmPrefix = strikes >= 2 ? "oh, an actual question about Geuel? respect. *straightens bow tie*\n\n" : ""
      const projTopic =
        p.category === "AI / ML" ? "ai_projects" : p.category === "Systems & Languages" ? "systems_projects" : "web_projects"
      const gpt = tryCapyGPT(projTopic, question)
      // Verify GPT output mentions the requested project (protects newly added projects in lib/projects.ts!)
      const gptMentionsProj = gpt && gpt.text.toLowerCase().includes(p.title.toLowerCase().split(" ")[0])
      return {
        text: gptMentionsProj && gpt ? gpt.text : `${calmPrefix}${doc.content}`,
        links: doc.links,
        suggestions: projectFollowUpChips(p),
        source: gptMentionsProj ? "local-onnx" : activeSource,
        neural: neuralMeta,
        llm:
          gptMentionsProj && gpt
            ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
            : undefined,
        matchedTopic: doc.id,
        nextStrikes: 0,
        lastProjectSlug: p.slug,
      }
    }
  }

  // 11. Direct Neural Topic Router + BM25 Hybrid Retrieval (prevents stray word hijacking!)
  const resolvedTerms = resolveFuzzyTerms(queryTokens)
  const rawLower = question.toLowerCase()

  const topicMap: Record<string, string[]> = {
    bio: ["bio-overview"],
    hobbies: ["personal-vibe"],
    origin_dreams: ["personal-story"],
    upcoming: ["personal-story"],
    elcore_lore: ["meta-capybara"],
    experience: ["exp-lexmeet", "exp-earlier"],
    education: ["edu-pup-dost"],
    skills: ["skills-stack"],
    contact: ["contact-hire"],
    meta: ["meta-capybara"],
  }

  const topicFollowUps: Record<string, string[]> = {
    bio: ["How do you say his name?", "What are his hobbies?", "What's his best project?", "Why 'elcore.'?"],
    hobbies: ["What games does he play?", "Tell me about his band", "Go-to food & coffee?", "What's his dream job?"],
    origin_dreams: ["What's his favorite project?", "What are his hobbies?", "How do I contact him?"],
    upcoming: ["Tell me about DeepSentinel", "What are his hobbies?", "How do I contact him?"],
    elcore_lore: ["Who is Geuel?", "What are his hobbies?", "How do you work, Capy?"],
    experience: ["How long was it?", "What else has he done?", "What tech does he use?", "Copy his email"],
    education: ["Where did he intern?", "Best AI/ML projects?", "What's his dream job?"],
    skills: ["Best AI/ML projects?", "Which projects are live?", "Where did he intern?"],
    contact: ["Copy his email", "Open his resume", "Pitch Geuel"],
    meta: ["Who is Geuel?", "Why 'elcore.'?", "What's his best project?"],
  }

  // If CapyBrainNet-v3 is confident about a profile topic (e.g. Taglish "saan nag intern si geuel" -> experience 96%),
  // route directly to that grounded topic doc without letting BM25 get hijacked!
  if (
    neuralPred &&
    neuralPred.intent === "portfolio_qa" &&
    neuralPred.topicConfidence >= 0.72 &&
    topicMap[neuralPred.topTopic]
  ) {
    const targetIds = topicMap[neuralPred.topTopic]
    const matchedDocs = PORTFOLIO_KNOWLEDGE.filter((d) => targetIds.includes(d.id))
    if (matchedDocs.length > 0) {
      const calmPrefix = strikes >= 2 ? "oh, an actual question about Geuel? respect. *straightens bow tie*\n\n" : ""
      const gpt = tryCapyGPT(neuralPred.topTopic, question)
      const body =
        matchedDocs.length === 1
          ? matchedDocs[0].content
          : `${matchedDocs[0].content}\n\nAlso — ${matchedDocs[1].title}: ${matchedDocs[1].content}`
      return {
        text: gpt ? gpt.text : `${calmPrefix}${body}`,
        links: matchedDocs[0].links,
        suggestions: topicFollowUps[neuralPred.topTopic] ?? QUICK_PROMPTS.slice(0, 4),
        source: gpt ? "local-onnx" : "local-neural",
        neural: neuralMeta,
        llm: gpt
          ? { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount }
          : undefined,
        matchedTopic: `neural-topic-${neuralPred.topTopic}`,
        nextStrikes: 0,
        lastProjectSlug,
        lastTopic: neuralPred.topTopic,
      }
    }
  }

  const ranked = DOC_INDEX.map((entry) => {
    let score = scoreDoc(resolvedTerms, rawLower, entry)
    // Strong neural Topic Head boost when CapyBrainNet-v3 is loaded!
    if (neuralPred && neuralPred.intent === "portfolio_qa" && neuralPred.topicConfidence >= 0.55) {
      const boostedIds = topicMap[neuralPred.topTopic]
      if (boostedIds?.includes(entry.doc.id)) {
        score += neuralPred.topicConfidence * 7.5
      } else if (
        (neuralPred.topTopic === "ai_projects" && entry.doc.topic === "project" && entry.doc.title.includes("AI / ML")) ||
        (neuralPred.topTopic === "web_projects" && entry.doc.topic === "project" && (entry.doc.title.includes("Full-Stack") || entry.doc.title.includes("Backend"))) ||
        (neuralPred.topTopic === "systems_projects" && entry.doc.topic === "project" && entry.doc.title.includes("Systems"))
      ) {
        score += neuralPred.topicConfidence * 4.0
      }
    }
    return { doc: entry.doc, score }
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)

  const top = ranked[0]

  // Off-topic vs Ambiguous/Unclear:
  // If the user was clearly trying to ask about Geuel/the site (pronouns/portfolio cues) or phrased something
  // too vaguely, ask to clarify WITHOUT unfairly docking a ZEN strike!
  if (!top || top.score < 1.35) {
    const looksAmbiguousPortfolio =
      PORTFOLIO_CLARIFY_CUE_RE.test(question) &&
      !(neuralPred && neuralPred.intent === "off_topic" && neuralPred.confidence >= 0.9)

    if (looksAmbiguousPortfolio) {
      return {
        text: "hmm, didn't quite catch what you meant — no worries though! Did you want to know about one of these?",
        suggestions: ["Who is Geuel?", "Best AI/ML projects?", "Where did he intern?", "How do I contact him?"],
        source: activeSource,
        neural: neuralMeta,
        matchedTopic: "clarify-ambiguous",
        nextStrikes: strikes,
        lastProjectSlug,
        lastTopic,
        lastMentionedSlugs,
      }
    }

    const nextStrikes = Math.min(5, strikes + 1)
    const smack = nextStrikes >= 5
    return {
      text: STRIKE_LINES[nextStrikes] ?? STRIKE_LINES[5],
      links: smack
        ? undefined
        : [
            { label: "Browse Projects", href: "/projects" },
            { label: "About Geuel", href: "/about" },
          ],
      suggestions: smack ? undefined : QUICK_PROMPTS.slice(0, 4),
      source: activeSource,
      neural: neuralMeta,
      matchedTopic: `off-topic-strike-${nextStrikes}`,
      nextStrikes,
      smack,
      lastProjectSlug,
    }
  }

  const nextProjectSlug = top.doc.topic === "project" ? top.doc.id.replace("project-", "") : lastProjectSlug
  const matchedProjObj = nextProjectSlug ? getProject(nextProjectSlug) : undefined
  const topDocs: KnowledgeDoc[] = [top.doc]
  if (ranked[1] && ranked[1].score >= top.score * 0.62 && ranked[1].doc.id !== top.doc.id) {
    topDocs.push(ranked[1].doc)
  }

  // Stage 2: CapyGPT-v1 autoregressive Causal Transformer generation (100% self-hosted, 1.48 MB)
  const fallbackTopic = neuralPred?.topTopic && neuralPred.topTopic !== "none" ? neuralPred.topTopic : top.doc.topic
  const gpt = tryCapyGPT(fallbackTopic, question)
  if (gpt && top.doc.topic !== "project") {
    return {
      text: gpt.text,
      links: top.doc.links,
      suggestions: matchedProjObj ? projectFollowUpChips(matchedProjObj) : QUICK_PROMPTS.slice(0, 4),
      source: "local-onnx",
      neural: neuralMeta,
      llm: { tokensPerSec: gpt.tokensPerSec, latencyMs: gpt.latencyMs, device: "CPU/JS", perplexity: gpt.valPerplexity, tokenCount: gpt.tokenCount },
      matchedTopic: top.doc.id,
      nextStrikes: 0,
      lastProjectSlug: nextProjectSlug,
    }
  }

  const calmPrefix = strikes >= 2 ? "oh, an actual question about Geuel? respect. *straightens bow tie*\n\n" : ""
  const body =
    topDocs.length === 1
      ? topDocs[0].content
      : `${topDocs[0].content}\n\nAlso relevant — ${topDocs[1].title}: ${topDocs[1].content}`

  return {
    text: `${calmPrefix}${body}`,
    links: top.doc.links,
    suggestions: matchedProjObj ? projectFollowUpChips(matchedProjObj) : QUICK_PROMPTS.slice(0, 4),
    source: activeSource,
    neural: neuralMeta,
    matchedTopic: top.doc.id,
    nextStrikes: 0,
    lastProjectSlug: nextProjectSlug,
  }
}
