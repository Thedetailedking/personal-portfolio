import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";
import type { Insight, Project } from "@/lib/schemas/content";
import { listPublicInsights, listPublicProjects } from "@/server/content/content-service";

export const dynamic = "force-dynamic";

export function buildSitemapEntries(
  siteUrl: string,
  projects: Project[],
  insights: Insight[],
): MetadataRoute.Sitemap {
  const now = new Date();
  const baseRoutes = [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/skills", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/work", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/insights", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/resources", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/training", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.7, changeFrequency: "monthly" as const },
    { path: "/search", priority: 0.5, changeFrequency: "weekly" as const },
  ];

  const staticEntries: MetadataRoute.Sitemap = baseRoutes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const projectEntries: MetadataRoute.Sitemap = projects
    .filter((project) => project.status === "published")
    .map((project) => ({
      url: `${siteUrl}/work/${project.slug}`,
      lastModified: project.publishedAt ? new Date(project.publishedAt) : now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const insightEntries: MetadataRoute.Sitemap = insights
    .filter((insight) => insight.type !== "video" && insight.status === "published")
    .map((insight) => ({
      url: `${siteUrl}/insights/${insight.slug}`,
      lastModified: insight.publishedAt ? new Date(insight.publishedAt) : now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  return [...staticEntries, ...projectEntries, ...insightEntries];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  try {
    const [projects, insights] = await Promise.all([
      listPublicProjects(),
      listPublicInsights(),
    ]);
    return buildSitemapEntries(siteUrl, projects, insights);
  } catch {
    return buildSitemapEntries(siteUrl, [], []);
  }
}
