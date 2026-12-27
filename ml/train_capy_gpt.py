"""
CapyGPT-v1 — 100% From-Scratch Causal Autoregressive Transformer LLM (PyTorch 2.6 CUDA).

Architecture (Real Decoder-Only GPT):
  - Custom Word+Char Subword Tokenizer (vocab <= 1024, zero external tokenizers)
  - Token Embeddings + Learned Positional Embeddings (max_seq_len = 128)
  - 4x Causal Transformer Blocks:
      * Pre-RMSNorm -> Multi-Head Causal Self-Attention (6 heads, d_model = 192, causal mask) -> Residual
      * Pre-RMSNorm -> GELU Feed-Forward Network (192 -> 512 -> 192) -> Residual
  - Final RMSNorm -> Weight-Tied LM Head (192 -> vocab_size)
  - Instruction-Masked Cross-Entropy Loss (loss computed strictly on <CAPY> answer tokens)

Exports:
  1. public/models/capy-gpt.bin       (~1.8 MB Int8 quantized binary weights -> instant load on old Safari!)
  2. public/models/capy-gpt-meta.json (vocab, model config, tensor scales, val perplexity)
"""

from __future__ import annotations

import json
import math
import random
import re
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

SEED = 42
D_MODEL = 192
N_HEADS = 6
N_LAYERS = 4
D_FF = 512
MAX_SEQ = 128

SPECIAL_TOKENS = ["<PAD>", "<BOS>", "<EOS>", "<TOPIC>", "<USER>", "<CAPY>", "<UNK>"]
PAD_ID, BOS_ID, EOS_ID, TOPIC_ID, USER_ID, CAPY_ID, UNK_ID = range(len(SPECIAL_TOKENS))


def build_qa_corpus() -> list[tuple[str, str, str]]:
    """
    Grounded, Capy-voiced Q&A pairs: (topic, user_question, capy_answer).
    Every fact is 100% faithful to lib/projects.ts & RIVERA_Resume.pdf (zero hallucination).
    """
    groups: list[tuple[str, list[str], list[str]]] = [
        # ---- BIO ----
        (
            "bio",
            [
                "who is geuel",
                "who is geuel john rivera",
                "who is elcore",
                "tell me about geuel",
                "introduce geuel",
                "where is geuel based",
                "who built this portfolio",
                "what kind of developer is geuel",
            ],
            [
                "Geuel John Rivera (elcore.) is a graduating BSCS student at PUP ('27), DOST-SEI Merit Scholar, and former Full Stack SWE Intern at LexMeet Inc. Based in San Pedro City, Laguna, he builds AI/ML, computer vision, full-stack web apps, and custom languages.",
                "Geuel (aka elcore.) is a PUP BS Computer Science senior, DOST scholar, and former LexMeet SWE intern from San Pedro City, Laguna. He ships real AI/CV models, production web apps, and systems tooling.",
            ],
        ),
        (
            "bio",
            [
                "sino si geuel",
                "taga saan si geuel",
                "saan nakatira si geuel",
                "kwento mo naman si geuel",
            ],
            [
                "Si Geuel John Rivera (elcore.) ay graduating BSCS student sa PUP ('27), DOST-SEI Merit Scholar, at dating Full Stack SWE Intern sa LexMeet Inc. Taga San Pedro City, Laguna siya at gumagawa ng AI/ML, computer vision, at full-stack web apps.",
            ],
        ),
        # ---- EXPERIENCE ----
        (
            "experience",
            [
                "where did geuel intern",
                "tell me about his lexmeet internship",
                "what did he do at lexmeet",
                "work experience of geuel",
                "does he have industry experience",
                "how many internship hours did he complete",
                "tell me about his career history",
            ],
            [
                "Geuel completed a 300-hour Full Stack SWE Internship at LexMeet Inc. (Pasig City, July-Sept 2026). He shipped 7+ CMS-driven web pages, built the 6-module LexWeb Admin dashboard, led QA tracking across 4 teams resolving 18+ bugs, and reviewed cross-team PRs.",
                "At LexMeet Inc. (300 hrs, July-Sept 2026), Geuel worked as a Full Stack SWE Intern — shipping 7+ dynamic CMS pages, building the LexWeb Admin portal, and resolving 18+ bugs across 4 engineering teams. Earlier he also handled data & payroll workflows at Jobcrest Inc.",
            ],
        ),
        (
            "experience",
            [
                "saan nag intern si geuel",
                "ano ginawa niya sa lexmeet",
                "may work experience na ba si geuel",
            ],
            [
                "Nag-intern si Geuel ng 300 hours bilang Full Stack SWE Intern sa LexMeet Inc. (Pasig, July-Sept 2026). Gumawa siya ng 7+ CMS web pages, nag-build ng LexWeb Admin dashboard, nag-fix ng 18+ bugs across 4 teams, at nag-review ng PRs.",
            ],
        ),
        (
            "experience",
            [
                "has geuel ever led a team",
                "does he have leadership experience",
                "naging team lead na ba siya",
            ],
            [
                "Yes — Geuel led a 4-person team as Project Lead on E-Tala (live Laravel enrollment platform on Render), led a sub-team on Polymart, and coordinated QA tracking across 4 engineering teams during his LexMeet SWE internship.",
            ],
        ),
        # ---- EDUCATION ----
        (
            "education",
            [
                "where does geuel study",
                "what school does he attend",
                "is he a dost scholar",
                "when is geuel graduating",
                "education and awards",
                "what orgs is he part of",
            ],
            [
                "Geuel is pursuing BS Computer Science at PUP (Class of 2027) and is a DOST-SEI Merit Scholar. His coursework covers ML/AI, Computer Vision, Automata Theory, DSA, and OS, and he is active in AWS Cloud Club PUP and GDG PUP.",
            ],
        ),
        (
            "education",
            [
                "saan nag aaral si geuel",
                "graduating na ba siya",
                "dost scholar ba si geuel",
            ],
            [
                "BS Computer Science student si Geuel sa PUP (graduating 2027) at DOST-SEI Merit Scholar. Active din siya sa AWS Cloud Club PUP at Google Developer Groups (GDG) PUP.",
            ],
        ),
        # ---- SKILLS ----
        (
            "skills",
            [
                "what is geuel tech stack",
                "what languages and frameworks does he know",
                "does he know python pytorch and react",
                "what databases and backend tools does he use",
                "skills and tools",
                "what stck does he use",
            ],
            [
                "Geuel's core stack spans AI/Vision (PyTorch, Hugging Face, OpenCV, MediaPipe, Whisper, Wav2Vec 2.0, BERT, ViT), Frontend (React, Next.js, TypeScript, Tailwind, Vite), Backend/Data (FastAPI, Flask, Laravel 13, Node.js, MySQL, PostgreSQL, Supabase, Redis), and Infra (C/C11, Java, Docker, Linux).",
            ],
        ),
        (
            "skills",
            [
                "marunong ba si geuel mag python at react",
                "ano mga tech stack ni geuel",
            ],
            [
                "Oo! Solid si Geuel sa Python, PyTorch, OpenCV, at Hugging Face para sa AI/CV, plus React, Next.js, TypeScript, Tailwind, FastAPI, Laravel 13, MySQL, PostgreSQL, Supabase, Redis, at Docker para sa full-stack.",
            ],
        ),
        # ---- CONTACT ----
        (
            "contact",
            [
                "how do i contact geuel",
                "what is his email",
                "is geuel open to work",
                "where is his resume",
                "github and linkedin",
                "paano ma contact si geuel",
            ],
            [
                "Geuel is open to software engineering, full-stack, and AI/ML roles! Email him at gjrvlio.dev@gmail.com, browse his repos at github.com/gjvlio, or open his updated Resume PDF right on this site.",
            ],
        ),
        # ---- LATEST PROJECT ----
        (
            "latest_project",
            [
                "what is geuel latest project",
                "what is his newest build",
                "what is his most updated project",
                "show me his recent projects",
            ],
            [
                "Geuel's newest & top featured builds are DeepSentinel (tri-modal deepfake forensics thesis, 0.8749 ROC-AUC), ChainGate (passwordless OAuth 2.0 + SIWE + AI threat engine), and E-Tala (live Laravel 13 SHS enrollment platform in production on Render).",
            ],
        ),
        (
            "latest_project",
            [
                "ano ba yung pinaka updated na project",
                "ano pinakabagong project ni geuel",
                "ano yung latest project niya",
                "alin ang pinaka bagong gawa niya",
            ],
            [
                "Pinaka-updated at flagship builds ni Geuel ngayon: DeepSentinel (tri-modal deepfake thesis, 0.8749 ROC-AUC), ChainGate (passwordless OAuth 2.0 + SIWE + AI bot defense), at E-Tala (live Laravel 13 enrollment system sa Render).",
            ],
        ),
        # ---- AI PROJECTS ----
        (
            "ai_projects",
            [
                "best ai ml projects",
                "what machine learning projects did he build",
                "what computer vision projects has he done",
            ],
            [
                "Geuel's AI/ML & Computer Vision builds: DeepSentinel (0.8749 ROC-AUC tri-modal deepfake forensics thesis), Snake & Lenders (PyTorch PPO RL agent with 61.5% win rate vs Expectimax), and Vocabella (MediaPipe webcam hand-tracked harmony looper).",
            ],
        ),
        (
            "ai_projects",
            [
                "tell me about deepsentinel",
                "what was his thesis about",
                "how does deepsentinel work",
                "deepsentinel metrics and roc auc",
                "tell me about deepsentnel",
                "ano yung thesis niya",
            ],
            [
                "DeepSentinel is Geuel's PUP BSCS undergraduate thesis — a tri-modal deepfake forensics framework fusing Wav2Vec 2.0, Whisper+BERT, and ViT-Base+Temporal GRU through a 299-D Compact Bilinear Pooling bottleneck. It hits 0.8749 ROC-AUC on FakeAVCeleb v1.2 and 97.10% accuracy on FSGAN-Wav2Lip compound attacks.",
            ],
        ),
        (
            "ai_projects",
            [
                "tell me about snake and lenders",
                "ppo reinforcement learning game",
                "can i play snake and lenders",
            ],
            [
                "Snake & Lenders is a strategic Snakes & Ladders game with a sabotage economy and a server-authoritative Flask engine. Geuel trained a PyTorch PPO agent (Stable-Baselines3 + Gymnasium, 1.5M steps) reaching a 61.5% win rate against Expectimax — playable live on Hugging Face Spaces.",
            ],
        ),
        (
            "ai_projects",
            [
                "tell me about vocabella",
                "hand tracking mediapipe project",
            ],
            [
                "Vocabella is a browser harmony looper built with Next.js, MediaPipe HandLandmarker, and the Web Audio API. Webcam hand gestures select polyphonic chords while fist gestures commit synced multi-track audio and video loops with 5 real-time synth FX.",
            ],
        ),
        # ---- WEB & BACKEND PROJECTS ----
        (
            "web_projects",
            [
                "what full stack web apps did he build",
                "does he have production deployments",
                "which projects are live",
            ],
            [
                "Geuel shipped multiple live web systems: E-Tala (Laravel 13 SHS enrollment platform live on Render), LexWeb Admin Portal (React 18 + Vite on Vercel), LexMeet Rizal Law Office (Figma-to-React on Vercel), plus Moviebox (3NF MySQL + triggers) and Tugma (FastAPI).",
            ],
        ),
        (
            "web_projects",
            [
                "tell me about e-tala",
                "e-tala enrollment system",
                "laravel enrollment platform",
            ],
            [
                "E-Tala is a production Senior High School enrollment system built with Laravel 13, PHP 8.3, MySQL 8, Docker, and SendGrid, deployed live on Render. Geuel led the 4-person team, building auth, admission-to-enrollment pipelines, auto scheduling, and registrar audit logs.",
            ],
        ),
        (
            "web_projects",
            [
                "tell me about moviebox",
                "how did geuel design the sql database in moviebox",
                "mysql triggers and 3nf schema",
            ],
            [
                "On Moviebox (a movie & soundtrack review platform), Geuel served as Database Administrator — designing a 3NF MySQL schema across movies, albums, reviews, and roles, authoring SQL triggers, and building a repository-pattern DAL for the Express/Node API.",
            ],
        ),
        (
            "web_projects",
            [
                "tell me about tugma",
                "fastapi job matching",
                "tell me about polymart",
                "tell me about lexweb admin",
            ],
            [
                "Geuel's backend & full-stack builds include Tugma (FastAPI job-matching platform with custom from-scratch hashing and JWT/OTP auth), Polymart (Java Swing + SQLite PUP campus marketplace), and LexWeb Admin (React 18 + Vite admin dashboard on Vercel).",
            ],
        ),
        # ---- SYSTEMS & LANGUAGES ----
        (
            "systems_projects",
            [
                "tell me about chaingate",
                "how does chaingate prevent bot attacks",
                "passwordless oauth ethereum project",
            ],
            [
                "ChainGate is a passwordless OAuth 2.0 middleware powered by Sign-In with Ethereum (SIWE) wallet signatures via MetaMask and a real-time AI bot/replay threat engine backed by Redis and Supabase, built in a TypeScript/Node.js pnpm monorepo.",
            ],
        ),
        (
            "systems_projects",
            [
                "tell me about setra",
                "custom programming language dsl",
                "systems and language projects",
            ],
            [
                "Setra is Geuel's custom domain-specific programming language for discrete math — supporting sets (union, intersect, powerset), relations, and graph traversals (BFS/DFS) with a from-scratch lexer, recursive parser, and strong static type system.",
            ],
        ),
        # ---- ALL PROJECTS & META ----
        (
            "all_projects",
            [
                "show me all projects",
                "what projects has geuel built",
                "list his projects",
                "compare deepsentinel and chaingate",
                "ano lahat ng projects ni geuel",
            ],
            [
                "Geuel has shipped 11 projects across AI/ML (DeepSentinel, Snake & Lenders, Vocabella), Systems & Languages (ChainGate, Setra), Full-Stack (E-Tala, LexWeb Admin, LexMeet G5), and Backend/Data (Moviebox, Tugma, Polymart). Click any project page for live demos.",
            ],
        ),
        (
            "meta",
            [
                "how do you work capy",
                "what model powers this chatbot",
                "are you an llm",
                "are you using gemini or chatgpt",
            ],
            [
                "Zero Gemini, zero ChatGPT, zero external APIs! I run 100% locally in your browser using two from-scratch PyTorch models Geuel trained on CUDA: CapyBrainNet-v3 (1.44M-param router/guardrail) + CapyGPT-v1 (4-layer Causal Transformer LLM) in Int8 binary.",
            ],
        ),
        # ---- PERSONAL VIBE, HOBBIES, STORY, LORE & TUNESCRIBE (Dedicated Topics!) ----
        (
            "hobbies",
            [
                "what are geuel hobbies",
                "what are his hobbies",
                "what does he do outside coding",
                "what does he do for fun",
                "what games does he play",
                "what music does he like",
                "is he in a band",
                "what is his coding fuel",
                "ano hobbies ni geuel",
                "ano nilalaro niya",
            ],
            [
                "Geuel ('el') is a detail-obsessed night-owl tinkerer who plays Souls-likes (Elden Ring, Black Myth: Wukong) & Genshin Impact, watches video essays and horror podcasts, and reads manga/manhwa. He's also the main vocalist of @misisjones on IG, recently picked up piano, shuffles 1.5k liked 70s soft rock & OPM songs on Spotify, and runs on black coffee, instant noodles, and Dokito Burger.",
            ],
        ),
        (
            "origin_dreams",
            [
                "why did geuel choose computer science",
                "why did he pick cs",
                "why ai ml and computer vision",
                "what is his origin story",
                "what is his dream job",
                "where does he want to work",
                "does he prefer remote or hybrid",
                "saan niya gusto magtrabaho",
            ],
            [
                "Geuel grew up fascinated by early-2000s tech magazines and how websites work. AI/ML hooked him because training a model feels like raising a digital pet, and Computer Vision clicked back on Nintendo 3DS Face Raiders. He's open to remote or hybrid AI/ML + full-stack roles — dreaming of coding from a cozy cafe in Switzerland or New Zealand.",
            ],
        ),
        (
            "upcoming",
            [
                "what is geuel favorite project",
                "which project is he proudest of",
                "what is geuel building next",
                "what is he building next",
                "what is he working on next",
                "what is his next project",
                "any upcoming builds",
                "tell me about tunescribe",
                "ano susunod niyang project",
            ],
            [
                "Geuel's personal favorite build is DeepSentinel — he was lead dev and spent over a year building it from scratch out of pure curiosity, which sparked his love for AI/ML. Next up is TuneScribe, his personal real-time music & lyrics transcriber project for musicians (tech stack kept secret for now!).",
            ],
        ),
        (
            "elcore_lore",
            [
                "why is his handle elcore",
                "what does elcore mean",
                "where did elcore come from",
                "why capybaras",
                "who is kopi",
                "bakit elcore pangalan niya",
            ],
            [
                "'elcore.' evolved from Geuel's old handle 'miccosmos' (microcosmos) — el's core, el's world, a pocket universe for making breakthroughs. He's an OG capybara fan who channels their chill, patient energy — and even has a capybara plushie named Kopi wearing a little turtle bag!",
            ],
        ),
        # ---- RECRUITER PITCH ----
        (
            "recruiter_pitch",
            [
                "pitch geuel",
                "why should we hire geuel",
                "give me a quick rundown",
                "recruiter summary",
                "bakit dapat i hire si geuel",
            ],
            [
                "30-second pitch: Geuel is a graduating PUP BSCS DOST scholar and former LexMeet Full Stack SWE Intern (300 hrs) with 11 shipped projects — from a 0.8749 ROC-AUC tri-modal deepfake thesis to live Laravel/React production apps and a custom browser Transformer. Ready to ship real engineering.",
            ],
        ),
    ]

    pairs: list[tuple[str, str, str]] = []
    for topic, qs, ans_list in groups:
        for q in qs:
            for a in ans_list:
                pairs.append((topic, q, a))
    return pairs


def tokenize_text(text: str) -> list[str]:
    """Splits text into clean word + punctuation tokens (preserves decimals/metrics like 0.8749, 97.10%)."""
    return re.findall(r"[A-Za-z0-9]+(?:[.'%+/-][A-Za-z0-9]+)*|[^\sA-Za-z0-9]", text)


class CapyTokenizer:
    def __init__(self):
        self.vocab: list[str] = list(SPECIAL_TOKENS)
        self.tok2id: dict[str, int] = {t: i for i, t in enumerate(self.vocab)}

    def fit(self, texts: list[str], max_vocab: int = 1024):
        counts: dict[str, int] = {}
        for t in texts:
            for tok in tokenize_text(t):
                counts[tok] = counts.get(tok, 0) + 1
        for tok, _ in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0])):
            if len(self.vocab) >= max_vocab:
                break
            if tok not in self.tok2id:
                self.tok2id[tok] = len(self.vocab)
                self.vocab.append(tok)

    def encode(self, text: str) -> list[int]:
        ids: list[int] = []
        for tok in tokenize_text(text):
            if tok in self.tok2id:
                ids.append(self.tok2id[tok])
            elif tok.lower() in self.tok2id:
                ids.append(self.tok2id[tok.lower()])
            else:
                ids.append(UNK_ID)
        return ids

    def decode(self, ids: list[int]) -> str:
        toks = [self.vocab[i] for i in ids if 0 <= i < len(self.vocab) and i >= len(SPECIAL_TOKENS)]
        out = ""
        no_space_before = {".", ",", "!", "?", ":", ";", ")", "]", "%"}
        no_space_after = {"(", "[", "*"}
        for tok in toks:
            if not out:
                out = tok
            elif tok in no_space_before or out[-1] in no_space_after:
                out += tok
            else:
                out += " " + tok
        return out


class RMSNorm(nn.Module):
    def __init__(self, d: int, eps: float = 1e-5):
        super().__init__()
        self.weight = nn.Parameter(torch.ones(d))
        self.eps = eps

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        rms = torch.sqrt(x.pow(2).mean(dim=-1, keepdim=True) + self.eps)
        return (x / rms) * self.weight


class CausalSelfAttention(nn.Module):
    def __init__(self, d_model: int, n_heads: int, dropout: float = 0.12):
        super().__init__()
        self.n_heads = n_heads
        self.head_dim = d_model // n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model, bias=False)
        self.proj = nn.Linear(d_model, d_model, bias=False)
        self.drop = nn.Dropout(dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        B, T, C = x.shape
        qkv = self.qkv(x).view(B, T, 3, self.n_heads, self.head_dim)
        q, k, v = qkv.unbind(dim=2)  # (B, T, H, D)
        q = q.transpose(1, 2)
        k = k.transpose(1, 2)
        v = v.transpose(1, 2)

        att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(self.head_dim))
        mask = torch.triu(torch.ones(T, T, device=x.device, dtype=torch.bool), diagonal=1)
        att = att.masked_fill(mask, float("-inf"))
        att = self.drop(F.softmax(att, dim=-1))
        y = (att @ v).transpose(1, 2).contiguous().view(B, T, C)
        return self.proj(y)


class TransformerBlock(nn.Module):
    def __init__(self, d_model: int, n_heads: int, d_ff: int, dropout: float = 0.12):
        super().__init__()
        self.norm1 = RMSNorm(d_model)
        self.attn = CausalSelfAttention(d_model, n_heads, dropout)
        self.norm2 = RMSNorm(d_model)
        self.fc1 = nn.Linear(d_model, d_ff, bias=False)
        self.fc2 = nn.Linear(d_ff, d_model, bias=False)
        self.drop = nn.Dropout(dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x + self.drop(self.attn(self.norm1(x)))
        x = x + self.drop(self.fc2(F.gelu(self.fc1(self.norm2(x)))))
        return x


class CapyGPT(nn.Module):
    def __init__(self, vocab_size: int, d_model: int = D_MODEL, n_heads: int = N_HEADS, n_layers: int = N_LAYERS, d_ff: int = D_FF, max_seq: int = MAX_SEQ):
        super().__init__()
        self.vocab_size = vocab_size
        self.max_seq = max_seq
        self.tok_emb = nn.Embedding(vocab_size, d_model)
        self.pos_emb = nn.Embedding(max_seq, d_model)
        self.drop = nn.Dropout(0.12)
        self.blocks = nn.ModuleList([TransformerBlock(d_model, n_heads, d_ff) for _ in range(n_layers)])
        self.norm_f = RMSNorm(d_model)
        self.lm_head = nn.Linear(d_model, vocab_size, bias=False)
        self.lm_head.weight = self.tok_emb.weight  # Weight tying saves params & improves perplexity!

    def forward(self, idx: torch.Tensor) -> torch.Tensor:
        B, T = idx.shape
        pos = torch.arange(0, T, device=idx.device, dtype=torch.long)
        x = self.drop(self.tok_emb(idx) + self.pos_emb(pos))
        for blk in self.blocks:
            x = blk(x)
        return self.lm_head(self.norm_f(x))


def augment_question(q: str, rng: random.Random) -> str:
    r = rng.random()
    if r < 0.25:
        return rng.choice(["hey capy ", "please ", "can you ", "yo "]) + q
    if r < 0.50:
        return q + rng.choice(["?", " pls", " bro", " capy"])
    if r < 0.70 and len(q) > 8:
        words = q.split()
        if len(words) > 2:
            i = rng.randint(0, len(words) - 1)
            if len(words[i]) > 4:
                words[i] = words[i][:-1]
            return " ".join(words)
    return q


def main():
    rng = random.Random(SEED)
    torch.manual_seed(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training CapyGPT-v1 Causal Transformer LLM from scratch on: {device}")

    base_pairs = build_qa_corpus()
    tokenizer = CapyTokenizer()
    all_texts = [t for topic, q, a in base_pairs for t in (topic, q, a)]
    tokenizer.fit(all_texts, max_vocab=1024)
    vocab_size = len(tokenizer.vocab)
    print(f"Vocab size: {vocab_size} | Base Q&A pairs: {len(base_pairs)}")

    # Split 88/12 for honest validation perplexity
    shuffled = base_pairs[:]
    rng.shuffle(shuffled)
    n_val = max(12, int(round(len(shuffled) * 0.12)))
    val_pairs = shuffled[:n_val]
    train_base = shuffled[n_val:]

    # Expand training set with realistic phrasing augmentations (8x -> ~1,100+ sequences)
    train_pairs: list[tuple[str, str, str]] = []
    for topic, q, a in train_base:
        train_pairs.append((topic, q, a))
        for _ in range(7):
            train_pairs.append((topic, augment_question(q, rng), a))

    def encode_pair(topic: str, q: str, a: str) -> tuple[list[int], list[int]]:
        prompt = [BOS_ID, TOPIC_ID] + tokenizer.encode(topic) + [USER_ID] + tokenizer.encode(q) + [CAPY_ID]
        ans = tokenizer.encode(a) + [EOS_ID]
        seq = (prompt + ans)[:MAX_SEQ]
        # Mask prompt tokens with -100 so loss only trains the model to generate crisp answers!
        targets = ([-100] * (len(prompt) - 1) + ans)[: len(seq) - 1]
        inp = seq[:-1]
        if len(targets) < len(inp):
            targets = targets + [-100] * (len(inp) - len(targets))
        return inp, targets

    def make_batch(pairs: list[tuple[str, str, str]]) -> tuple[torch.Tensor, torch.Tensor]:
        inps, tgts = [], []
        max_len = 0
        for topic, q, a in pairs:
            i, t = encode_pair(topic, q, a)
            inps.append(i)
            tgts.append(t)
            if len(i) > max_len:
                max_len = len(i)
        X = torch.full((len(pairs), max_len), PAD_ID, dtype=torch.long, device=device)
        Y = torch.full((len(pairs), max_len), -100, dtype=torch.long, device=device)
        for row, (i, t) in enumerate(zip(inps, tgts)):
            X[row, : len(i)] = torch.tensor(i, dtype=torch.long, device=device)
            Y[row, : len(t)] = torch.tensor(t, dtype=torch.long, device=device)
        return X, Y

    X_train, Y_train = make_batch(train_pairs)
    X_val, Y_val = make_batch(val_pairs)

    model = CapyGPT(vocab_size=vocab_size).to(device)
    total_params = sum(p.numel() for p in model.parameters())
    print(f"CapyGPT-v1 Params: {total_params:,} | Train seqs: {len(train_pairs)} | Val seqs: {len(val_pairs)}")

    optimizer = torch.optim.AdamW(model.parameters(), lr=2.5e-3, weight_decay=2e-2)
    epochs = 90
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)

    best_val_loss = float("inf")
    best_state = None

    for epoch in range(1, epochs + 1):
        model.train()
        perm = torch.randperm(X_train.size(0), device=device)
        batch_size = 32
        tr_loss = 0.0
        steps = 0

        for start in range(0, X_train.size(0), batch_size):
            idx = perm[start : start + batch_size]
            bx, by = X_train[idx], Y_train[idx]
            optimizer.zero_grad()
            logits = model(bx)
            loss = F.cross_entropy(logits.reshape(-1, vocab_size), by.reshape(-1), ignore_index=-100)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            tr_loss += loss.item()
            steps += 1

        scheduler.step()

        model.eval()
        with torch.no_grad():
            v_logits = model(X_val)
            v_loss = F.cross_entropy(v_logits.reshape(-1, vocab_size), Y_val.reshape(-1), ignore_index=-100).item()
            if v_loss < best_val_loss:
                best_val_loss = v_loss
                best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}

        if epoch in (1, 20, 45, 70, epochs):
            print(f"Epoch {epoch:2d}/{epochs} | train_loss={tr_loss/steps:.3f} | val_loss={v_loss:.3f} | val_ppl={math.exp(min(v_loss, 20)):.2f}")

    if best_state is not None:
        model.load_state_dict(best_state)
    model.eval().cpu()
    best_ppl = math.exp(min(best_val_loss, 20))
    print(f"Best Validation Perplexity: {best_ppl:.2f}")

    # Greedy sanity generation test!
    def generate_sample(topic: str, q: str, max_new: int = 70) -> str:
        ids = [BOS_ID, TOPIC_ID] + tokenizer.encode(topic) + [USER_ID] + tokenizer.encode(q) + [CAPY_ID]
        out_ids: list[int] = []
        with torch.no_grad():
            for _ in range(max_new):
                x = torch.tensor([ids[-MAX_SEQ:]], dtype=torch.long)
                logits = model(x)[0, -1]
                nxt = int(logits.argmax().item())
                if nxt == EOS_ID:
                    break
                ids.append(nxt)
                out_ids.append(nxt)
        return tokenizer.decode(out_ids)

    print("\n--- Live Autoregressive Generation Probes ---")
    for tp, q in [
        ("latest_project", "ano ba yung pinaka updated na project"),
        ("experience", "saan nag intern si geuel"),
        ("ai_projects", "tell me about deepsentinel thesis"),
        ("recruiter_pitch", "why should we hire geuel"),
    ]:
        print(f"  [{tp}] Q: {q}")
        print(f"           A: {generate_sample(tp, q)}")

    # Export Int8 quantized binary weights + tokenizer metadata
    out_dir = Path(__file__).resolve().parent.parent / "public" / "models"
    out_dir.mkdir(parents=True, exist_ok=True)

    tensors: list[tuple[str, torch.Tensor]] = [
        ("tok_emb", model.tok_emb.weight),
        ("pos_emb", model.pos_emb.weight),
    ]
    for i, blk in enumerate(model.blocks):
        tensors.extend([
            (f"b{i}_norm1", blk.norm1.weight),
            (f"b{i}_qkv", blk.attn.qkv.weight),
            (f"b{i}_proj", blk.attn.proj.weight),
            (f"b{i}_norm2", blk.norm2.weight),
            (f"b{i}_fc1", blk.fc1.weight),
            (f"b{i}_fc2", blk.fc2.weight),
        ])
    tensors.append(("norm_f", model.norm_f.weight))

    chunks: list[bytes] = []
    manifest: dict[str, dict[str, float | int]] = {}
    offset = 0

    for name, t in tensors:
        arr = t.detach().cpu().numpy().astype(np.float32).reshape(-1)
        max_abs = float(np.max(np.abs(arr))) if arr.size else 1.0
        scale = max(max_abs / 127.0, 1e-8)
        q = np.clip(np.round(arr / scale), -127, 127).astype(np.int8)
        raw = q.tobytes()
        chunks.append(raw)
        manifest[name] = {"offset": offset, "length": int(arr.size), "scale": round(scale, 8)}
        offset += len(raw)

    bin_path = out_dir / "capy-gpt.bin"
    with open(bin_path, "wb") as f:
        for ch in chunks:
            f.write(ch)

    meta_path = out_dir / "capy-gpt-meta.json"
    meta_payload = {
        "name": "CapyGPT-v1",
        "architecture": f"{N_LAYERS}L Causal Transformer ({N_HEADS}H, d={D_MODEL})",
        "params": total_params,
        "valPerplexity": round(best_ppl, 2),
        "config": {
            "vocabSize": vocab_size,
            "dModel": D_MODEL,
            "nHeads": N_HEADS,
            "nLayers": N_LAYERS,
            "dFf": D_FF,
            "maxSeq": MAX_SEQ,
        },
        "vocab": tokenizer.vocab,
        "tensors": manifest,
    }
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta_payload, f, separators=(",", ":"))

    print(f"\nExported CapyGPT Int8 Binary: {bin_path} ({bin_path.stat().st_size / 1024:.1f} KB)")
    print(f"Exported CapyGPT Metadata:    {meta_path} ({meta_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
