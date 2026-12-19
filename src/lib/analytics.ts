// Umami analytics (https://umami.is): cookieless page-view counting, off unless
// UMAMI_WEBSITE_ID is set at build time (local: .env or the shell; Railway: service
// variables, then redeploy). Base.astro adds the tracker script when this is non-null.
// Umami follows the client router's history.pushState navigations by itself.
//
// UMAMI_SCRIPT_URL is only for a self-hosted Umami; unset means Umami Cloud.
// A bad value fails the build and names the variable.

const DEFAULT_SCRIPT_URL = "https://cloud.umami.is/script.js";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Analytics {
  websiteId: string;
  scriptUrl: string;
  /** Only count visits on this host (from SITE_URL), so local and preview builds stay out. */
  domain?: string;
}

function read(): Analytics | null {
  const websiteId = (import.meta.env.UMAMI_WEBSITE_ID ?? "").trim();
  if (websiteId === "") return null;
  if (!UUID.test(websiteId)) {
    throw new Error(`UMAMI_WEBSITE_ID must be the website's UUID from Umami (got "${websiteId}")`);
  }

  const scriptUrl = (import.meta.env.UMAMI_SCRIPT_URL ?? "").trim() || DEFAULT_SCRIPT_URL;
  let url: URL;
  try {
    url = new URL(scriptUrl);
  } catch {
    throw new Error(`UMAMI_SCRIPT_URL must be a URL (got "${scriptUrl}")`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`UMAMI_SCRIPT_URL must be an https URL (got "${scriptUrl}")`);
  }

  const site = (import.meta.env.SITE_URL ?? "").trim();
  const domain = site ? new URL(site).hostname : undefined;
  return { websiteId, scriptUrl: url.href, domain };
}

export const analytics = read();
