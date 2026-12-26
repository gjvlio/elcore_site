export type ProjectCategory = "AI / ML" | "Full-Stack" | "Systems & Languages" | "Backend & Data"

export interface ProjectGalleryItem {
  src: string
  caption: string
}

export interface Project {
  slug: string
  title: string
  role: string
  period: string
  category: ProjectCategory
  summary: string
  description: string
  metrics?: string[]
  highlights: string[]
  techStack: string[]
  /** Path to a demo video/image/svg in /public. */
  preview: string
  /** Set to "portrait" for phone/vertical recordings so they aren't cropped in 16:9 frames. */
  previewOrientation?: "landscape" | "portrait"
  /** Optional extra figures/architecture diagrams shown on the detail page. */
  gallery?: ProjectGalleryItem[]
  github?: string
  demo?: string
  /** Embeddable URL (e.g. HF Space) — enables an in-site playable iframe. */
  playUrl?: string
}

export const projectCategories: Array<"All" | ProjectCategory> = [
  "All",
  "AI / ML",
  "Full-Stack",
  "Systems & Languages",
  "Backend & Data",
]

export const getProject = (slug: string) => projects.find((p) => p.slug === slug)

// Featured order: first 4 show on the homepage; all show on /projects.
export const projects: Project[] = [
  {
    slug: "deepsentinel",
    preview: "/projects/deepsentinel.mp4",
    gallery: [
      {
        src: "/projects/deepsentinel-architecture.svg",
        caption: "Complete tri-modal system architecture — Wav2Vec 2.0, Whisper+BERT, ViT+GRU & 299-D CBP bottleneck",
      },
      {
        src: "/projects/deepsentinel-roc.png",
        caption: "Multi-model ROC curves on FakeAVCeleb v1.2 (N = 700): DeepSentinel 0.8749 AUC vs. baselines",
      },
      {
        src: "/projects/deepsentinel-breakdown.png",
        caption: "Per-manipulation attack breakdown — 97.10% on FSGAN-Wav2Lip and 96.55% on Faceswap-Wav2Lip",
      },
    ],
    title: "DeepSentinel",
    role: "ML / Computer Vision Researcher (Undergraduate Thesis)",
    period: "2026",
    category: "AI / ML",
    metrics: ["0.8749 ROC-AUC", "97.10% Compound Attacks", "3 Modalities"],
    summary:
      "Tri-modal deepfake forensics framework using Compact Bilinear Pooling and cross-modal emotion mismatch.",
    description:
      "Undergraduate BSCS thesis at PUP tackling generative deepfakes at the behavioral and affective level. Genuine speech exhibits natural synchrony across voice prosody, spoken semantics, and facial micro-expressions, whereas decoupled audio-visual deepfake pipelines introduce measurable emotional discordance. DeepSentinel fuses Wav2Vec 2.0, Whisper + BERT, and ViT-Base + Temporal GRU through a 299-D hybrid Compact Bilinear Pooling bottleneck with an auxiliary sarcasm safeguard — outperforming ACE-Net, LipForensics, MesoNet-4, and XceptionNet on FakeAVCeleb v1.2 (N = 700).",
    highlights: [
      "Achieved 0.8749 ROC-AUC (95% bootstrap CI [0.8478, 0.8992], 100% win rate vs. ACE-Net across 2,000 resamples) and 79.71% accuracy on FakeAVCeleb v1.2.",
      "Reached 97.10% accuracy on FSGAN-Wav2Lip and 96.55% on Faceswap-Wav2Lip compound attacks, with 88.29% of clips in decisive High-Confidence tiers.",
      "Built tri-modal affective encoders (Wav2Vec 2.0, Whisper + BERT, ViT-Base + Temporal GRU) beating CREMA-D human audio (+28.07 pp) and visual (+4.27 pp) raters on N = 738 unseen speakers.",
      "Added an auxiliary sarcasm head trained on MUStARD (0.7007 unseen AUC) and speaker-disjoint channel adaptation to reduce false positives on intentional irony and YouTube codecs.",
    ],
    techStack: ["PyTorch", "Wav2Vec 2.0", "Whisper", "BERT", "ViT-Base", "Temporal GRU", "OpenCV", "Python"],
    github: "https://github.com/gjvlio/DeepSentinel_public",
  },
  {
    slug: "chaingate",
    preview: "/projects/chaingate.mp4",
    title: "ChainGate",
    role: "Full-Stack & Security Engineer",
    period: "2026",
    category: "Systems & Languages",
    metrics: ["Passwordless OAuth 2.0", "SIWE + ECDSA", "AI Threat Engine"],
    summary:
      "Passwordless OAuth 2.0 middleware powered by Sign-In with Ethereum (SIWE) and an AI-driven threat engine.",
    description:
      "A secure, passwordless authentication middleware that lets third-party web apps adopt Ethereum wallet sign-in through standard OAuth 2.0 flows. ChainGate replaces password databases with cryptographic Sign-In with Ethereum (SIWE) challenges, pairs every authorization step with a real-time AI bot/threat detection engine backed by Redis and Supabase, and ships a developer dashboard plus an end-to-end demo client for testing OAuth app registration and live security telemetry.",
    highlights: [
      "Implemented an OAuth 2.0 authorization server with application registration, client credentials, redirect URI validation, and JWT token issuance.",
      "Integrated Sign-In with Ethereum (SIWE) wallet signatures via MetaMask for passwordless, cryptographically verified sessions.",
      "Built a real-time AI security engine and developer analytics dashboard tracking blocked bot/replay attempts and live threat metrics.",
      "Structured as a TypeScript/Node.js pnpm monorepo (backend, frontend dashboard, and demo client) backed by Supabase and Redis.",
    ],
    techStack: ["TypeScript", "Node.js", "OAuth 2.0", "SIWE / Web3", "Redis", "Supabase", "React", "pnpm"],
    github: "https://github.com/gjvlio/ChainGate",
  },
  {
    slug: "e-tala",
    preview: "/projects/e-tala.mp4",
    title: "E-Tala Enrollment System",
    role: "Full-Stack Developer (Project Lead)",
    period: "May 2026 – June 2026",
    category: "Full-Stack",
    metrics: ["Live in Production", "4-Person Team Lead", "Laravel 13"],
    summary: "Live Laravel enrollment platform for a senior high school — admission to records, in production.",
    description:
      "A web-based Senior High School enrollment system (Laravel 13) for Cabrivex International SHS, live in production on Render. It models the full DepEd-style journey: applicants register, verify email, and complete a multi-step application (personal info, education background, document uploads); registrars then qualify, waitlist, or return them. Admitted students enroll per semester, get auto-generated class schedules, and track sections, subjects, grades, and records — all behind role-isolated student and registrar portals.",
    highlights: [
      "Led a 4-person team as project lead, owning scaffolding, authentication, enrollment core, mail services, and deployment.",
      "Built secure auth on Laravel Breeze: email verification, two-factor, forced first-login password change, and role-based middleware separating student and registrar portals.",
      "Implemented the admission → enrollment pipeline: application wizard with document uploads, registrar review (qualify / waitlist / return), capacity-based slotting, auto schedule generation, 100-point grade encoding, and semester finalization.",
      "Containerized with Docker and deployed to Render (Laravel 13, PHP 8.3, MySQL 8, Vite, Bootstrap 5.3); transactional admission/verification emails via SendGrid, with audit logging across registrar actions.",
    ],
    techStack: ["Laravel 13", "PHP 8.3", "MySQL", "Blade", "Bootstrap 5.3", "Docker", "Render", "SendGrid"],
    github: "https://github.com/gjvlio/E-Tala-Enrollment-System",
    demo: "https://cishs-enrollment.onrender.com",
  },
  {
    slug: "snake-and-lenders",
    preview: "/projects/snake-and-lenders.mp4",
    title: "Snake & Lenders",
    role: "Full-Stack Developer & AI Engineer",
    period: "April 2026 – June 2026",
    category: "AI / ML",
    metrics: ["61.5% PPO Win Rate", "1.5M RL Steps", "Playable in Browser"],
    summary: "Strategic Snakes & Ladders with an economy layer and a PPO agent that outplays Expectimax.",
    description:
      "A strategic twist on Snakes & Ladders that adds a resource-management layer: players earn scarce points and spend them on single-use sabotage snakes that knock opponents back and rob their points — so winning is about timing the economy, not luck. It runs in the browser for up to 4 players (any mix of humans and AI) as a thin client over a Python engine that is the single source of truth: all rules execute server-side. Two AI tiers ship — a deliberately weak Expectimax (easy) and a trained PPO network (hard).",
    highlights: [
      "Trained the hard-difficulty PPO agent with Stable-Baselines3 over a custom Gymnasium environment (custom reward shaping, ~1.5M steps), reaching a 61.5% win rate against the Expectimax baseline.",
      "Designed a server-authoritative architecture: a Flask backend exposes the engine while the vanilla-JS canvas client only renders state and sends actions, so rules can't be tampered with client-side.",
      "Built the core game engine in Python — BFS-validated randomized board generation, the scarce-point tile economy, and snake/bomb/movement rules — shared across web, console, and AI training.",
      "Packaged with Docker and deployed to HuggingFace Spaces; top contributor (26 commits) in a 4-person AI course team (PUP BSCS).",
    ],
    techStack: ["Python", "Stable-Baselines3", "Gymnasium", "PyTorch", "Flask", "JavaScript", "Docker", "Hugging Face"],
    github: "https://github.com/gjvlio/snake-lenders",
    demo: "https://huggingface.co/spaces/gjrvlio/snakes_and_lenders",
    playUrl: "https://gjrvlio-snakes-and-lenders.hf.space",
  },
  {
    slug: "vocabella",
    preview: "/projects/vocabella.svg",
    title: "Vocabella",
    role: "Creator & Full-Stack / Computer Vision Developer",
    period: "July 2026",
    category: "AI / ML",
    metrics: ["MediaPipe Hand Tracking", "Web Audio Synth", "Multi-Layer Video Looper"],
    summary:
      "Hand-controlled harmony looper — play polyphonic chords with webcam hand gestures and layer synced video/audio takes.",
    description:
      "Vocabella is an interactive browser instrument and harmony looper built with Next.js, MediaPipe Tasks Vision, and the Web Audio API. Using real-time webcam hand tracking, each hand navigates live chord root and quality grids — pinching to select/lock harmonies and closing a fist to commit multi-track vocal and video loop layers synchronized to a master clock, complete with 5 live synth FX, device/latency controls, and browser-side composite video export.",
    highlights: [
      "Built dual-hand gesture control with MediaPipe HandLandmarker: root-note and chord-quality spatial grids with mirrored skeleton rendering, pinch selection/locking, and fist-triggered loop commits.",
      "Engineered a polyphonic Web Audio API chord synthesizer with smooth crossfade transitions and 5 toggleable real-time FX (soft, reverb, sustain, tremolo, wide).",
      "Implemented a synchronized multi-slot audio + video tile looper with microphone/speaker device selection, latency compensation, and master/synth mix controls.",
      "Added in-browser composite video/audio rendering and download so multi-layer harmony performances can be exported directly.",
    ],
    techStack: ["Next.js", "TypeScript", "MediaPipe Vision", "Web Audio API", "HTML5 Canvas", "Tailwind CSS"],
    github: "https://github.com/gjvlio/vocabella",
  },
  {
    slug: "setra",
    preview: "/projects/setra.mp4",
    title: "Setra",
    role: "Language Designer & Compiler Engineer",
    period: "2026",
    category: "Systems & Languages",
    metrics: ["Custom DSL", "Static Type System", "Sets & Graphs"],
    summary:
      "Domain-specific programming language for discrete mathematics — sets, relations, graphs (BFS/DFS), and combinatorics.",
    description:
      "Setra is a custom domain-specific programming language (DSL) designed for expressive, verifiable discrete mathematical computation across sets, binary relations, directed/undirected graphs (BFS/DFS), and combinatorial logic. It blends Python-inspired readable mathematical keywords (union, intersect, subseteq, powerset) with a strong, static Java-inspired type system and immutable core data structures.",
    highlights: [
      "Designed the language grammar, lexer, recursive parser, and semantic rules tailored for discrete math primitives.",
      "Built native operators and keywords for set algebra (union, intersect, subseteq, powerset) and graph traversal (BFS/DFS).",
      "Enforced a strong, static type system with immutable core mathematical structures to prevent side-effect bugs during evaluation.",
    ],
    techStack: ["DSL Design", "Lexer & Parser", "Static Semantics", "Discrete Math", "Graphs (BFS/DFS)"],
    github: "https://github.com/gjvlio",
  },
  {
    slug: "lexweb-admin",
    preview: "/projects/lexweb-admin.mp4",
    title: "LexWeb Admin Portal",
    role: "Frontend Developer",
    period: "August 2026",
    category: "Full-Stack",
    metrics: ["Live on Vercel", "React 18 + Vite 5"],
    summary: "Administrative management portal for LexMeet built with React 18, Vite, Tailwind CSS, and React Router.",
    description:
      "The administrative management web application for LexMeet, engineered with strict design-system tokens (1440px max canvas, structured header/sidebar navigation, reusable component architecture) and a disciplined branch/PR Git workflow. Built with React 18, Vite 5, Tailwind CSS, and React Router v6, and deployed live on Vercel.",
    highlights: [
      "Implemented responsive admin portal layouts and views adhering to shared design tokens and modular React components.",
      "Built client-side routing with React Router v6 and utility-first styling via Tailwind CSS on a fast Vite 5 build pipeline.",
      "Maintained a structured team Git workflow with feature-branch conventions, PR reviews, and production deployment on Vercel.",
    ],
    techStack: ["React 18", "Vite 5", "Tailwind CSS", "React Router v6", "JavaScript", "Vercel"],
    github: "https://github.com/gjvlio/lexweb_admin",
    demo: "https://lexwebadmin.vercel.app",
  },
  {
    slug: "lexmeet-g5",
    preview: "/projects/lexwebg5.mp4",
    title: "LexMeet — Rizal Law Office",
    role: "Frontend Developer",
    period: "July 2026 – August 2026",
    category: "Full-Stack",
    metrics: ["Live on Vercel", "Figma → React + TS"],
    summary: "High-fidelity Figma-to-production legal practice web app built with React, TypeScript, and Tailwind CSS.",
    description:
      "A high-fidelity implementation of the LexMeet Rizal Law Office UI/UX Figma design. Engineered with reusable UI primitives, clean palette-tinted layout tokens, and structured multi-page routing for legal services, lawyer profiles, blogs, and client updates — deployed live on Vercel.",
    highlights: [
      "Translated high-fidelity Figma designs into pixel-accurate, responsive React + TypeScript components with Tailwind CSS.",
      "Architected reusable UI primitives and route scaffolding across home, login, lawyer profile, blog, and updates views.",
      "Shipped production builds continuously to Vercel with team-documented design tokens and progress checklists.",
    ],
    techStack: ["React", "TypeScript", "Tailwind CSS", "Vite", "Figma", "Vercel"],
    github: "https://github.com/gjvlio/lexmeet-g5",
    demo: "https://group5-laurel-green.vercel.app",
  },
  {
    slug: "moviebox",
    preview: "/projects/moviebox.mp4",
    title: "Moviebox",
    role: "Database Administrator",
    period: "May 2025 – June 2025",
    category: "Backend & Data",
    metrics: ["3NF MySQL Schema", "SQL Triggers & DAL"],
    summary: "Relational data layer — schema, triggers, and a repository DAL — behind a movie & soundtrack review platform.",
    description:
      "A full-stack movie and soundtrack review platform (React + Vite client, Express/Node API on MySQL) where users review films and albums, manage profiles, and connect through friendships. As database administrator I owned the data layer: a normalized MySQL schema covering movies, soundtracks, albums, actors, crew, genres, reviews, users, roles, and admin permissions, plus the triggers and repository-pattern DAL the API runs on.",
    highlights: [
      "Designed a normalized MySQL schema (ERD/EERD) across movies, soundtracks, albums, people, genres, reviews, users, and role/permission tables — eliminating redundancy and enforcing integrity.",
      "Authored SQL tables and triggers (moviebox_tables-and-triggers.sql) to keep derived data consistent at the database layer.",
      "Built a repository-pattern data access layer (per-entity repositories over a shared base) with caching and logging for the Express API to consume.",
      "Validated table structures and relationships against the logical design, resolving logical-vs-physical conflicts to keep the implementation normalized.",
    ],
    techStack: ["MySQL", "SQL", "Triggers", "Express", "Node.js", "React"],
    github: "https://github.com/gjvlio/moviebox",
  },
  {
    slug: "tugma",
    preview: "/projects/tugma.mp4",
    title: "Tugma",
    role: "Backend Developer",
    period: "May 2025 – June 2025",
    category: "Backend & Data",
    metrics: ["Custom Hashing", "FastAPI + Docker"],
    summary: "FastAPI job-matching platform with custom hashing/mergesort and applicant–employer matching.",
    description:
      "A job-matching platform (\"tugma\" — Filipino for \"match\") connecting applicants and employers, with company profiles, job posts, applications, interviews, tags, and notifications. Built on a versioned FastAPI backend (api/v1) with JWT and email-OTP auth. I focused on the backend's data-structure layer — custom hashing and sorting implemented from scratch rather than leaning on built-ins.",
    highlights: [
      "Implemented hashing with collision handling from scratch (app/algorithms/hashing.py), improving lookup efficiency over the baseline approach.",
      "Built and benchmarked FastAPI endpoints across applicant, company, jobs, application, interview, and notification resources, validating performance against alternative algorithms.",
      "Worked within a layered FastAPI architecture (versioned API, CRUD, models, middleware) with JWT and email-OTP authentication, containerized via Docker.",
      "Aligned backend logic with frontend and database teammates across applicant and employer workflows.",
    ],
    techStack: ["Python", "FastAPI", "Docker", "JWT / OTP", "Algorithms"],
    github: "https://github.com/sheowl/tugma",
  },
  {
    slug: "polymart",
    preview: "/projects/polymart.mp4",
    previewOrientation: "portrait",
    title: "Polymart",
    role: "Backend Developer / Sub-team Lead",
    period: "December 2024 – January 2025",
    category: "Backend & Data",
    metrics: ["Java Swing + SQLite", "Sub-team Lead"],
    summary: "Java Swing marketplace desktop app for PUP students — buyer/seller portals, meetups, and scheduling.",
    description:
      "PUP's student marketplace as a Java Swing desktop application, built to streamline campus buy-and-sell transactions. Separate buyer and seller portals handle sign-up/login, product listings, orders, and receipts, with a location-selection system (pinned campus meetup points) and a booking-style scheduling calendar for arranging meetups around seller availability. Data is persisted in SQLite via JDBC.",
    highlights: [
      "Led a sub-team within the 'Polyrangers' group, delegating by specialization and running check-ins to keep delivery on track.",
      "Integrated a SQLite backend (sqlite-jdbc) with a Java Swing GUI into a working desktop application — user sessions, sign-up/sign-in, and product/order persistence.",
      "Helped build the meetup location selector and the JCalendar-based scheduling system for timeslot booking against seller availability.",
      "Debugged GUI and component issues across buyer/seller flows to stabilize the build.",
    ],
    techStack: ["Java", "Java Swing", "SQLite", "JDBC", "JCalendar"],
    github: "https://github.com/poly-rangers/polymart",
  },
]
