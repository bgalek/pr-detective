import data from "./levels.json";

export type DiffKind = "+" | "-" | " ";

export type DiffLine = {
  kind: DiffKind;
  text: string;
  /** the line that gives the fake PR away (highlighted on reveal) */
  tell?: boolean;
};

export type DiffFile = {
  path: string;
  lines: DiffLine[];
};

export type Level = {
  id: string;
  title: string;
  author: string;
  branch: string;
  description: string;
  files: DiffFile[];
  fake: boolean;
  explanation: string;
  source?: { label: string; url: string };
};

// JSON widens diff markers to string; the editor schema and data tests validate them.
export const LEVELS = data.levels as Level[];
