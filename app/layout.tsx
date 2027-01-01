import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "@/components/theme-provider"
import { LiquidHeadingTracker } from "@/components/liquid-heading-tracker"
import { MatrixBootLoader } from "@/components/matrix-boot-loader"
import { CapybaraChatbot } from "@/components/capybara-chatbot"
import "./globals.css"

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://elcore-site.vercel.app"

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "elcore. - Geuel John Rivera",
    template: "%s | elcore.",
  },
  description:
    "Portfolio of Geuel John Rivera (elcore) — BSCS student at PUP building AI/ML & Computer Vision systems, custom languages, and full-stack web apps.",
  authors: [{ name: "Geuel John Rivera" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "elcore.",
    title: "elcore. - Geuel John Rivera",
    description:
      "BSCS student at PUP building AI/ML & Computer Vision systems, custom languages, and full-stack web apps.",
  },
  twitter: {
    card: "summary_large_image",
    title: "elcore. - Geuel John Rivera",
    description:
      "BSCS student at PUP building AI/ML & Computer Vision systems, custom languages, and full-stack web apps.",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#13221a" },
    { media: "(prefers-color-scheme: light)", color: "#faf6f0" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} ${spaceGrotesk.variable}`}
    >
      <body className="font-sans antialiased overflow-x-hidden">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
          <LiquidHeadingTracker />
          <MatrixBootLoader />
          {children}
          <CapybaraChatbot />
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  )
}
