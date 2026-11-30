import { type ReactNode } from "react";
import { type DiffFile } from "../data/levels.ts";
function FileIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5c.138 0 .25-.112.25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z" />
    </svg>
  );
}

/** On reveal, expose invisible tricks: non-ASCII chars and long whitespace runs. */
function renderCodeLine(text: string, reveal: boolean): ReactNode {
  if (!reveal) return text;

  const fragments: ReactNode[] = [];
  let index = 0;
  while (index < text.length) {
    if (text[index] === " ") {
      let end = index + 1;
      while (text[end] === " ") end++;
      const spaces = text.slice(index, end);
      fragments.push(
        spaces.length >= 20 ? (
          <span className="ws" title={`${spaces.length} spaces`} key={index}>
            {spaces}
          </span>
        ) : (
          spaces
        ),
      );
      index = end;
      continue;
    }

    const codePoint = text.codePointAt(index)!;
    const character = String.fromCodePoint(codePoint);
    fragments.push(
      codePoint > 0x7f ? (
        <mark title={`U+${codePoint.toString(16)}`} key={index}>
          {character}
        </mark>
      ) : (
        character
      ),
    );
    index += character.length;
  }
  return fragments;
}

export default function DiffFileView({ file, reveal }: { file: DiffFile; reveal: boolean }) {
  let oldNumber = 1;
  let newNumber = 1;
  const numberedLines = [];
  for (const line of file.lines) {
    numberedLines.push({
      line,
      oldLineNumber: line.kind === "+" ? "" : oldNumber++,
      newLineNumber: line.kind === "-" ? "" : newNumber++,
    });
  }
  const additions = file.lines.filter((line) => line.kind === "+").length;
  const deletions = file.lines.filter((line) => line.kind === "-").length;

  return (
    <section className={`Box file mb-3${reveal ? " revealed" : ""}`}>
      <div className="Box-header d-flex flex-items-center gap-2 py-2">
        <span className="color-fg-muted">
          <FileIcon />
        </span>
        <span className="path flex-auto">{file.path}</span>
        <span className="diffstat">
          <b className="color-fg-success">+{additions}</b>{" "}
          <b className="color-fg-danger">−{deletions}</b>
        </span>
      </div>
      {/* Scrollable code must be keyboard reachable, including in Safari. */}
      <section
        className="scroll"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Scrollable code needs keyboard access in Safari.
        tabIndex={0}
        aria-label={`${file.path} code diff, scroll horizontally to inspect all code`}
      >
        <table>
          <caption className="visually-hidden">Changes to {file.path}</caption>
          <colgroup>
            <col className="line-number-column" />
            <col className="line-number-column" />
            <col className="change-marker-column" />
            <col />
          </colgroup>
          <thead className="visually-hidden">
            <tr>
              <th scope="col">Old line</th>
              <th scope="col">New line</th>
              <th scope="col">Change</th>
              <th scope="col">Code</th>
            </tr>
          </thead>
          <tbody>
            {numberedLines.map(({ line, oldLineNumber, newLineNumber }, index) => {
              const rowClassName = [
                line.kind === "+" ? "add" : line.kind === "-" ? "del" : "ctx",
                reveal && line.tell ? "tell" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <tr className={rowClassName} key={`${index}-${line.kind}`}>
                  <td className="num">{oldLineNumber}</td>
                  <td className="num">{newLineNumber}</td>
                  <td className="sign">{line.kind}</td>
                  <td className="code">{renderCodeLine(line.text, reveal)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </section>
  );
}
