// Note pop-ups (markup from src/lib/footnotes.ts, styles in src/styles/footnotes.css).
// Runs on every page with a ".notes" text column.
//
// On a wide screen the note opens in the right margin, level with the line of its "[n]"
// (data-side). Without room there it opens under the marker, shifted sideways near a
// screen edge and above the line when there is no room below (data-above).
//
// A note opens on hover or keyboard focus of its "[n]" and stays open for a moment after
// the pointer leaves, so the pointer can cross the text to reach it and click its links.
// Opening one note closes the others. Escape hides it until the pointer or focus leaves.

import { onPageLoad } from "./page-load";

const EDGE = 16; // keep pop-ups this far from the window's edges
const GAP = 40; // between the text column and a margin note
const SIDE_MAX = 340; // widest margin note, padding included
const SIDE_MIN = 220; // narrower than this, and the note goes under the marker
const CLOSE_DELAY = 350; // ms

function place(fn: HTMLElement, column: HTMLElement) {
  const pop = fn.querySelector<HTMLElement>(".fn-pop");
  if (!pop) return;
  const vw = document.documentElement.clientWidth;
  const col = column.getBoundingClientRect();
  const room = vw - col.right - GAP - EDGE;
  delete fn.dataset.above;

  if (room >= SIDE_MIN) {
    fn.dataset.side = "";
    pop.style.setProperty("--fn-width", `${Math.min(SIDE_MAX, Math.floor(room))}px`);
    pop.style.setProperty("--fn-gap", `${GAP}px`);
    // Line the note's first line up with the marker's line, then keep it in the window.
    const marker = fn.querySelector(".fn-ref")!.getBoundingClientRect();
    let top = marker.top - 16;
    const height = pop.offsetHeight;
    top = Math.min(top, window.innerHeight - EDGE - height);
    top = Math.max(top, EDGE);
    pop.style.setProperty("--fn-top", `${Math.round(top - col.top)}px`);
    return;
  }

  delete fn.dataset.side;
  pop.style.setProperty("--fn-shift", "0px");
  const r = pop.getBoundingClientRect();
  let shift = 0;
  if (r.left < EDGE) shift = EDGE - r.left;
  else if (r.right > vw - EDGE) shift = vw - EDGE - r.right;
  pop.style.setProperty("--fn-shift", `${Math.round(shift)}px`);
  const marker = fn.getBoundingClientRect();
  if (r.bottom > window.innerHeight - EDGE && marker.top - r.height > EDGE) fn.dataset.above = "";
}

function setupFootnotes(column: HTMLElement | null) {
  if (!column) return;
  const all = [...column.querySelectorAll<HTMLElement>(".fn")];
  const timers = new WeakMap<HTMLElement, number>();

  const close = (fn: HTMLElement) => {
    clearTimeout(timers.get(fn));
    delete fn.dataset.open;
    delete fn.dataset.dismissed;
  };
  const open = (fn: HTMLElement) => {
    clearTimeout(timers.get(fn));
    for (const other of all) {
      if (other === fn || other.dataset.open === undefined) continue;
      other.dataset.snap = "";
      close(other);
      requestAnimationFrame(() => requestAnimationFrame(() => delete other.dataset.snap));
    }
    if (fn.dataset.open === undefined) place(fn, column);
    fn.dataset.open = "";
  };
  const closeSoon = (fn: HTMLElement) => {
    clearTimeout(timers.get(fn));
    timers.set(
      fn,
      window.setTimeout(() => close(fn), CLOSE_DELAY),
    );
  };

  for (const fn of all) {
    fn.addEventListener("pointerenter", (ev) => {
      if (ev.pointerType === "mouse" || ev.pointerType === "pen") open(fn);
    });
    fn.addEventListener("pointerleave", () => closeSoon(fn));
    fn.addEventListener("focusin", () => open(fn));
    fn.addEventListener("focusout", () => close(fn));
    fn.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") fn.dataset.dismissed = "";
    });
  }
}

onPageLoad(() => setupFootnotes(document.querySelector<HTMLElement>(".notes")));
