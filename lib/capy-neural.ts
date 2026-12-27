/**
 * Zero-dependency Int8-quantized binary forward-pass runtime for CapyBrainNet-v3
 * (1.44M params trained from scratch in PyTorch 2.6 CUDA; 1.35 MB binary -> loads in <100ms, runs in ~2-4ms).
 */

export type NeuralIntent =
  | "portfolio_qa"
  | "exploit_attempt"
  | "live_action"
  | "banter"
  | "greeting_thanks"
  | "recruiter_pitch"
  | "off_topic"

export type NeuralTopic =
  | "bio"
  | "hobbies"
  | "origin_dreams"
  | "upcoming"
  | "elcore_lore"
  | "experience"
  | "education"
  | "skills"
  | "contact"
  | "ai_projects"
  | "web_projects"
  | "systems_projects"
  | "latest_project"
  | "all_projects"
  | "meta"
  | "none"

export interface NeuralPrediction {
  intent: NeuralIntent
  confidence: number
  topTopic: NeuralTopic
  topicConfidence: number
  latencyMs: number
  modelName: string
  params: number
}

interface TensorSliceMeta {
  offset: number
  length: number
  scale: number
}

interface CapyMetaPayload {
  name: string
  framework: string
  params: number
  valIntentAcc: number
  valTopicAcc: number
  dims: { in: number; hidden: number; emb: number }
  intents: NeuralIntent[]
  topics: NeuralTopic[]
  tensors: Record<string, TensorSliceMeta>
}

interface LoadedModelV3 {
  name: string
  params: number
  valIntentAcc: number
  valTopicAcc: number
  dIn: number
  dHidden: number
  intents: NeuralIntent[]
  topics: NeuralTopic[]
  t: Record<string, Float32Array>
}

let cachedModel: LoadedModelV3 | null = null
let loadPromise: Promise<LoadedModelV3> | null = null

export function isCapyNetLoaded(): boolean {
  return cachedModel !== null
}

export function getCapyNetInfo(): { name: string; params: number; valAccuracy: number } | null {
  if (!cachedModel) return null
  return {
    name: cachedModel.name,
    params: cachedModel.params,
    valAccuracy: cachedModel.valIntentAcc,
  }
}

function dequantize(bytes: Int8Array, slice: TensorSliceMeta): Float32Array {
  const out = new Float32Array(slice.length)
  const scale = slice.scale
  const start = slice.offset
  for (let i = 0; i < slice.length; i++) {
    out[i] = bytes[start + i] * scale
  }
  return out
}

export async function loadCapyNet(): Promise<{ name: string; params: number; valAccuracy: number }> {
  if (cachedModel) {
    return { name: cachedModel.name, params: cachedModel.params, valAccuracy: cachedModel.valIntentAcc }
  }
  if (!loadPromise) {
    loadPromise = Promise.all([
      fetch("/models/capy-brain-meta.json").then((r) => {
        if (!r.ok) throw new Error(`Failed to fetch CapyBrainNet metadata (${r.status})`)
        return r.json() as Promise<CapyMetaPayload>
      }),
      fetch("/models/capy-brain.bin").then((r) => {
        if (!r.ok) throw new Error(`Failed to fetch CapyBrainNet binary (${r.status})`)
        return r.arrayBuffer()
      }),
    ])
      .then(([meta, buf]) => {
        const qBytes = new Int8Array(buf)
        const tensors: Record<string, Float32Array> = {}
        for (const [name, slice] of Object.entries(meta.tensors)) {
          tensors[name] = dequantize(qBytes, slice)
        }
        const loaded: LoadedModelV3 = {
          name: meta.name,
          params: meta.params,
          valIntentAcc: meta.valIntentAcc,
          valTopicAcc: meta.valTopicAcc,
          dIn: meta.dims.in,
          dHidden: meta.dims.hidden,
          intents: meta.intents,
          topics: meta.topics,
          t: tensors,
        }
        cachedModel = loaded
        return loaded
      })
      .catch((err) => {
        loadPromise = null
        throw err
      })
  }
  const m = await loadPromise
  return { name: m.name, params: m.params, valAccuracy: m.valIntentAcc }
}

const UTF8 = new TextEncoder()

/** Bit-identical 32-bit FNV-1a hash matching ml/train_capy_brain.py */
function fnv1a32(text: string): number {
  const bytes = UTF8.encode(text)
  let h = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

const SYMBOLS = ["<script", "</script", "onerror", "onload", "--", "'", ";", "||", "&&", "|", "../", "/etc/", "rm -rf", "0x"]

function featurize(text: string, dim: number): Float32Array {
  const vec = new Float32Array(dim)
  const lower = text.toLowerCase().trim()

  for (const sym of SYMBOLS) {
    if (lower.includes(sym)) {
      vec[fnv1a32(`sym:${sym}`) % dim] += 2.5
    }
  }

  const words = lower
    .replace(/[^a-z0-9+#.-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)

  for (const w of words) {
    vec[fnv1a32(`w:${w}`) % dim] += 1.8
  }

  for (let i = 0; i < words.length - 1; i++) {
    vec[fnv1a32(`bg:${words[i]}_${words[i + 1]}`) % dim] += 2.4
  }

  const padded = ` ${lower} `
  for (let i = 0; i <= padded.length - 3; i++) {
    const tri = padded.slice(i, i + 3)
    if (tri.trim()) {
      vec[fnv1a32(`c3:${tri}`) % dim] += 0.85
    }
  }

  let sq = 0
  for (let i = 0; i < dim; i++) sq += vec[i] * vec[i]
  const norm = Math.sqrt(sq)
  if (norm > 1e-8) {
    for (let i = 0; i < dim; i++) vec[i] /= norm
  }
  return vec
}

function linear(x: Float32Array, w: Float32Array, b: Float32Array, outDim: number): Float32Array {
  const inDim = x.length
  const out = new Float32Array(outDim)
  for (let o = 0; o < outDim; o++) {
    let sum = b[o]
    const row = o * inDim
    for (let i = 0; i < inDim; i++) {
      sum += x[i] * w[row + i]
    }
    out[o] = sum
  }
  return out
}

function layerNorm(x: Float32Array, w: Float32Array, b: Float32Array): Float32Array {
  const n = x.length
  let mean = 0
  for (let i = 0; i < n; i++) mean += x[i]
  mean /= n

  let varSum = 0
  for (let i = 0; i < n; i++) {
    const d = x[i] - mean
    varSum += d * d
  }
  const invStd = 1 / Math.sqrt(varSum / n + 1e-5)

  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    out[i] = (x[i] - mean) * invStd * w[i] + b[i]
  }
  return out
}

function geluInPlace(x: Float32Array): Float32Array {
  const c = Math.sqrt(2 / Math.PI)
  for (let i = 0; i < x.length; i++) {
    const v = x[i]
    x[i] = 0.5 * v * (1 + Math.tanh(c * (v + 0.044715 * v * v * v)))
  }
  return x
}

function runResBlock(
  x: Float32Array,
  fc1W: Float32Array,
  fc1B: Float32Array,
  ln1W: Float32Array,
  ln1B: Float32Array,
  fc2W: Float32Array,
  fc2B: Float32Array,
  ln2W: Float32Array,
  ln2B: Float32Array,
  d: number
): Float32Array {
  const r = geluInPlace(layerNorm(linear(x, fc1W, fc1B, d), ln1W, ln1B))
  const out = linear(r, fc2W, fc2B, d)
  for (let i = 0; i < d; i++) out[i] += x[i]
  return layerNorm(out, ln2W, ln2B)
}

function softmaxTop(logits: Float32Array): { idx: number; prob: number } {
  let maxL = -Infinity
  for (let i = 0; i < logits.length; i++) if (logits[i] > maxL) maxL = logits[i]
  let expSum = 0
  const exps = new Float32Array(logits.length)
  for (let i = 0; i < logits.length; i++) {
    exps[i] = Math.exp(logits[i] - maxL)
    expSum += exps[i]
  }
  let bestIdx = 0
  let bestProb = 0
  for (let i = 0; i < exps.length; i++) {
    const p = exps[i] / expSum
    if (p > bestProb) {
      bestProb = p
      bestIdx = i
    }
  }
  return { idx: bestIdx, prob: bestProb }
}

export function predictCapyNet(text: string): NeuralPrediction | null {
  if (!cachedModel) return null
  const m = cachedModel
  const { t, dIn, dHidden } = m
  const t0 = performance.now()

  const x = featurize(text, dIn)
  let h = geluInPlace(layerNorm(linear(x, t.fc_in_w, t.fc_in_b, dHidden), t.ln_in_w, t.ln_in_b))
  h = runResBlock(
    h,
    t.res1_fc1_w,
    t.res1_fc1_b,
    t.res1_ln1_w,
    t.res1_ln1_b,
    t.res1_fc2_w,
    t.res1_fc2_b,
    t.res1_ln2_w,
    t.res1_ln2_b,
    dHidden
  )
  h = runResBlock(
    h,
    t.res2_fc1_w,
    t.res2_fc1_b,
    t.res2_ln1_w,
    t.res2_ln1_b,
    t.res2_fc2_w,
    t.res2_fc2_b,
    t.res2_ln2_w,
    t.res2_ln2_b,
    dHidden
  )

  const intentTop = softmaxTop(linear(h, t.intent_w, t.intent_b, m.intents.length))
  const topicTop = softmaxTop(linear(h, t.topic_w, t.topic_b, m.topics.length))

  return {
    intent: m.intents[intentTop.idx],
    confidence: intentTop.prob,
    topTopic: m.topics[topicTop.idx],
    topicConfidence: topicTop.prob,
    latencyMs: performance.now() - t0,
    modelName: m.name,
    params: m.params,
  }
}
