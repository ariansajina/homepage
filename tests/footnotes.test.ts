// Unit tests for the footnote transform (src/lib/footnotes.ts). Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Element, ElementContent, Root, RootContent } from "hast";
import { transformFootnotes } from "../src/lib/footnotes.ts";

const t = (value: string): ElementContent => ({ type: "text", value });
const h = (tagName: string, children: ElementContent[], properties = {}): Element => ({
  type: "element",
  tagName,
  properties,
  children,
});
const doc = (...children: RootContent[]): Root => ({ type: "root", children });

const notes = (...items: ElementContent[][]): RootContent[] => [
  h("hr", []),
  t("\n"),
  h("p", [t("Notes:")]),
  t("\n"),
  h(
    "ol",
    items.map((c) => h("li", c)),
  ),
];

const find = (n: Root | Element, pred: (e: Element) => boolean): Element[] =>
  n.children.flatMap((c) =>
    c.type === "element" ? [...(pred(c) ? [c] : []), ...find(c, pred)] : [],
  );
const cls = (name: string) => (e: Element) =>
  (e.properties.className as string[] | undefined)?.includes(name) ?? false;

test("markers become note links with a pop-up copy of the note", () => {
  const tree = doc(
    h("p", [t("One [1], two [2] and again [1].")]),
    ...notes(
      [t("First "), h("a", [t("link")], { href: "https://x.test", id: "a" })],
      [t("Second")],
    ),
  );
  assert.equal(transformFootnotes(tree), true);
  const refs = find(tree, cls("fn-ref"));
  assert.deepEqual(
    refs.map((r) => [r.properties.href, r.properties.id]),
    [
      ["#fn-1", "fnref-1"],
      ["#fn-2", "fnref-2"],
      ["#fn-1", undefined],
    ],
  );
  const pop = find(tree, cls("fn-pop"))[0];
  const popLink = find(pop, (e) => e.tagName === "a")[0];
  assert.equal(popLink.properties.tabIndex, -1);
  assert.equal(popLink.properties.id, undefined);
  const lis = find(tree, (e) => e.tagName === "li");
  assert.deepEqual(
    lis.map((li) => li.properties.id),
    ["fn-1", "fn-2"],
  );
  assert.equal(find(lis[0], cls("fn-back"))[0].properties.href, "#fnref-1");
});

test("block content in a note is inlined, so the pop-up can sit in a paragraph", () => {
  const tree = doc(h("p", [t("See [1].")]), ...notes([h("p", [t("a")]), h("p", [t("b")])]));
  transformFootnotes(tree);
  const pop = find(tree, cls("fn-pop"))[0];
  assert.equal(find(pop, (e) => e.tagName === "p").length, 0);
  assert.equal(find(pop, cls("fn-block")).length, 2);
});

test("numbers outside the notes list, links and code are left alone", () => {
  const tree = doc(
    h("p", [t("Years [2016] and [3], "), h("code", [t("[1]")]), t(".")]),
    ...notes([t("Only note")]),
  );
  transformFootnotes(tree);
  assert.equal(find(tree, cls("fn-ref")).length, 0);
  assert.equal(find(tree, cls("fn-back")).length, 0);
});

test("a document without a Notes list is not touched", () => {
  const tree = doc(h("p", [t("In [1] we see.")]), h("ol", [h("li", [t("a list")])]));
  const before = JSON.stringify(tree);
  assert.equal(transformFootnotes(tree), false);
  assert.equal(JSON.stringify(tree), before);
});
