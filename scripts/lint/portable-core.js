import { builtinModules } from "node:module";

const fix =
  "core runs in the extension, the Worker and scripts, so it can't use what only some of them have. Take the data as a parameter and let the caller do the platform work.";

const platformGlobals = [
  "Buffer",
  "Request",
  "Response",
  "browser",
  "caches",
  "chrome",
  "document",
  "fetch",
  "localStorage",
  "location",
  "navigator",
  "process",
  "require",
  "sessionStorage",
  "window",
];

export const platformTypes = [
  { selector: "TSTypeReference[typeName.name=/^(D1\\w+|Document|Element|HTMLElement|Request|Response)$/]", message: fix },
];

export const portableCoreRules = {
  "no-restricted-globals": [
    "error",
    { globals: platformGlobals.map((name) => ({ name, message: fix })), checkGlobalObject: true },
  ],
  "no-restricted-imports": [
    "error",
    {
      paths: builtinModules.map((name) => ({ name, message: fix })),
      patterns: [{ regex: "^(node|cloudflare):", message: fix }],
    },
  ],
};
