import { dirname, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const CORE = "packages/core";

function areaOf(path) {
  const [top, name] = relative(root, path).split(sep);
  if (top === "apps" || top === "packages") return `${top}/${name}`;
  return top === "scripts" || top === "tests" ? top : undefined;
}

function problem(file, specifier) {
  const from = areaOf(file);
  if (!from) return undefined;

  const isPath = /^[./]/.test(specifier);
  if (isPath && areaOf(resolve(dirname(file), specifier)) === from) return undefined;
  if (!isPath && !specifier.startsWith("@cardstats/")) return undefined;
  if (from === CORE) {
    return "core imports nothing from the rest of the repo. Import core's own files by relative path, and move anything else core needs into packages/core.";
  }
  if (specifier === "@cardstats/core") return undefined;
  if (specifier.startsWith("@cardstats/core/") || (isPath && areaOf(resolve(dirname(file), specifier)) === CORE)) {
    return 'Import from "@cardstats/core" itself. If what you need is missing there, export it from core\'s index.';
  }
  return `${from} may import only its own files and "@cardstats/core". Move what both sides need, types included, into packages/core and import it from "@cardstats/core".`;
}

export const importBoundaries = {
  create(context) {
    const check = (source) => {
      if (typeof source?.value !== "string") return;
      const message = problem(context.filename, source.value);
      if (message) context.report({ node: source, message });
    };
    return {
      "ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression, TSImportType": (node) =>
        check(node.source),
    };
  },
};
