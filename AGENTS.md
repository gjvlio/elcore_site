# AGENTS.md — Shared Multi-Agent Instructions

This project uses the local **Starter Brain** knowledge bank at `d:\Documents\Programming\starter-brain\`.

## Mandatory Multi-Agent Protocol

1. **Check shared state first:** Read `.starter-brain.md` in this repository root (if present) before asking questions or proposing changes. Never re-ask intake questions that are already answered there.
2. **If `.starter-brain.md` is missing or empty:** Follow `d:\Documents\Programming\starter-brain\00-PROJECT-INTAKE.md` — auto-detect what you can from this repo, ask only the remaining relevant questions (in 2 short waves), and propose a tailored `Do Now / Before Launch / Later / Skip` plan.
3. **Stay lightweight (Lazy-Load):** Never read the entire `starter-brain` directory at once. Open only `00-PROJECT-INTAKE.md` plus the 1–3 domain files triggered by this project's actual stack and scale.
4. **Ground every claim (No Hallucinations):** Only report gaps or completions verified via actual `file:line` reads or command output; mark unchecked items `Unverified` and adapt snippets to this repo's real dependencies.
5. **User is the final decision-maker:** Always ask for explicit approval before applying patterns, adding dependencies, or changing architecture.
6. **Keep multi-agent handoff clean:** Whenever the user approves, skips, defers, or completes an item, update `.starter-brain.md` (with `file:line` evidence) so other AI agents/models (Antigravity, Claude Code, Cursor, Codex, Copilot) stay seamlessly in sync.
