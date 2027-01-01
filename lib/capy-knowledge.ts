import { projects, type Project } from "./projects"

export interface KnowledgeDoc {
  id: string
  topic: "bio" | "experience" | "education" | "skills" | "contact" | "project" | "meta"
  title: string
  keywords: string[]
  content: string
  links?: Array<{ label: string; href: string; external?: boolean }>
}

export const PROFILE_DOCS: KnowledgeDoc[] = [
  {
    id: "bio-overview",
    topic: "bio",
    title: "About Geuel John Rivera (elcore.)",
    keywords: [
      "who",
      "geuel",
      "john",
      "rivera",
      "elcore",
      "about",
      "bio",
      "background",
      "introduce",
      "yourself",
      "owner",
      "developer",
      "laguna",
      "san pedro",
      "pup",
      "student",
      "graduating",
    ],
    content:
      "Geuel John Rivera (aka elcore.) is a graduating BS Computer Science student at Polytechnic University of the Philippines (PUP, Class of 2027), DOST-SEI Merit Scholar, and former Full Stack Software Developer Intern at LexMeet Inc. Based in San Pedro City, Laguna, he builds AI/ML & Computer Vision systems, production full-stack web apps, and custom programming languages.",
    links: [
      { label: "About Page", href: "/about" },
      { label: "View Resume (PDF)", href: "/RIVERA_Resume.pdf", external: true },
    ],
  },
  {
    id: "exp-lexmeet",
    topic: "experience",
    title: "LexMeet Inc. — Full Stack SWE Intern",
    keywords: [
      "experience",
      "work",
      "intern",
      "internship",
      "lexmeet",
      "job",
      "career",
      "history",
      "pasig",
      "300",
      "hours",
      "cms",
      "qa",
      "pr",
    ],
    content:
      "Geuel completed a 300-hour Full Stack Software Developer Internship at LexMeet Inc. (Pasig City, July–September 2026). He built and deployed 7+ dynamic CMS-integrated web pages, engineered the LexWeb Admin dashboard across 6 operational modules, created a QA tracking workflow across 4 engineering teams resolving 18+ bugs, and reviewed cross-team pull requests.",
    links: [
      { label: "LexWeb Admin", href: "/projects/lexweb-admin" },
      { label: "LexMeet G5", href: "/projects/lexmeet-g5" },
      { label: "Full Experience", href: "/about" },
    ],
  },
  {
    id: "exp-earlier",
    topic: "experience",
    title: "Earlier Experience — Jobcrest & PCNHS",
    keywords: [
      "jobcrest",
      "encoder",
      "payroll",
      "pcnhs",
      "library",
      "previous",
      "earlier",
      "past",
      "work",
      "experience",
    ],
    content:
      "Before LexMeet, Geuel worked as a Data Encoder / File Assistant at Jobcrest Incorporated (Sept 2022 – Nov 2023) verifying employee records and payroll workflows, and as a Junior Encoder at the PCNHS School Library in San Pedro, Laguna (Aug 2020 – Mar 2021) auditing and troubleshooting library database records.",
    links: [{ label: "Experience Timeline", href: "/about" }],
  },
  {
    id: "edu-pup-dost",
    topic: "education",
    title: "Education, DOST Scholarship & Orgs",
    keywords: [
      "education",
      "school",
      "college",
      "university",
      "pup",
      "bscs",
      "computer science",
      "degree",
      "graduate",
      "graduating",
      "dost",
      "scholar",
      "scholarship",
      "awards",
      "aws",
      "gdg",
      "orgs",
      "organizations",
      "coursework",
    ],
    content:
      "Geuel is pursuing a BS in Computer Science at PUP (expected graduation 2027) and is a DOST-SEI Merit Scholar. Relevant coursework includes Machine Learning & AI, Computer Vision, Automata Theory, Data Structures & Algorithms, Operating Systems, and Networking. He is active in AWS Cloud Club PUP and Google Developer Groups (GDG) PUP.",
    links: [{ label: "Education & Awards", href: "/about" }],
  },
  {
    id: "skills-stack",
    topic: "skills",
    title: "Tech Stack & Skills",
    keywords: [
      "tech",
      "stack",
      "skills",
      "languages",
      "frameworks",
      "tools",
      "python",
      "typescript",
      "javascript",
      "react",
      "nextjs",
      "pytorch",
      "laravel",
      "php",
      "fastapi",
      "flask",
      "mysql",
      "postgresql",
      "supabase",
      "redis",
      "docker",
      "opencv",
      "c",
      "java",
    ],
    content:
      "Core stack: AI & Vision (PyTorch, Hugging Face, OpenCV, Scikit-learn, TensorFlow, MediaPipe, Whisper, Wav2Vec 2.0, BERT, ViT), Frontend (React 18/19, Next.js, TypeScript, Tailwind CSS, Vite), Backend & Data (FastAPI, Flask, Node.js, Express, Laravel 13/PHP 8.3, MySQL, PostgreSQL, Supabase, Redis, SQLite), Systems & Infra (C/C11, Java, Docker, Linux, GitHub Actions, Vercel, Render).",
    links: [{ label: "Browse All 11 Projects", href: "/projects" }],
  },
  {
    id: "contact-hire",
    topic: "contact",
    title: "Contact, Availability & Resume",
    keywords: [
      "contact",
      "email",
      "gmail",
      "hire",
      "hiring",
      "available",
      "availability",
      "open",
      "opportunity",
      "opportunities",
      "resume",
      "cv",
      "pdf",
      "github",
      "linkedin",
      "phone",
      "reach",
      "message",
    ],
    content:
      "Geuel is open to software engineering, full-stack, and AI/ML opportunities! You can reach him directly at gjrvlio.dev@gmail.com, check his code on GitHub (github.com/gjvlio), connect on LinkedIn, or view his updated Resume PDF right on this site.",
    links: [
      { label: "View Resume (PDF)", href: "/RIVERA_Resume.pdf", external: true },
      { label: "GitHub (@gjvlio)", href: "https://github.com/gjvlio", external: true },
      { label: "Jump to Contact", href: "/#contact" },
    ],
  },
  {
    id: "meta-capybara",
    topic: "meta",
    title: "About Capy, Kopi & elcore. Lore",
    keywords: [
      "capy",
      "capybara",
      "kopi",
      "plushie",
      "turtle",
      "miccosmos",
      "microcosmos",
      "handle",
      "username",
      "meaning",
      "bot",
      "chatbot",
      "mascot",
      "tuxedo",
      "tub",
      "onsen",
      "llm",
      "model",
      "local",
    ],
    content:
      "The handle 'elcore.' comes from Geuel's old username 'miccosmos' (microcosmos) — el's core, el's world, a pocket universe for making breakthroughs. He's an OG capybara fan who even owns a capybara plushie named Kopi wearing a little turtle bag! And I'm Capy, running 100% locally in your browser via his from-scratch PyTorch models (CapyBrainNet-v3 + CapyGPT-v1).",
  },
  {
    id: "personal-vibe",
    topic: "bio",
    title: "Pronunciation, Vibe & Hobbies",
    keywords: [
      "pronounce",
      "pronunciation",
      "say",
      "gewel",
      "ge-wel",
      "el",
      "nickname",
      "hobbies",
      "hobby",
      "music",
      "band",
      "misisjones",
      "singer",
      "vocalist",
      "piano",
      "spotify",
      "opm",
      "games",
      "gaming",
      "elden ring",
      "wukong",
      "genshin",
      "manga",
      "manhwa",
      "horror",
      "coffee",
      "dokito",
      "noodles",
      "fuel",
      "night owl",
      "personality",
    ],
    content:
      "Geuel is pronounced 'Gewel' (/ge-wel/, like 'get well soon' without the t — friends just call him 'el'). He's a detail-obsessed night-owl tinkerer who watches video essays, horror podcasts, and movies, reads manga/manhwa, and plays Souls-likes (Elden Ring, Black Myth: Wukong) & Genshin Impact. Outside code, he's the main vocalist of @misisjones on IG, recently picked up piano, shuffles 1.5k liked 70s soft rock & classic OPM songs on Spotify, and runs on black coffee, instant noodles, and Dokito Burger.",
  },
  {
    id: "personal-story",
    topic: "bio",
    title: "Origin Story, Favorite Project & Dreams",
    keywords: [
      "why cs",
      "why ai",
      "origin",
      "story",
      "face raiders",
      "3ds",
      "nintendo",
      "pet",
      "dream",
      "switzerland",
      "new zealand",
      "europe",
      "remote",
      "hybrid",
      "favorite",
      "favourite",
      "proudest",
      "tunescribe",
      "next project",
      "upcoming",
    ],
    content:
      "Geuel got hooked on CS from early-2000s tech magazines and curiosity about how websites work; AI/ML clicked because training a model feels like raising a digital pet, and Computer Vision sparked from Nintendo 3DS Face Raiders. His personal favorite build is DeepSentinel (lead dev, built over a year from scratch). Next up is TuneScribe — a personal project for real-time music & lyrics transcription (tech stack kept under wraps for now!). His dream setup is remote/hybrid AI/ML + full-stack engineering from a cozy café in Switzerland or New Zealand.",
  },
]

function projectToDoc(p: Project): KnowledgeDoc {
  const metricText = p.metrics?.length ? ` Key metrics: ${p.metrics.join(", ")}.` : ""
  const highlightText = p.highlights.slice(0, 2).join(" ")
  const links: NonNullable<KnowledgeDoc["links"]> = [
    { label: `Open ${p.title}`, href: `/projects/${p.slug}` },
  ]
  if (p.demo) {
    links.push({ label: "Live Demo", href: p.demo, external: true })
  }
  if (p.github) {
    links.push({ label: "GitHub", href: p.github, external: true })
  }

  return {
    id: `project-${p.slug}`,
    topic: "project",
    title: `${p.title} (${p.category} · ${p.period})`,
    keywords: [
      p.slug,
      p.slug.replace(/-/g, ""),
      ...p.title.toLowerCase().split(/\W+/),
      ...p.category.toLowerCase().split(/\W+/),
      ...p.role.toLowerCase().split(/\W+/),
      ...p.techStack.flatMap((t) => t.toLowerCase().split(/\W+/)),
      ...(p.metrics ?? []).flatMap((m) => m.toLowerCase().split(/\W+/)),
      "project",
      "projects",
      "build",
      "built",
      "portfolio",
    ].filter(Boolean),
    content: `${p.title} (${p.role}, ${p.period}): ${p.summary}${metricText} ${highlightText} Stack: ${p.techStack.join(", ")}.`,
    links,
  }
}

export const PORTFOLIO_KNOWLEDGE: KnowledgeDoc[] = [
  ...PROFILE_DOCS,
  ...projects.map(projectToDoc),
]

const leadProjectTitle = projects[0]?.title ?? "his top project"

export const QUICK_PROMPTS = [
  "Who is Geuel?",
  "How do you say his name?",
  `Tell me about ${leadProjectTitle}`,
  "What are his hobbies?",
  "What's he building next?",
  "How do I contact him?",
]
