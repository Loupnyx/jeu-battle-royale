import type { ReactNode } from "react";

function inline(text: string, base: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={base + i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={base + i}>{p.slice(1, -1)}</em>;
    return p;
  });
}

/** Mini rendu Markdown : titres, listes, citations, gras, italique. */
export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r/g, "").split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i];
    const key = "b" + k++;
    if (!line.trim()) { i++; continue; }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const lvl = h[1].length;
      const c = inline(h[2], key);
      out.push(lvl === 1 ? <h1 key={key}>{c}</h1> : lvl === 2 ? <h2 key={key}>{c}</h2> : <h3 key={key}>{c}</h3>);
      i++; continue;
    }
    if (/^---+$/.test(line.trim())) { out.push(<hr key={key} />); i++; continue; }
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push(<blockquote key={key}>{inline(buf.join(" "), key)}</blockquote>);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
      out.push(<ul key={key}>{items.map((t, j) => <li key={j}>{inline(t, key + j)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, "")); i++; }
      out.push(<ol key={key}>{items.map((t, j) => <li key={j}>{inline(t, key + j)}</li>)}</ol>);
      continue;
    }
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|>|---+$|\s*[-*]\s+|\s*\d+[.)]\s+)/.test(lines[i])) { buf.push(lines[i]); i++; }
    out.push(<p key={key}>{inline(buf.join(" "), key)}</p>);
  }
  return <div className="md">{out}</div>;
}
