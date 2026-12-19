// Dances grid: one video open at a time, played in a modal <dialog> that goes full screen.
// The dialog's stage asks for full screen (browsers refuse it for a <dialog> itself); an
// iPhone, which can only show a <video> full screen, plays it in its own full-screen
// player instead. Playing a video pauses the music; closing it (button, Esc, or leaving
// full screen) lets the music pick up where it stopped.
//
// Analytics (src/scripts/track.ts): "dance-play" with { dance } = the title, once each
// time a dance with a video is opened. Pausing and resuming it inside the player is not
// counted again.

import { onPageLoad } from "./page-load";
import { track } from "./track";

type Dance = { id: string; title: string; length: string; video: string; poster: string };

function setup() {
  const dialog = document.querySelector<HTMLDialogElement>("[data-dance-dialog]");
  if (!dialog) return;
  const stage = dialog.querySelector<HTMLElement>("[data-dance-stage]")!;
  const video = dialog.querySelector<HTMLVideoElement>("[data-dance-video]")!;
  const empty = dialog.querySelector<HTMLElement>("[data-dance-empty]")!;

  const exitFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  const open = (d: Dance) => {
    dialog.setAttribute("aria-label", d.title);
    const has = !!d.video;
    video.hidden = !has;
    empty.hidden = has;
    if (has) {
      video.poster = d.poster;
      video.src = d.video;
    }
    dialog.showModal();
    stage.requestFullscreen?.().catch(() => {});
    if (has) {
      track("dance-play", { dance: d.title });
      video.play().catch(() => {});
    }
  };

  dialog.addEventListener("close", () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
    exitFullscreen();
    window.dispatchEvent(new Event("music:resume"));
  });
  video.addEventListener("play", () => window.dispatchEvent(new Event("music:hold")));
  // iPhone: leaving its full-screen player closes the video too.
  video.addEventListener("webkitendfullscreen", () => dialog.close());
  dialog.querySelector("[data-dance-close]")!.addEventListener("click", () => dialog.close());
  document.querySelectorAll<HTMLButtonElement>("[data-dance]").forEach((btn) => {
    btn.addEventListener("click", () => open(JSON.parse(btn.dataset.dance!)));
  });
}

// Leaving full screen (Esc, a system gesture) also closes the video.
document.addEventListener("fullscreenchange", () => {
  const dialog = document.querySelector<HTMLDialogElement>("[data-dance-dialog]");
  if (!document.fullscreenElement && dialog?.open) dialog.close();
});
onPageLoad(setup);
document.addEventListener("astro:before-swap", () => {
  document.querySelector<HTMLDialogElement>("[data-dance-dialog]")?.close();
});

export {};
