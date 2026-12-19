// Note pop-ups (markup from src/lib/footnotes.ts, styles in the letter page). CSS shows a
// pop-up on hover or keyboard focus of its "[n]"; this keeps it on screen: shifted
// sideways when the marker is near an edge, and above the line when there is no room
// below. Escape hides it until the pointer or focus leaves.
const EDGE = 16;

function place(fn: HTMLElement) {
  const pop = fn.querySelector<HTMLElement>(".fn-pop");
  if (!pop) return;
  pop.style.setProperty("--fn-shift", "0px");
  delete fn.dataset.above;
  const r = pop.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  let shift = 0;
  if (r.left < EDGE) shift = EDGE - r.left;
  else if (r.right > vw - EDGE) shift = vw - EDGE - r.right;
  pop.style.setProperty("--fn-shift", `${Math.round(shift)}px`);
  const marker = fn.getBoundingClientRect();
  if (r.bottom > window.innerHeight - EDGE && marker.top - r.height > EDGE) fn.dataset.above = "";
}

export function setupFootnotes(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(".fn").forEach((fn) => {
    const reset = () => delete fn.dataset.dismissed;
    fn.addEventListener("pointerenter", () => place(fn));
    fn.addEventListener("focusin", () => place(fn));
    fn.addEventListener("pointerleave", reset);
    fn.addEventListener("focusout", reset);
    fn.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") fn.dataset.dismissed = "";
    });
  });
}
