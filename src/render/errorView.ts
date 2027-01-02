import type { BlockIssue } from "../types";

/**
 * Shows parse and assembly problems inside the code block.
 *
 * Built with Obsidian's element helpers and plain text only. `innerHTML` is
 * both a review blocker for community plugins and an injection route for text
 * that came out of someone's note.
 */

export interface IssueReport {
  errors: BlockIssue[];
  warnings: BlockIssue[];
  /** The raw block text, used to turn a key into a line number. */
  source: string;
}

export function renderIssues(container: HTMLElement, report: IssueReport): void {
  container.replaceChildren();
  if (report.errors.length === 0 && report.warnings.length === 0) return;

  const list = createDiv({ cls: "flint-chart-issues" });

  for (const issue of report.errors) list.appendChild(row(issue, "error", report.source));
  for (const issue of report.warnings) list.appendChild(row(issue, "warning", report.source));

  container.appendChild(list);
}

function row(issue: BlockIssue, kind: "error" | "warning", source: string): HTMLElement {
  const el = createDiv({ cls: `flint-chart-${kind}` });
  el.appendChild(createSpan({ cls: "flint-chart-issue-label", text: kind === "error" ? "Error" : "Note" }));
  el.appendChild(createSpan({ cls: "flint-chart-issue-text", text: issue.message }));

  const line = issue.key === undefined ? undefined : lineOfKey(source, issue.key);
  if (line !== undefined) {
    el.appendChild(createSpan({ cls: "flint-chart-issue-line", text: `line ${line}` }));
  }
  return el;
}

/** Finds the 1-based line where a top-level YAML key is written. */
export function lineOfKey(source: string, key: string): number | undefined {
  const lines = source.split(/\r?\n/);
  const pattern = new RegExp(`^\\s*${escapeRegExp(key)}\\s*:`);
  for (let i = 0; i < lines.length; i++) {
    if (pattern.test(lines[i]!)) return i + 1;
  }
  return undefined;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
