import type { Metadata } from "next"
import { PageHeader } from "@/components/page-header"
import { AboutInteractive } from "@/components/about-interactive"

export const metadata: Metadata = {
  title: "About",
  description:
    "About Geuel John Rivera (elcore) — BSCS student at PUP, LexMeet Inc. SWE Intern, DOST scholar, AI/ML researcher, and full-stack developer.",
}

export default function AboutPage() {
  return (
    <div className="min-h-[100dvh]">
      <PageHeader backHref="/" backLabel="Home" current="about" />

      <main className="py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto w-full">
          <AboutInteractive />
        </div>
      </main>
    </div>
  )
}
