const TABLE = String.raw`[\"'\x60\[]?events\b`;
const WRITES_TO_EVENTS = [
  new RegExp(String.raw`\bUPDATE\s+(OR\s+\w+\s+)?${TABLE}`, "i"),
  new RegExp(String.raw`\bDELETE\s+FROM\s+${TABLE}`, "i"),
  new RegExp(String.raw`\bREPLACE\s+INTO\s+${TABLE}`, "i"),
  new RegExp(String.raw`\bINSERT\s+OR\s+REPLACE\s+INTO\s+${TABLE}`, "i"),
];

export function eventsImmutableProblems(file: string, text: string): string[] {
  if (!WRITES_TO_EVENTS.some((pattern) => pattern.test(text))) return [];
  return [
    `${file}: Events are immutable, so nothing may UPDATE, DELETE or REPLACE rows of the events table. Append a Compensating Event instead.`,
  ];
}
