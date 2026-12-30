import { ESLint } from "eslint";
import tseslint from "typescript-eslint";

const eslint = new ESLint({ overrideConfig: [tseslint.configs.disableTypeChecked] });

export async function lintErrors(filePath: string, code: string): Promise<string[]> {
  const results = await eslint.lintText(code, { filePath });
  return results.flatMap((result) => result.messages.map((m) => `${m.ruleId ?? "parse"}: ${m.message}`));
}

export async function lintErrorsAbout(text: string, filePath: string, code: string): Promise<string[]> {
  return (await lintErrors(filePath, code)).filter((error) => error.includes(text));
}
