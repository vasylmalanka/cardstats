const SECTIONS = ["What changes", "Architecture", "Decisions", "Merge risk"];
const CODE_BLOCK = /^```[\s\S]*?^```/gm;

type Section = { title: string; content: string };

function sectionsOf(text: string): Section[] {
  return text
    .replace(CODE_BLOCK, "(code block)")
    .split(/^#{1,2} /m)
    .slice(1)
    .map((section) => {
      const [title = "", ...content] = section.split("\n");
      return { title: title.trim(), content: content.join("\n").trim() };
    });
}

export function briefProblems(description: string): string[] {
  const sections = sectionsOf(description.replaceAll("\r\n", "\n"));
  const missing = SECTIONS.filter((title) => !sections.some((section) => section.title === title && section.content));
  const unexpected = sections.filter(({ title }) => !SECTIONS.includes(title));
  return [
    ...missing.map((title) => `"## ${title}" is missing or empty. Add it; if there is nothing to report, say so in one sentence.`),
    ...unexpected.map(({ title }) => `"## ${title}" is not part of the brief. Move it into the collapsed "Details for agents" section.`),
  ];
}
