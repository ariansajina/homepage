#!/usr/bin/env node
// Browser smoke test: starts its own dev server, walks the site in headless Chromium and
// checks the behaviour that has broken before. Run with `npm run test:smoke`.
//
// Needs Playwright with Chromium (preinstalled in cloud sessions; locally:
// `npm i -g playwright && npx playwright install chromium`). It is not a dependency of
// the site, so the Railway build never installs it. Works without local media.
"use strict";

const { spawn } = require("node:child_process");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const PORT = 4399;
const BASE = `http://127.0.0.1:${PORT}`;
// The traces page follows the FEATURE_TRACES environment variable (see src/lib/features.ts).
const TRACES_ON = (process.env.FEATURE_TRACES || "").trim().toLowerCase() === "true";
const ROUTES = [
  "/",
  "/about/",
  "/works/",
  "/works/sprezzatura/",
  "/letters/",
  "/letters/use-signal/",
  "/dances/",
  ...(TRACES_ON ? ["/conversations/"] : []),
];

function loadPlaywright() {
  for (const p of ["playwright", "/opt/node-tools/node_modules/playwright"]) {
    try {
      return require(p);
    } catch {
      /* try the next */
    }
  }
  console.error("Playwright not found. See the top of tests/smoke.cjs.");
  process.exit(1);
}

async function startServer() {
  // Astro would quietly take another port, and the test would then check the wrong server.
  if (await fetch(`${BASE}/`, { signal: AbortSignal.timeout(3000) }).catch(() => null))
    throw new Error(`something already runs on ${BASE}: stop it first`);
  const child = spawn(
    path.join(ROOT, "node_modules/.bin/astro"),
    // --ignore-lock: also with a dev server open on another port.
    ["dev", "--port", String(PORT), "--host", "127.0.0.1", "--ignore-lock"],
    // Under an AI agent Astro moves its dev server to the background, out of reach of the
    // kill() below; this variable (set by Astro on that copy) keeps it a child of ours.
    { cwd: ROOT, stdio: "ignore", env: { ...process.env, ASTRO_DEV_BACKGROUND: "1" } },
  );
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try {
      if ((await fetch(`${BASE}/`, { signal: AbortSignal.timeout(3000) })).ok) return child;
    } catch {
      /* not up yet */
    }
  }
  child.kill();
  throw new Error(`dev server did not come up on ${BASE}`);
}

let failed = 0;
async function check(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (e) {
    failed++;
    console.log(`✗ ${name}\n    ${String(e.message || e).split("\n")[0]}`);
  }
}
const expect = (ok, message) => {
  if (!ok) throw new Error(message);
};
// Follow a link through the client router and wait until the new page's scripts have set
// it up. The URL changes before that (in dev, Vite may still be compiling the page's
// modules), so waiting for the URL alone lets a test act on handlers that aren't there yet.
async function navigate(page, selector) {
  const loaded = page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        document.addEventListener("astro:page-load", () => resolve(), { once: true });
        setTimeout(() => reject(new Error("astro:page-load did not fire within 15 s")), 15000);
      }),
  );
  await page.click(selector);
  await loaded;
}

async function main() {
  const { chromium } = loadPlaywright();
  const server = await startServer();
  const browser = await chromium.launch();
  try {
    const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    // Script errors anywhere fail the run (missing local media does not).
    const errors = [];
    const watch = (page) => page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));

    await check("every page loads, on desktop and phone, without sideways scroll", async () => {
      for (const context of [desktop, phone]) {
        const page = await context.newPage();
        watch(page);
        for (const route of ROUTES) {
          const res = await page.goto(BASE + route, { waitUntil: "load" });
          expect(res.status() === 200, `${route}: HTTP ${res.status()}`);
          const wide = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
          );
          expect(!wide, `${route}: horizontal overflow`);
        }
        await page.close();
      }
    });

    await check("works timeline: no two titles overlap (desktop and phone)", async () => {
      for (const context of [desktop, phone]) {
        const page = await context.newPage();
        await page.goto(`${BASE}/works/`, { waitUntil: "load" });
        const boxes = await page.$$eval(".tl-item a", (els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect();
            return { l: r.left, r: r.right, t: r.top, b: r.bottom, text: el.textContent.trim() };
          }),
        );
        expect(boxes.length > 0, "no works on the timeline");
        for (let i = 0; i < boxes.length; i++)
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i],
              b = boxes[j];
            const apart = a.r <= b.l || b.r <= a.l || a.b <= b.t + 0.5 || b.b <= a.t + 0.5;
            expect(apart, `"${a.text}" overlaps "${b.text}"`);
          }
        await page.close();
      }
    });

    await check(
      "landing: menu links keep their resting names while the words scramble",
      async () => {
        const page = await desktop.newPage();
        watch(page);
        await page.clock.install();
        await page.goto(`${BASE}/`, { waitUntil: "load" });
        const names = () =>
          page.$$eval(".menu a", (els) => els.map((a) => a.getAttribute("aria-label")));
        const texts = () => page.$$eval(".menu a span", (els) => els.map((s) => s.textContent));
        const before = await names();
        let changed = false;
        for (let i = 0; i < 12 && !changed; i++) {
          await page.clock.runFor(1000);
          changed = (await texts()).join("|") !== before.join("|");
          expect((await names()).join("|") === before.join("|"), "a link's aria-label changed");
        }
        expect(changed, "no word scrambled within 12 s");
        await page.close();
      },
    );

    await check("landing: the background video stops when the page is left", async () => {
      const page = await desktop.newPage();
      watch(page);
      await page.goto(`${BASE}/`, { waitUntil: "load" });
      await page.evaluate(() => (window.__video = document.querySelector("video[data-bg-video]")));
      await page.click('.menu a[href="/about/"]');
      await page.waitForURL("**/about/");
      await page.waitForTimeout(500);
      const state = await page.evaluate(() => [window.__video.isConnected, window.__video.paused]);
      expect(state[0] === false, "the client router did not swap the page");
      expect(state[1] === true, "the old landing video is still playing");
      await page.close();
    });

    await check("landing: reduced motion gets the still and never loads the video", async () => {
      for (const reducedMotion of ["reduce", "no-preference"]) {
        const context = await browser.newContext({ reducedMotion });
        const page = await context.newPage();
        watch(page);
        const asked = { video: false, still: false };
        page.on("request", (r) => {
          if (r.url().endsWith("-still.png")) asked.still = true;
          else if (/\/landing\/.*\.(mp4|webm)$/.test(r.url())) asked.video = true;
        });
        // Both ways in: directly, and through the client router.
        for (const viaRouter of [false, true]) {
          await page.goto(`${BASE}${viaRouter ? "/works/" : "/"}`, { waitUntil: "load" });
          asked.video = asked.still = false;
          if (viaRouter) await navigate(page, ".topbar [data-back]");
          else await page.reload({ waitUntil: "load" });
          await page.waitForTimeout(500);
          const reduce = reducedMotion === "reduce";
          const how = `${reducedMotion}, ${viaRouter ? "client router" : "direct"}`;
          expect(asked.video === !reduce, `${how}: video requested = ${asked.video}`);
          // The router's visit may take the still from the cache, without a request.
          if (!viaRouter)
            expect(asked.still === reduce, `${how}: still requested = ${asked.still}`);
        }
        await context.close();
      }
    });

    await check(
      "dances: a card opens the dialog after client-side navigation, stays in the browser on a desktop; close closes it",
      async () => {
        const page = await desktop.newPage();
        watch(page);
        // Headless Chromium never enters full screen, so record what asks for it instead:
        // browsers refuse it for a <dialog>.
        await page.addInitScript(() => {
          window.__fullscreenAsked = [];
          Element.prototype.requestFullscreen = function () {
            window.__fullscreenAsked.push(this.tagName);
            return Promise.reject(new TypeError("not in a headless test"));
          };
        });
        await page.goto(`${BASE}/`, { waitUntil: "load" });
        await navigate(page, '.menu a[href="/dances/"]');
        expect(page.url().endsWith("/dances/"), `ended up at ${page.url()}`);
        await page.click("[data-dance]");
        const open = () => page.$eval("[data-dance-dialog]", (d) => d.open);
        expect(await open(), "the dialog did not open");
        const asked = await page.evaluate(() => window.__fullscreenAsked);
        expect(asked.length === 0, `full screen asked on a desktop (${asked.join(", ")})`);
        await page.click("[data-dance-close]");
        expect(!(await open()), "the dialog did not close");
        await page.close();
      },
    );

    await check("dances: media keys drive the open video, then the music again", async () => {
      const page = await desktop.newPage();
      watch(page);
      await page.addInitScript(() => {
        window.__keys = {};
        MediaSession.prototype.setActionHandler = (name, fn) => (window.__keys[name] = fn);
        window.__calls = [];
        for (const name of ["play", "pause"])
          HTMLMediaElement.prototype[name] = function () {
            window.__calls.push(`${this.tagName} ${name}`);
            return Promise.resolve();
          };
      });
      await page.goto(`${BASE}/dances/`, { waitUntil: "load" });
      const press = (key) =>
        page.evaluate((k) => {
          window.__calls = [];
          window.__keys[k]?.();
          return window.__calls.join();
        }, key);
      await page.click("[data-dance]");
      expect((await press("play")) === "VIDEO play", "play does not play the video");
      expect((await press("pause")) === "VIDEO pause", "pause does not pause the video");
      expect((await press("nexttrack")) === "", "next track still works during a video");
      await page.click("[data-dance-close]");
      await page.waitForTimeout(100);
      expect((await press("play")) === "AUDIO play", "play does not play the music afterwards");
      await page.close();
    });

    await check("keyboard: the focused control shows (top bar, dance close button)", async () => {
      const page = await desktop.newPage();
      watch(page);
      await page.goto(`${BASE}/letters/use-signal/`, { waitUntil: "load" });
      await page.mouse.wheel(0, 900);
      await page.waitForFunction(() => document.documentElement.hasAttribute("data-barhide"));
      await page.waitForTimeout(400);
      const bottom = () => page.$eval(".topbar", (b) => b.getBoundingClientRect().bottom);
      expect((await bottom()) <= 0, "the bar did not hide while scrolling down");
      await page.keyboard.press("Tab");
      await page.waitForTimeout(400);
      const inBar = await page.evaluate(() => !!document.activeElement.closest(".topbar"));
      expect(inBar, "Tab did not reach the top bar");
      expect((await bottom()) > 0, "the bar stays hidden while focused");
      await page.goto(`${BASE}/dances/`, { waitUntil: "load" });
      await page.focus("[data-dance]");
      await page.keyboard.press("Enter");
      const outline = await page.$eval("[data-dance-close]", (b) => [
        b === document.activeElement,
        getComputedStyle(b).outlineStyle,
      ]);
      expect(outline.join() === "true,solid", `close button: focused, outline = ${outline}`);
      await page.close();
    });

    await check(
      "dances: on a phone a card asks for full screen on an element that may have it",
      async () => {
        const page = await phone.newPage();
        watch(page);
        await page.addInitScript(() => {
          window.__fullscreenAsked = [];
          Element.prototype.requestFullscreen = function () {
            window.__fullscreenAsked.push(this.tagName);
            return Promise.reject(new TypeError("not in a headless test"));
          };
        });
        await page.goto(`${BASE}/dances/`, { waitUntil: "load" });
        await page.click("[data-dance]");
        expect(await page.$eval("[data-dance-dialog]", (d) => d.open), "the dialog did not open");
        const asked = await page.evaluate(() => window.__fullscreenAsked);
        expect(asked.length === 1, `full screen asked ${asked.length} times`);
        expect(asked[0] !== "DIALOG", "full screen asked for the <dialog>, which browsers refuse");
        await page.close();
      },
    );

    // WebKit (every iPhone browser) can fire astro:page-load before a page's new script
    // has run; src/scripts/page-load.ts must still set the page up. Force that order here
    // by holding the dances module back until after the event.
    await check(
      "dances: cards still work when the page's script runs after page-load",
      async () => {
        const page = await desktop.newPage();
        watch(page);
        await page.route("**/src/scripts/dances.ts*", async (route) => {
          const res = await route.fetch();
          const late = "await new Promise((r) => setTimeout(r, 400));\n";
          await route.fulfill({ response: res, body: late + (await res.text()) });
        });
        await page.goto(`${BASE}/`, { waitUntil: "load" });
        await navigate(page, '.menu a[href="/dances/"]');
        await page.waitForTimeout(800);
        await page.click("[data-dance]");
        expect(
          await page.$eval("[data-dance-dialog]", (d) => d.open),
          "the dialog did not open: setup missed the page",
        );
        await page.close();
      },
    );

    if (!TRACES_ON)
      await check(
        "traces off: no menu link, and /conversations/ redirects to the landing",
        async () => {
          const page = await desktop.newPage();
          watch(page);
          await page.goto(`${BASE}/`, { waitUntil: "load" });
          const links = await page.$$eval(".menu a", (els) =>
            els.map((a) => a.getAttribute("href")),
          );
          expect(!links.includes("/conversations/"), "the landing still links to the traces page");
          await page.goto(`${BASE}/conversations/`, { waitUntil: "load" });
          await page.waitForURL(`${BASE}/`);
          await page.close();
        },
      );

    if (TRACES_ON)
      await check(
        "conversations: reached from the landing; one spine open at a time; filters hide others",
        async () => {
          const page = await desktop.newPage();
          watch(page);
          await page.goto(`${BASE}/`, { waitUntil: "load" });
          await navigate(page, '.menu a[href="/conversations/"]');
          expect(page.url().endsWith("/conversations/"), `ended up at ${page.url()}`);
          const spines = page.locator(".book summary");
          await spines.nth(0).click();
          await spines.nth(1).click();
          const open = await page.$$eval(".book details[open]", (els) => els.length);
          expect(open === 1, `${open} spines open at once`);
          expect(!page.url().includes("kind="), "opening a spine changed the filter");
          await page.click('[data-filter="films"]');
          expect(new URL(page.url()).searchParams.get("kind") === "films", "kind not in the URL");
          const kinds = await page.$$eval(".book:not([hidden])", (els) =>
            els.map((el) => el.dataset.kind),
          );
          expect(kinds.length > 0, "no films shown");
          expect(
            kinds.every((k) => k === "films"),
            `other kinds still shown: ${kinds.join(", ")}`,
          );
          await page.reload({ waitUntil: "load" });
          const pressed = await page.$eval('[data-filter="films"]', (b) => b.ariaPressed);
          expect(pressed === "true", "?kind=films not applied on load");
          await page.close();
        },
      );

    await check("decks: the player opens, and folds away on the next page", async () => {
      const page = await desktop.newPage();
      watch(page);
      await page.goto(`${BASE}/letters/`, { waitUntil: "load" });
      const isOpen = () => page.$eval("#player", (d) => d.classList.contains("open"));
      await page.click("#player [data-tab]");
      expect(await isOpen(), "the player did not open");
      await page.evaluate(() => (window.__player = document.getElementById("player")));
      await page.click(".letters a");
      await page.waitForURL("**/letters/*/");
      await page.waitForTimeout(300);
      expect(!(await isOpen()), "the player stayed open after navigating");
      const same = await page.evaluate(() => window.__player === document.getElementById("player"));
      expect(same, "the player was not persisted across the navigation");
      await page.close();
    });

    await check("top bar: 'home' points at the landing page", async () => {
      const page = await desktop.newPage();
      watch(page);
      await page.goto(`${BASE}/works/sprezzatura/`, { waitUntil: "load" });
      const href = await page.$eval("[data-home]", (a) => new URL(a.href).pathname);
      expect(href === "/", `home points at ${href}`);
      await page.close();
    });

    await check("head: share tags everywhere; the 404 page is noindex", async () => {
      const page = await desktop.newPage();
      await page.goto(`${BASE}/works/`, { waitUntil: "load" });
      const meta = (sel) => page.$eval(sel, (m) => m.content).catch(() => null);
      expect(await meta('meta[property="og:image"]'), "no og:image on /works/");
      expect((await meta('meta[name="twitter:card"]')) === "summary", "no twitter:card on /works/");
      expect((await meta('meta[name="robots"]')) === null, "/works/ is noindex");
      await page.goto(`${BASE}/works/unisono/`, { waitUntil: "load" });
      const image = await meta('meta[property="og:image"]');
      expect(image?.endsWith("works/unisono-1.jpg"), `a work's og:image is ${image}`);
      const text = await meta('meta[name="description"]');
      expect(text?.startsWith("Unisono "), `a work's description is "${text}"`);
      const res = await page.goto(`${BASE}/no-such-page/`, { waitUntil: "load" });
      expect(res.status() === 404, `unknown path: HTTP ${res.status()}`);
      expect((await meta('meta[name="robots"]')) === "noindex", "the 404 page is not noindex");
      await page.close();
    });

    await check("no script errors on any page", async () => {
      expect(errors.length === 0, errors[0]);
    });
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(failed ? `${failed} check(s) failed` : "smoke test passed");
  process.exitCode = failed ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
