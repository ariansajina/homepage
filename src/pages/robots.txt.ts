import type { APIRoute } from "astro";

// Allow everything except the CMS, and point crawlers at the sitemap. The sitemap line
// needs the canonical origin, so it is only written when SITE_URL is set.
export const GET: APIRoute = ({ site }) => {
  const lines = ["User-agent: *", "Allow: /", "Disallow: /admin/"];
  if (site) lines.push("", `Sitemap: ${new URL("sitemap-index.xml", site).href}`);
  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
