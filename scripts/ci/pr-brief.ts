const SECTIONS = ["What changes", "Architecture", "Decisions", "Merge risk"];
const MAX_VISIBLE_CHARACTERS = 1500;
const MAX_DECISIONS = 3;
const DECISION = /^(?: ?(?:[-*+]|\d+[.)])\s|#{3,6} |\*\*)/gm;
const CODE_BLOCK = /^ *(?<fence>`{3,}|~{3,})[^\n]*\n(?<code>[\s\S]*?)^ *\k<fence>[^\S\n]*$/gm;
const INLINE_CODE = /(?<!`)(?<ticks>`+)(?!`).+?(?<!`)\k<ticks>(?!`)/g;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const READABLE = /[\p{L}\p{N}]/u;
const DETAILS_START = /^<details>\s*<summary>Details for agents<\/summary>/m;
const DETAILS_TAG = /<(?<closing>\/?)details(?: [^>]*)?>/g;

type Section = { title: string; content: string };

function asRendered(description: string): string {
  return description
    .replaceAll("\r\n", "\n")
    .replace(CODE_BLOCK, (block: string, _fence: string, code: string) => (code.trim() ? "x" : " ").repeat(block.length))
    .replace(INLINE_CODE, (code) => "x".repeat(code.length))
    .replace(HTML_COMMENT, "");
}

function sectionsOf(text: string): Section[] {
  return text
    .split(/^#{1,2} /m)
    .slice(1)
    .map((section) => {
      const [title = "", ...content] = section.split("\n");
      return { title: title.trim(), content: content.join("\n").trim() };
    });
}

function splitDetails(text: string): { visible: string[]; details: string } {
  const start = DETAILS_START.exec(text);
  if (!start) return { visible: [text], details: "" };
  const contentStart = start.index + start[0].length;
  let depth = 1;
  for (const tag of text.slice(contentStart).matchAll(DETAILS_TAG)) {
    depth += tag.groups?.closing ? -1 : 1;
    if (depth === 0) {
      const contentEnd = contentStart + tag.index;
      return {
        visible: [text.slice(0, start.index), text.slice(contentEnd + tag[0].length)],
        details: text.slice(contentStart, contentEnd).trim(),
      };
    }
  }
  return { visible: [text], details: "" };
}

export function briefProblems(description: string): string[] {
  const { visible, details } = splitDetails(asRendered(description));
  const length = visible.join("").trim().length;
  const sections = visible.flatMap(sectionsOf);
  const missing = SECTIONS.filter((title) => !sections.some((section) => section.title === title && READABLE.test(section.content)));
  const unexpected = sections.filter(({ title }) => !SECTIONS.includes(title));
  const decisions = sections
    .filter(({ title }) => title === "Decisions")
    .reduce((count, { content }) => count + [...content.matchAll(DECISION)].length, 0);
  return [
    ...missing.map((title) => `"## ${title}" is missing or empty. Add it; if there is nothing to report, say so in one sentence.`),
    ...unexpected.map(({ title }) => `"## ${title}" is not part of the brief. Move it into the collapsed "Details for agents" section.`),
    ...(decisions > MAX_DECISIONS
      ? [`${decisions} decisions are visible, the limit is ${MAX_DECISIONS}. Keep those the owner might reverse and move the rest into the collapsed "Details for agents" section.`]
      : []),
    ...(READABLE.test(details)
      ? visible.some((text) => text.includes("<details"))
        ? ['There is another collapsed block outside "Details for agents". Move it inside, so that nothing else is hidden from the owner.']
        : []
      : ['The collapsed "Details for agents" section is missing, empty, open or never closed. Put evidence and smaller decisions between <details> with <summary>Details for agents</summary> and </details>.']),
    ...(length > MAX_VISIBLE_CHARACTERS
      ? [`The visible part has ${length} characters, the limit is ${MAX_VISIBLE_CHARACTERS}. Move what the owner doesn't need for merging into the collapsed "Details for agents" section.`]
      : []),
  ];
}
