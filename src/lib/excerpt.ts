// The start of a Markdown text as plain text, for meta descriptions and link previews.
// Cuts at a word, and leaves out markup, note markers and the notes themselves
// (src/lib/footnotes.ts).
const NOTES = /^(foot)?notes:?[ \t]*$/im;

export function excerpt(markdown: string, max = 160): string {
  const notesAt = markdown.search(NOTES);
  let s = notesAt < 0 ? markdown : markdown.slice(0, notesAt).replace(/\[\d+\]/g, "");
  s = s
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^[ \t]*([-*_][ \t]*){3,}$/gm, " ")
    .replace(/^[ \t]*(>[ \t]?|#{1,6}[ \t]+|[-*+][ \t]+)+/gm, "")
    .replace(/\\$/gm, " ")
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
    .replace(/\*(?=\S)([^*]+?)(?<=\S)\*/g, "$1")
    // "_" inside a word (snake_case) is not emphasis.
    .replace(/(?<![\p{L}\p{N}_])_(?=\S)([^_]+?)(?<=\S)_(?![\p{L}\p{N}_])/gu, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?])/g, "$1")
    .trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 0 ? space : max - 1).replace(/[\s.,;:–-]+$/, "")}…`;
}
