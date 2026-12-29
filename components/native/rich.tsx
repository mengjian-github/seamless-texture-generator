import { Fragment, type ReactNode } from "react";

/** Render approved copy that carries light markdown: **bold**, [links](href), `code`. */
export function renderInline(text: string | undefined | null): ReactNode {
  if (!text) return null;
  const parts: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(<Fragment key={key++}>{text.slice(last, m.index)}</Fragment>);
    if (m[1] !== undefined) parts.push(<strong key={key++}>{m[1]}</strong>);
    else if (m[2] !== undefined) {
      const href = m[3];
      const external = /^https?:\/\//i.test(href);
      parts.push(
        <a key={key++} href={href} {...(external ? { rel: "noopener noreferrer" } : {})}>
          {m[2]}
        </a>,
      );
    } else parts.push(<code key={key++}>{m[4]}</code>);
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(<Fragment key={key++}>{text.slice(last)}</Fragment>);
  return <>{parts}</>;
}

/** Split one paragraph into sentences so list/step bodies can be scanned
 *  line by line; the words themselves are never changed. */
export function sentenceLines(text: string | undefined | null): ReactNode {
  const sentences = (text ?? "")
    .split(/\n{2,}/)
    .flatMap((p) => p.trim().split(/(?<=[.!?;])\s+(?=[A-Z"'(])/))
    .map((s) => s.trim())
    .filter(Boolean);
  if (!sentences.length) return null;
  if (sentences.length === 1) return richParagraphs(sentences[0]);
  return (
    <ul className="line-list">
      {sentences.map((s, i) => (
        <li key={i}>{renderInline(s)}</li>
      ))}
    </ul>
  );
}

export function richParagraphs(text: string | undefined | null): ReactNode {
  const blocks = (text ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return blocks.map((p, i) => <p key={i}>{renderInline(p)}</p>);
}

export type CopyTable = {
  columns?: string[];
  rows?: Array<{ cells?: string[] } | string[]>;
  caption?: string;
  note?: string;
};

export function CopyTableBlock({ table }: { table: CopyTable }) {
  const columns = table.columns ?? [];
  const rows = table.rows ?? [];
  return (
    <>
      <div className="ss-scroll">
        <table className="spec-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={i} scope="col">
                  {renderInline(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => {
              const cells = Array.isArray(row) ? row : (row.cells ?? []);
              return (
                <tr key={ri}>
                  {cells.map((cell, ci) => (
                    <td key={ci}>{renderInline(cell)}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {table.note ? <p className="table-note">{renderInline(table.note)}</p> : null}
    </>
  );
}
