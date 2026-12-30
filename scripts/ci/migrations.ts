const QUOTED_OR_COMMENT = /'(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?\*\//g;
const CONTRACT_FILE = /^\d{4}_contract_[a-z0-9_]+\.sql$/;

export function isContractMigration(file: string): boolean {
  return CONTRACT_FILE.test(file);
}

export function migrationProblems(file: string, sql: string): string[] {
  return sql
    .replaceAll(QUOTED_OR_COMMENT, " _ ")
    .split(";")
    .flatMap((statement) => statementProblems(file, statement))
    .map((problem) => `${file}: ${problem}`);
}

function statementProblems(file: string, statement: string): string[] {
  const problems: string[] = [];
  if (/\bDROP\b/i.test(statement) && !isContractMigration(file)) {
    problems.push(
      "DROP breaks the previous version after a rollback. Drop only what the deployed version no longer uses, in a later PR, in a migration named NNNN_contract_<name>.sql.",
    );
  }
  if (/\bRENAME\b/i.test(statement)) {
    problems.push(
      "RENAME breaks the previous version after a rollback. Instead, add the new name and move the code to it, then drop the old one in a later PR.",
    );
  }
  if (/\bALTER\s+TABLE\b.*\bADD\b.*\bNOT\s+NULL\b/is.test(statement) && !/\bDEFAULT\b/i.test(statement)) {
    problems.push(
      "A new NOT NULL column makes the previous version's inserts fail after a rollback. Give it a default or make it nullable.",
    );
  }
  return problems;
}
