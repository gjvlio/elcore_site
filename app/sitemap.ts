import type { MetadataRoute } from "next"
import { projects } from "@/lib/projects"

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://elcore-site.vercel.app"

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/projects`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
  ]

  const projectRoutes: MetadataRoute.Sitemap = projects.flatMap((project) => {
    const entries: MetadataRoute.Sitemap = [
      {
        url: `${siteUrl}/projects/${project.slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.7,
      },
    ]
    if (project.playUrl) {
      entries.push({
        url: `${siteUrl}/play/${project.slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.6,
      })
    }
    return entries
  })

  return [...staticRoutes, ...projectRoutes]
}
