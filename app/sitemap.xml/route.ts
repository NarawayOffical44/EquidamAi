import { blogArticles } from "@/lib/blog/articles";
import { getCommunity } from "@/finno8/server";
import { getPublishedMarketingBlogPosts } from "@/lib/marketing/blog-posts";

const siteUrl = "https://equidamai.com";

type ChangeFrequency = "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";

interface RouteConfig {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
}

interface SitemapEntry {
  url: string;
  lastModified: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  order: number;
}

const staticRoutes = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/free-valuation", changeFrequency: "weekly", priority: 0.95 },
  { path: "/india-startup-ai", changeFrequency: "weekly", priority: 0.95 },
  { path: "/github-valuation", changeFrequency: "weekly", priority: 0.9 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.9 },
  { path: "/why-evaldam", changeFrequency: "monthly", priority: 0.85 },
  { path: "/valuation-report", changeFrequency: "monthly", priority: 0.85 },
  { path: "/startup-valuation-benchmarks", changeFrequency: "weekly", priority: 0.85 },
  { path: "/pre-money-vs-post-money-valuation", changeFrequency: "monthly", priority: 0.82 },
  { path: "/startup-cap-table-valuation", changeFrequency: "monthly", priority: 0.82 },
  { path: "/safe-valuation-cap", changeFrequency: "monthly", priority: 0.82 },
  { path: "/term-sheet-valuation", changeFrequency: "monthly", priority: 0.82 },
  { path: "/409a-valuation", changeFrequency: "monthly", priority: 0.82 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.8 },
  { path: "/videos/evaldam-intro", changeFrequency: "monthly", priority: 0.8 },
  { path: "/case-studies", changeFrequency: "monthly", priority: 0.75 },
  { path: "/about", changeFrequency: "monthly", priority: 0.75 },
  { path: "/api-docs", changeFrequency: "monthly", priority: 0.75 },
  { path: "/methodology", changeFrequency: "monthly", priority: 0.7 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
  { path: "/comparable-companies", changeFrequency: "monthly", priority: 0.6 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/finno8", changeFrequency: "monthly", priority: 0.6 },
  { path: "/finno8/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/finno8/terms", changeFrequency: "yearly", priority: 0.3 },
] satisfies RouteConfig[];

export const dynamic = "force-dynamic";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function getSitemapEntries(): Promise<SitemapEntry[]> {
  const generatedAt = new Date().toISOString();
  const routes = staticRoutes.map((route, index) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: generatedAt,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
    order: index,
  }));

  const blogRoutes = blogArticles.map((article, index) => ({
    url: `${siteUrl}/blog/${article.slug}`,
    lastModified: new Date(article.updatedAt).toISOString(),
    changeFrequency: "monthly" as const,
    priority: 0.75,
    order: staticRoutes.length + index,
  }));

  let automatedBlogRoutes: SitemapEntry[] = [];
  try {
    const automatedPosts = await getPublishedMarketingBlogPosts(200);
    automatedBlogRoutes = automatedPosts.map((post, index) => ({
      url: `${siteUrl}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt || post.publishedAt).toISOString(),
      changeFrequency: "weekly" as const,
      priority: 0.75,
      order: staticRoutes.length + blogRoutes.length + index,
    }));
  } catch {
    automatedBlogRoutes = [];
  }

  let ipoRoutes: SitemapEntry[] = [];
  try {
    const ipos = (await getCommunity())?.ipos.all();
    ipoRoutes = (ipos?.ipos ?? []).map((ipo, index) => ({
      url: `${siteUrl}/finno8/ipo/${ipo.id}`,
      lastModified: ipos!.generatedAt.toISOString(),
      changeFrequency: "daily" as const,
      priority: 0.6,
      order: staticRoutes.length + blogRoutes.length + automatedBlogRoutes.length + index,
    }));
  } catch {
    ipoRoutes = [];
  }

  return [...routes, ...blogRoutes, ...automatedBlogRoutes, ...ipoRoutes].sort((first, second) => {
    if (second.priority !== first.priority) return second.priority - first.priority;
    return first.order - second.order;
  });
}

function renderSitemap(entries: SitemapEntry[]) {
  const urls = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.url)}</loc>
    <lastmod>${entry.lastModified}</lastmod>
    <changefreq>${entry.changeFrequency}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export async function GET() {
  return new Response(renderSitemap(await getSitemapEntries()), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=86400",
    },
  });
}
