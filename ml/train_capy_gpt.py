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
                "Geuel (friends call him 'el') is a graduating Computer Science senior at PUP and a DOST scholar from San Pedro, Laguna. He recently interned as a software developer at LexMeet, and loves building smart AI tools, clean websites, and fun side projects like me!",
                "That's Geuel John Rivera — aka elcore. He's a graduating CS student at PUP, DOST scholar, and former LexMeet developer intern who loves tinkering with AI, camera-vision apps, and full-stack websites.",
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
                "Si Geuel ('el') ay graduating Computer Science student sa PUP, DOST scholar, at dating developer intern sa LexMeet. Taga San Pedro, Laguna siya at mahilig gumawa ng mga AI apps, websites, at mga cool na side projects tulad ko!",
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
                "Geuel spent 300 hours as a Software Developer Intern at LexMeet Inc. in Pasig (July-Sept 2026). He built 7+ live web pages, helped create their main admin dashboard, and tracked down 18+ bugs across 4 engineering teams!",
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
                "Nag-intern si Geuel ng 300 hours sa LexMeet Inc. sa Pasig (July-Sept 2026). Gumawa siya ng 7+ live web pages, nag-build ng admin dashboard, at nag-ayos ng 18+ bugs kasama ang 4 dev teams!",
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
                "Yep! He led a 4-person team building E-Tala (a real school enrollment website that's live today), led a sub-team for Polymart, and helped coordinate bug-fixing across 4 teams during his LexMeet internship.",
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
                "He's a graduating BS Computer Science student at PUP (Class of 2027) and a DOST Merit Scholar! Outside class, he hangs out and learns with AWS Cloud Club PUP and Google Developer Groups PUP.",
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
                "BS Computer Science student si Geuel sa PUP (graduating 2027) at DOST Merit Scholar! Active din siya sa AWS Cloud Club PUP at Google Developer Groups PUP.",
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
                "He's comfortable on both sides of the fence — Python & PyTorch for AI and camera-vision apps, plus React, Next.js, TypeScript, Laravel, FastAPI, and SQL databases for full websites. Basically, he can build the brains AND the interface.",
            ],
        ),
        (
            "skills",
            [
                "marunong ba si geuel mag python at react",
                "ano mga tech stack ni geuel",
            ],
            [
                "Oo naman! Gamay niya ang Python at PyTorch para sa AI, tapos React, Next.js, TypeScript, Laravel, FastAPI, at databases para sa mga websites. Kayang-kaya niya pareho ang frontend at backend.",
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
                "Geuel is open to software engineering, web dev, and AI/ML roles! Best way to reach him is email at gjrvlio.dev@gmail.com — or you can check his GitHub (@gjvlio) and grab his Resume PDF right here.",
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
                "His newest flagship builds are DeepSentinel (an AI detector that catches deepfake videos), ChainGate (password-free wallet login with an AI bot blocker), and E-Tala (a live online enrollment system for a senior high school).",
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
                "Pinakabagong flagship projects ni Geuel: DeepSentinel (AI na nakakahuli ng deepfake videos), ChainGate (passwordless login na may AI anti-bot), at E-Tala (live online enrollment website para sa senior high school).",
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
                "His favorite AI & camera-vision builds are DeepSentinel (spots deepfake videos by reading voice + face cues), Snake & Lenders (a smart game-playing AI you can battle in your browser), and Vocabella (wave your hands on webcam to play chords and loop songs!).",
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
                "DeepSentinel is Geuel's college thesis and personal favorite! It spots AI deepfake videos by checking if someone's voice tone, words, and facial expressions actually match up — catching 97% of tough lip-sync fakes.",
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
                "Snake & Lenders is a strategic twist on Snakes & Ladders where you spend points to sabotage opponents! Geuel trained a game-playing AI over 1.5 million practice steps that beats the standard bot 61.5% of the time — and you can actually play it right on this site.",
            ],
        ),
        (
            "ai_projects",
            [
                "tell me about vocabella",
                "hand tracking mediapipe project",
            ],
            [
                "Vocabella turns your webcam into a musical instrument! You move and pinch your hands in the air to pick piano chords, then close your fist to record and layer synced vocal + video loops right in the browser.",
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
                "Yes, he has real live sites! Check out E-Tala (a senior high school enrollment portal), LexWeb Admin & Rizal Law Office (built during his LexMeet internship), plus Moviebox (movie review app) and Tugma (a job-matching site).",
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
                "E-Tala is a live online enrollment platform for a senior high school! Geuel led a 4-person team to build the whole flow — from student applications and document uploads to automatic class schedules and registrar approvals.",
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
                "Moviebox is a movie and soundtrack review platform where Geuel managed the entire database — organizing movies, soundtracks, actors, and user reviews cleanly in MySQL so everything stays fast and consistent.",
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
                "He also built Tugma (a Filipino job-matching app with custom search speedups), Polymart (a desktop marketplace app for PUP students to schedule campus meetups), and LexWeb Admin (an operations dashboard for LexMeet).",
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
                "ChainGate lets websites log people in securely using a crypto wallet instead of passwords — paired with a real-time AI guard that spots and blocks bots or fake login attempts.",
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
                "Setra is Geuel's very own mini programming language! He designed it from scratch so students can write clean, readable code for discrete math problems like sets, relations, and graph paths.",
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
                "Geuel has 11 shipped projects covering AI & camera vision (DeepSentinel, Snake & Lenders, Vocabella), security & custom languages (ChainGate, Setra), and live websites (E-Tala, LexWeb Admin, Moviebox, Tugma, Polymart). Tap any link to watch real demos!",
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
                "Zero ChatGPT, zero Gemini, zero paid APIs! Geuel actually trained my little brain from scratch in PyTorch so I run 100% right inside your browser — fast, private, and completely free.",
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
                "Geuel is a night-owl tinkerer! Outside coding, he sings in a band (@misisjones), plays games like Elden Ring and Wukong, and binges video essays and manga. Tap a tag below if you want details on his music, games, or food!",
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
                "He got hooked on tech from early-2000s gadget magazines and wanting to know how websites work behind the scenes. AI clicked because training a model feels like raising a digital pet, and camera vision sparked from Nintendo 3DS Face Raiders! His dream is remote/hybrid AI & web work from a cozy cafe in Switzerland or New Zealand.",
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
                "His personal favorite build is DeepSentinel — he led the project for over a year and learned AI from scratch doing it! Next up is TuneScribe, a personal project that listens to music and transcribes chords, riffs, and lyrics in real time for band players (keeping the tech stack secret for now!).",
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
                "'elcore.' came from his old handle 'miccosmos' (microcosmos) — basically el's core, el's pocket universe for building cool things! He's an OG capybara fan who loves their chill, unbothered vibe, and even has a capybara plushie named Kopi wearing a tiny turtle bag.",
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
                "Quick 30-second pitch: Geuel is a graduating PUP CS senior, DOST scholar, and former LexMeet developer intern (300 hrs) with 11 real shipped projects — from a 97%-accurate deepfake detector to live school & admin websites, plus his own custom browser AI. Curious, detail-oriented, and ready to ship.",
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
