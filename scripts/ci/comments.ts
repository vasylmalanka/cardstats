import { existsSync } from "node:fs";

const HASH = /^\s*#(?<leading>.*)$|\s#\s(?<trailing>.*)$/;
const DASHES = /--(?<leading>.*)$/;
const SLASHES = /(?:^|\s)(?:\/\/|\/\*|<!--)(?<leading>.*)$/;
const ADR_LINK = /^docs\/adr\/\d{4}-[a-z0-9-]+\.md$/;

function commentSyntax(file: string): RegExp | undefined {
  if (/\.(sh|ya?ml|gitignore)$|^\.githooks\//.test(file)) return HASH;
  if (file.endsWith(".sql")) return DASHES;
  if (/\.(html|css|jsonc)$/.test(file)) return SLASHES;
  return undefined;
}

export function forbiddenComments(file: string, text: string): string[] {
  const syntax = commentSyntax(file);
  if (!syntax) return [];
  return text.split("\n").flatMap((line, index) => {
    if (index === 0 && line.startsWith("#!")) return [];
    const match = syntax.exec(line);
    if (!match) return [];
    const comment = (match.groups?.leading ?? match.groups?.trailing ?? "").trim();
    return ADR_LINK.test(comment) && existsSync(comment) ? [] : [`${file}:${index + 1}: ${line.trim()}`];
  });
}
