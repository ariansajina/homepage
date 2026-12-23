// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { footnotesPlugin } from "./src/lib/footnotes.ts";

// Fully static build (dist/), served by Caddy on Railway (see Dockerfile).
// SITE_URL is the canonical origin; the sitemap is only generated when it is set.
const site = process.env.SITE_URL || undefined;

// While a feature is off its page only redirects (src/lib/features.ts): not for the sitemap.
const tracesOn = (process.env.FEATURE_TRACES ?? "").trim().toLowerCase() === "true";
const inSitemap = (/** @type {string} */ page) => {
  const { pathname } = new URL(page);
  // The CMS at /admin/ is not a page for search engines.
  if (pathname.startsWith("/admin")) return false;
  return tracesOn || !pathname.startsWith("/conversations");
};

// Dev-only pages (never part of the build): the stain tuner at /dev/stain.
/** @type {import("astro").AstroIntegration} */
const devPages = {
  name: "dev-pages",
  hooks: {
    "astro:config:setup": ({ command, injectRoute }) => {
      if (command === "dev")
        injectRoute({ pattern: "/dev/stain", entrypoint: "./src/dev/stain-preview.astro" });
    },
  },
};

export default defineConfig({
  site,
  output: "static",
  trailingSlash: "ignore",
  build: { format: "directory" },
  // "[1]" in a letter or work links to its note and shows it on hover (src/lib/footnotes.ts).
  markdown: { processor: satteri({ hastPlugins: [footnotesPlugin] }) },
  integrations: [devPages, ...(site ? [sitemap({ filter: inSitemap })] : [])],
});
