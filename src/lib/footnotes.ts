// Footnotes for all Markdown text (letters, works, about): a tree transform, run as a Sätteri (Astro's Markdown
// processor) hast plugin, `footnotesPlugin`, wired in astro.config.mjs.
//
// Authors write notes the plain way, which survives any editor (the CMS included):
//
//   ... displaced by the Olympics [1].
//
//   ---
//
//   Notes:
//
//   1. More generally, ...
//
// When a document ends its last ordered list right after a paragraph that reads "Notes"
// or "Footnotes" (colon optional), every "[n]" in the text before it, with n a note in
// that list, becomes a link to note n plus a copy of the note that pops up on hover (the
// styles are in src/styles/footnotes.css, the positioning in src/scripts/footnotes.ts).
// Each note gets an id and a link back to the first place it is cited. A document
// without such a list is left alone, so "[2016]" in running text stays text.
import type { Element, ElementContent, Root, RootContent, Text } from "hast";
import type { HastPluginDefinition } from "satteri";

const NOTES_LABEL = /^(foot)?notes:?$/i;
const REF = /\[(\d+)\]/g;

// Elements that may sit inside a <p>. Anything else in a note is turned into a <span> in
// the pop-up, or the HTML parser would close the paragraph around it.
const PHRASING = new Set([
  "a",
  "abbr",
  "b",
  "br",
  "cite",
  "code",
  "del",
  "em",
  "i",
  "img",
  "mark",
  "q",
  "s",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "u",
]);
// Never look for "[n]" inside these.
const SKIP = new Set(["a", "code", "pre", "script", "style"]);

const isElement = (n: RootContent | ElementContent): n is Element => n.type === "element";

function textOf(n: RootContent | ElementContent): string {
  if (n.type === "text") return n.value;
  if (n.type === "element") return n.children.map(textOf).join("");
  return "";
}

function el(
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[],
): Element {
  return { type: "element", tagName, properties, children };
}

// The note's content, made safe to sit inline in a paragraph: block elements become
// spans, ids are dropped (they would be duplicates) and links leave the tab order (the
// pop-up is aria-hidden; keyboard and screen-reader users follow the link to the note).
function inlineCopy(nodes: ElementContent[]): ElementContent[] {
  return nodes.flatMap((n): ElementContent[] => {
    if (n.type === "text") return [{ type: "text", value: n.value }];
    if (n.type !== "element") return [];
    const { id: _id, ...props } = n.properties;
    const children = inlineCopy(n.children);
    if (n.tagName === "a") return [el("a", { ...props, tabIndex: -1 }, children)];
    if (PHRASING.has(n.tagName)) return [el(n.tagName, props, children)];
    return [el("span", { className: ["fn-block"] }, children)];
  });
}

// Rewrites `tree` in place. Returns false when the document has no notes list.
export function transformFootnotes(tree: Root): boolean {
  const kids = tree.children;
  let listAt = -1;
  for (let i = kids.length - 1; i >= 0; i--) {
    const k = kids[i];
    if (isElement(k) && k.tagName === "ol") {
      listAt = i;
      break;
    }
  }
  if (listAt < 0) return false;
  let labelAt = listAt - 1;
  while (labelAt >= 0 && kids[labelAt].type === "text" && !textOf(kids[labelAt]).trim()) labelAt--;
  const label = kids[labelAt];
  if (
    !label ||
    !isElement(label) ||
    label.tagName !== "p" ||
    !NOTES_LABEL.test(textOf(label).trim())
  )
    return false;

  const list = kids[listAt] as Element;
  const start = Number(list.properties.start ?? 1) || 1;
  const items = list.children.filter((c): c is Element => isElement(c) && c.tagName === "li");
  const notes = new Map(items.map((li, i) => [start + i, li]));
  const cited = new Set<number>();

  const ref = (n: number, li: Element): Element => {
    const first = !cited.has(n);
    cited.add(n);
    return el("span", { className: ["fn"] }, [
      el(
        "a",
        {
          className: ["fn-ref"],
          href: `#fn-${n}`,
          ...(first ? { id: `fnref-${n}` } : {}),
          ariaLabel: `Note ${n}`,
        },
        [{ type: "text", value: `[${n}]` }],
      ),
      el("span", { className: ["fn-pop"], ariaHidden: "true" }, [
        el("span", { className: ["fn-num"] }, [{ type: "text", value: `${n}.` }]),
        { type: "text", value: " " },
        ...inlineCopy(li.children),
      ]),
    ]);
  };

  const walk = (parent: Root | Element) => {
    parent.children = parent.children.flatMap((child): any[] => {
      if (child.type === "element") {
        if (!SKIP.has(child.tagName)) walk(child);
        return [child];
      }
      if (child.type !== "text") return [child];
      const out: ElementContent[] = [];
      let last = 0;
      for (const m of child.value.matchAll(REF)) {
        const li = notes.get(Number(m[1]));
        if (!li) continue;
        if (m.index > last) out.push({ type: "text", value: child.value.slice(last, m.index) });
        out.push(ref(Number(m[1]), li));
        last = m.index + m[0].length;
      }
      if (!out.length) return [child];
      if (last < child.value.length)
        out.push({ type: "text", value: child.value.slice(last) } as Text);
      return out;
    });
  };
  // Only the text before the notes: a note may itself mention "[2]".
  const body = el("div", {}, kids.slice(0, labelAt) as ElementContent[]);
  walk(body);
  tree.children = [...(body.children as RootContent[]), ...kids.slice(labelAt)];

  for (const [n, li] of notes) {
    li.properties.id = `fn-${n}`;
    if (!cited.has(n)) continue;
    const back = el(
      "a",
      { className: ["fn-back"], href: `#fnref-${n}`, ariaLabel: `Back to note ${n} in the text` },
      [{ type: "text", value: "↩" }],
    );
    // In a loose list the note's text is in paragraphs: put the link at the end of the last one.
    const lastP = [...li.children]
      .reverse()
      .find((c): c is Element => isElement(c) && c.tagName === "p");
    (lastP ?? li).children.push({ type: "text", value: " " }, back);
  }
  return true;
}

export const footnotesPlugin: HastPluginDefinition = {
  name: "footnotes",
  after(root, ctx) {
    // Sätteri hands plugins a read-only view of the tree: work on a plain copy.
    if (!ctx.source.includes("[")) return;
    const tree = JSON.parse(JSON.stringify(root)) as Root;
    if (transformFootnotes(tree)) ctx.replaceNode(root, tree);
  },
};
