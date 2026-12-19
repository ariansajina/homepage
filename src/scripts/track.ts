// Send a named event to Umami (src/lib/analytics.ts adds its script). Does nothing when
// the script isn't there: analytics off, Do Not Track, or blocked. Never throws, so a
// tracking problem can't break the control that sent it. Event data must stay free of
// anything about the visitor: only what they did (a track title, say).

type EventData = Record<string, string | number>;

declare global {
  interface Window {
    umami?: { track: (name: string, data?: EventData) => unknown };
  }
}

export function track(name: string, data?: EventData): void {
  try {
    window.umami?.track(name, data);
  } catch {
    /* analytics must never break the page */
  }
}
