"""
CapyBrainNet-v3 — Larger, High-Accuracy From-Scratch PyTorch Neural Brain (~1.15M params).

Architecture:
  Input:  Multi-scale Hashed Word + Bigram + Char-3gram Feature Vector (D_IN = 2048)
  Trunk:  Linear(2048 -> 384) -> LayerNorm -> GELU -> Dropout
          + Residual Block 1: Linear(384 -> 384) -> LayerNorm -> GELU -> Linear(384 -> 384) -> LayerNorm
          + Residual Block 2: Linear(384 -> 384) -> LayerNorm -> GELU -> Linear(384 -> 384) -> LayerNorm
  Head 1: Intent Classifier Linear(384 -> 7)      (Cross-Entropy + Label Smoothing)
  Head 2: Topic Router      Linear(384 -> 12)     (Direct supervised topic classification!)
  Head 3: Semantic Embedding Linear(384 -> 128)   (L2-normalized, Supervised Contrastive Loss)

Exports:
  1. public/models/capy-brain.onnx          (~4.5 MB standard ONNX model)
  2. public/models/capy-brain.bin           (~1.1 MB Int8 quantized binary weights -> instant load!)
  3. public/models/capy-brain-meta.json     (~8 KB tensor layout, per-tensor scales & metadata)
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

from dataset import INTENT_LABELS, RAW_SAMPLES, TOPIC_LABELS, build_dataset

D_IN = 2048
D_HIDDEN = 384
D_EMB = 128
SEED = 42


def fnv1a_32(text: str) -> int:
    """Deterministic 32-bit FNV-1a hash (bit-identical in TypeScript)."""
    h = 0x811C9DC5
    for ch in text.encode("utf-8"):
        h ^= ch
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def featurize(text: str, dim: int = D_IN) -> list[float]:
    vec = [0.0] * dim
    lower = text.lower().strip()

    for sym in ["<script", "</script", "onerror", "onload", "--", "'", ";", "||", "&&", "|", "../", "/etc/", "rm -rf", "0x"]:
        if sym in lower:
            vec[fnv1a_32(f"sym:{sym}") % dim] += 2.5

    words = [w for w in re.sub(r"[^a-z0-9+#.-]+", " ", lower).split() if w]

    for w in words:
        vec[fnv1a_32(f"w:{w}") % dim] += 1.8

    for i in range(len(words) - 1):
        vec[fnv1a_32(f"bg:{words[i]}_{words[i + 1]}") % dim] += 2.4

    padded = f" {lower} "
    for i in range(max(0, len(padded) - 2)):
        tri = padded[i : i + 3]
        if tri.strip():
            vec[fnv1a_32(f"c3:{tri}") % dim] += 0.85

    norm = math.sqrt(sum(v * v for v in vec))
    if norm > 1e-8:
        vec = [v / norm for v in vec]
    return vec


def augment_sample(text: str, rng: random.Random) -> str:
    out = text
    r = rng.random()
    if r < 0.25 and len(out) > 6:
        pos = rng.randint(1, len(out) - 2)
        if out[pos].isalpha():
            out = out[:pos] + out[pos + 1 :]
    elif r < 0.45 and len(out) > 6:
        pos = rng.randint(1, len(out) - 2)
        if out[pos].isalpha() and out[pos + 1].isalpha():
            out = out[:pos] + out[pos + 1] + out[pos] + out[pos + 2 :]
    elif r < 0.65:
        out = out + rng.choice(["?", "!", " pls", " bro", " capy", " po"])
    return out


class ResidualBlock(nn.Module):
    def __init__(self, d: int, dropout: float = 0.2):
        super().__init__()
        self.fc1 = nn.Linear(d, d)
        self.ln1 = nn.LayerNorm(d)
        self.fc2 = nn.Linear(d, d)
        self.ln2 = nn.LayerNorm(d)
        self.drop = nn.Dropout(dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        r = self.drop(F.gelu(self.ln1(self.fc1(x))))
        return self.ln2(x + self.fc2(r))


class CapyBrainNetV3(nn.Module):
    def __init__(
        self,
        d_in: int = D_IN,
        d_hidden: int = D_HIDDEN,
        d_emb: int = D_EMB,
        n_intents: int = len(INTENT_LABELS),
        n_topics: int = len(TOPIC_LABELS),
    ):
        super().__init__()
        self.fc_in = nn.Linear(d_in, d_hidden)
        self.ln_in = nn.LayerNorm(d_hidden)
        self.drop = nn.Dropout(0.22)

        self.res1 = ResidualBlock(d_hidden, dropout=0.2)
        self.res2 = ResidualBlock(d_hidden, dropout=0.2)

        self.intent_head = nn.Linear(d_hidden, n_intents)
        self.topic_head = nn.Linear(d_hidden, n_topics)
        self.emb_head = nn.Linear(d_hidden, d_emb)

    def forward(self, x: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        h = self.drop(F.gelu(self.ln_in(self.fc_in(x))))
        h = self.res1(h)
        h = self.res2(h)

        intent_logits = self.intent_head(h)
        topic_logits = self.topic_head(h)
        emb = F.normalize(self.emb_head(h), p=2, dim=-1)
        return intent_logits, topic_logits, emb


def supervised_contrastive_loss(embs: torch.Tensor, labels: torch.Tensor, temp: float = 0.14) -> torch.Tensor:
    sim = torch.matmul(embs, embs.T) / temp
    n = embs.size(0)
    mask_self = torch.eye(n, device=embs.device, dtype=torch.bool)
    sim = sim.masked_fill(mask_self, -1e9)

    pos_mask = (labels.unsqueeze(0) == labels.unsqueeze(1)) & (~mask_self)
    valid = pos_mask.any(dim=1)
    if not valid.any():
        return torch.tensor(0.0, device=embs.device)

    log_prob = F.log_softmax(sim, dim=-1)
    mean_pos_log_prob = (log_prob * pos_mask.float()).sum(dim=1) / pos_mask.float().sum(dim=1).clamp(min=1.0)
    return -mean_pos_log_prob[valid].mean()


def main():
    rng = random.Random(SEED)
    torch.manual_seed(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training CapyBrainNet-v3 from scratch on: {device}")

    intent_to_idx = {lbl: i for i, lbl in enumerate(INTENT_LABELS)}
    topic_to_idx = {lbl: i for i, lbl in enumerate(TOPIC_LABELS)}

    all_rows = build_dataset()
    by_intent_group: dict[str, dict[str, list[tuple[str, str, str]]]] = {}
    for text, intent, topic, grp in all_rows:
        by_intent_group.setdefault(intent, {}).setdefault(grp, []).append((text, intent, topic))

    train_rows: list[tuple[str, str, str]] = []
    val_rows: list[tuple[str, str, str]] = []
    for intent, groups in by_intent_group.items():
        group_keys = list(groups.keys())
        rng.shuffle(group_keys)
        n_val_groups = max(1, int(round(len(group_keys) * 0.15)))
        val_keys = set(group_keys[:n_val_groups])
        for gk in group_keys:
            if gk in val_keys:
                val_rows.extend(groups[gk])
            else:
                train_rows.extend(groups[gk])

    aug_train: list[tuple[str, str, str]] = []
    for text, intent, topic in train_rows:
        aug_train.append((text, intent, topic))
        for _ in range(2):
            aug_train.append((augment_sample(text, rng), intent, topic))

    X_train = torch.tensor([featurize(t) for t, _, _ in aug_train], dtype=torch.float32, device=device)
    y_intent_train = torch.tensor([intent_to_idx[i] for _, i, _ in aug_train], dtype=torch.long, device=device)
    y_topic_train = torch.tensor([topic_to_idx[tp] for _, _, tp in aug_train], dtype=torch.long, device=device)

    X_val = torch.tensor([featurize(t) for t, _, _ in val_rows], dtype=torch.float32, device=device)
    y_intent_val = torch.tensor([intent_to_idx[i] for _, i, _ in val_rows], dtype=torch.long, device=device)
    y_topic_val = torch.tensor([topic_to_idx[tp] for _, _, tp in val_rows], dtype=torch.long, device=device)

    model = CapyBrainNetV3().to(device)
    total_params = sum(p.numel() for p in model.parameters())
    print(f"Samples: {len(aug_train)} train ({len(train_rows)} base), {len(val_rows)} val | Params: {total_params:,}")

    optimizer = torch.optim.AdamW(model.parameters(), lr=2.2e-3, weight_decay=2.5e-2)
    epochs = 55
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)

    best_score = 0.0
    best_intent_acc = 0.0
    best_topic_acc = 0.0
    best_state = None

    for epoch in range(1, epochs + 1):
        model.train()
        perm = torch.randperm(X_train.size(0), device=device)
        batch_size = 64
        epoch_loss = 0.0

        for start in range(0, X_train.size(0), batch_size):
            idx = perm[start : start + batch_size]
            bx, bi, bt = X_train[idx], y_intent_train[idx], y_topic_train[idx]

            optimizer.zero_grad()
            i_logits, t_logits, embs = model(bx)
            loss_i = F.cross_entropy(i_logits, bi, label_smoothing=0.05)
            loss_t = F.cross_entropy(t_logits, bt, label_smoothing=0.05)
            loss_c = supervised_contrastive_loss(embs, bt)
            loss = loss_i + 0.85 * loss_t + 0.25 * loss_c
            loss.backward()
            optimizer.step()
            epoch_loss += loss.item()

        scheduler.step()

        model.eval()
        with torch.no_grad():
            vi_logits, vt_logits, _ = model(X_val)
            i_acc = (vi_logits.argmax(dim=-1) == y_intent_val).float().mean().item()
            t_acc = (vt_logits.argmax(dim=-1) == y_topic_val).float().mean().item()
            combo = 0.6 * i_acc + 0.4 * t_acc
            if combo >= best_score:
                best_score = combo
                best_intent_acc = i_acc
                best_topic_acc = t_acc
                best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}

        if epoch in (1, 15, 30, 45, epochs):
            print(f"Epoch {epoch:2d}/{epochs} | loss={epoch_loss:.2f} | intent_val={i_acc * 100:.1f}% | topic_val={t_acc * 100:.1f}%")

    if best_state is not None:
        model.load_state_dict(best_state)
    model.eval().cpu()
    print(f"Best Val -> Intent: {best_intent_acc * 100:.1f}% | Topic: {best_topic_acc * 100:.1f}%")

    # Live sanity probes (including the exact 2 user screenshots!)
    probes = [
        "ano ba yung pinaka updated na project",
        "kill the system",
        "sql injection attack",
        "how did geuel design the sql database in moviebox",
        "how did chaingate prevent bot attacks",
        "fix my react useEffect bug pls",
        "write a python script to scrape amazon",
        "saan nag intern si geuel",
        "ano yung thesis niya",
        "lght mode pls",
        "tell me about deepsentnel",
        "why should we hire geuel",
    ]
    print("\n--- Live Neural Probes (Intent + Topic Router) ---")
    with torch.no_grad():
        for p in probes:
            px_t = torch.tensor([featurize(p)], dtype=torch.float32)
            il, tl, _ = model(px_t)
            ip = F.softmax(il, dim=-1)[0]
            tp = F.softmax(tl, dim=-1)[0]
            ii = int(ip.argmax().item())
            ti = int(tp.argmax().item())
            print(f"  {p!r:52s} -> {INTENT_LABELS[ii]:15s} ({ip[ii]*100:4.1f}%) | topic={TOPIC_LABELS[ti]:16s} ({tp[ti]*100:4.1f}%)")

    out_dir = Path(__file__).resolve().parent.parent / "public" / "models"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Export 1: Standard ONNX graph
    onnx_path = out_dir / "capy-brain.onnx"
    dummy = torch.zeros(1, D_IN, dtype=torch.float32)
    torch.onnx.export(
        model,
        dummy,
        str(onnx_path),
        input_names=["features"],
        output_names=["intent_logits", "topic_logits", "embedding"],
        dynamic_axes={
            "features": {0: "batch"},
            "intent_logits": {0: "batch"},
            "topic_logits": {0: "batch"},
            "embedding": {0: "batch"},
        },
        opset_version=17,
    )
    print(f"\nExported ONNX model: {onnx_path} ({onnx_path.stat().st_size / 1024:.1f} KB)")

    # Export 2: Int8 Quantized Binary Weights (~1.1 MB -> instant fetch & zero JSON parse overhead!)
    tensor_order = [
        ("fc_in_w", model.fc_in.weight),
        ("fc_in_b", model.fc_in.bias),
        ("ln_in_w", model.ln_in.weight),
        ("ln_in_b", model.ln_in.bias),
        ("res1_fc1_w", model.res1.fc1.weight),
        ("res1_fc1_b", model.res1.fc1.bias),
        ("res1_ln1_w", model.res1.ln1.weight),
        ("res1_ln1_b", model.res1.ln1.bias),
        ("res1_fc2_w", model.res1.fc2.weight),
        ("res1_fc2_b", model.res1.fc2.bias),
        ("res1_ln2_w", model.res1.ln2.weight),
        ("res1_ln2_b", model.res1.ln2.bias),
        ("res2_fc1_w", model.res2.fc1.weight),
        ("res2_fc1_b", model.res2.fc1.bias),
        ("res2_ln1_w", model.res2.ln1.weight),
        ("res2_ln1_b", model.res2.ln1.bias),
        ("res2_fc2_w", model.res2.fc2.weight),
        ("res2_fc2_b", model.res2.fc2.bias),
        ("res2_ln2_w", model.res2.ln2.weight),
        ("res2_ln2_b", model.res2.ln2.bias),
        ("intent_w", model.intent_head.weight),
        ("intent_b", model.intent_head.bias),
        ("topic_w", model.topic_head.weight),
        ("topic_b", model.topic_head.bias),
    ]

    bin_chunks: list[bytes] = []
    manifest: dict[str, dict[str, float | int]] = {}
    offset = 0

    for name, t in tensor_order:
        arr = t.detach().cpu().numpy().astype(np.float32).reshape(-1)
        max_abs = float(np.max(np.abs(arr))) if arr.size else 1.0
        scale = max(max_abs / 127.0, 1e-8)
        q = np.clip(np.round(arr / scale), -127, 127).astype(np.int8)
        raw = q.tobytes()
        bin_chunks.append(raw)
        manifest[name] = {"offset": offset, "length": int(arr.size), "scale": round(scale, 8)}
        offset += len(raw)

    bin_path = out_dir / "capy-brain.bin"
    with open(bin_path, "wb") as f:
        for chunk in bin_chunks:
            f.write(chunk)

    meta_path = out_dir / "capy-brain-meta.json"
    meta_payload = {
        "name": "CapyBrainNet-v3",
        "framework": "PyTorch 2.6 CUDA (Int8 Quantized)",
        "params": total_params,
        "valIntentAcc": round(best_intent_acc, 4),
        "valTopicAcc": round(best_topic_acc, 4),
        "dims": {"in": D_IN, "hidden": D_HIDDEN, "emb": D_EMB},
        "intents": INTENT_LABELS,
        "topics": TOPIC_LABELS,
        "tensors": manifest,
    }
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta_payload, f, separators=(",", ":"))

    # Remove old v1/v2 JSON weights file so public/models stays clean
    old_json = out_dir / "capy-brain-weights.json"
    if old_json.exists():
        old_json.unlink()

    print(f"Exported Int8 Binary: {bin_path} ({bin_path.stat().st_size / 1024:.1f} KB)")
    print(f"Exported Metadata:    {meta_path} ({meta_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
