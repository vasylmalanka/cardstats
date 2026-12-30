import { builtinModules } from "node:module";

const message =
  "core uses no platform APIs, because the extension, the Worker and scripts all run it. Take the data as a parameter and let the caller do the platform work.";

const platformGlobals = [
  "Buffer",
  "XMLHttpRequest",
  "Request",
  "Response",
  "browser",
  "caches",
  "chrome",
  "console",
  "crypto",
  "document",
  "fetch",
  "localStorage",
  "location",
  "navigator",
  "process",
  "require",
  "sessionStorage",
  "setInterval",
  "setTimeout",
  "window",
];

export const platformSelectors = [
  { selector: "TSTypeReference[typeName.name=/^(D1\\w+|KVNamespace|Document|Element|HTMLElement|Request|Response)$/]", message },
  { selector: "ImportExpression[source.value=/^(node|cloudflare):/]", message },
];

export const portableCoreRules = {
  "no-restricted-globals": [
    "error",
    { globals: platformGlobals.map((name) => ({ name, message })), checkGlobalObject: true },
  ],
  "no-restricted-imports": [
    "error",
    {
      paths: builtinModules.map((name) => ({ name, message })),
      patterns: [{ regex: "^(node|cloudflare):", message }],
    },
  ],
};
