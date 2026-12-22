// Unit tests for the plain-text excerpt (src/lib/excerpt.ts). Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { excerpt } from "../src/lib/excerpt.ts";

test("markup is dropped, its text is kept", () => {
  assert.equal(
    excerpt("_Unisono_ is **live** at [pleskal.dk](https://pleskal.dk/).\n\n> A `quote`<br>here"),
    "Unisono is live at pleskal.dk. A quote here",
  );
  assert.equal(excerpt("a snake_case_name and De|code"), "a snake_case_name and De|code");
});

test("notes and their markers are left out; without notes, [n] is text", () => {
  assert.equal(excerpt("A claim [1].\n\n---\n\nNotes:\n\n1. The note."), "A claim.");
  assert.equal(excerpt("In [2016] it began."), "In [2016] it began.");
});

test("long text is cut at a word", () => {
  assert.equal(excerpt("one two, three four", 12), "one two…");
  assert.ok(excerpt("word ".repeat(100)).length <= 160);
  assert.equal(excerpt(""), "");
});
