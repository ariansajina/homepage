// Run per-page setup once for every page the visitor sees. Use this instead of
// document.addEventListener("astro:page-load", ...).
//
// Why: after a client-side navigation the router fires astro:page-load once it believes
// the new page's scripts have run. It cannot wait on inline module scripts (how the build
// ships small page scripts), so it waits on an empty data: module it appends after them.
// WebKit (Safari, and every browser on iPhone) reuses that module the second time it is
// appended, so its load event comes early and astro:page-load fires before a script that
// is new on this page has run. A plain listener added by that script then misses the very
// page it came with: landing → letters → "back" → dances left the dance cards dead until
// the next visit.
//
// So setup runs both on astro:page-load and right away, at most once per page. The
// router swaps in a new <body> on every navigation, which makes document.body the page.
export function onPageLoad(setup: () => void): void {
  const done = new WeakSet<HTMLElement>();
  const run = () => {
    if (done.has(document.body)) return;
    done.add(document.body);
    setup();
  };
  document.addEventListener("astro:page-load", run);
  run();
}
