import { useRef, useState } from "react";
import { useData } from "../store";
import { DEFAULT_RULES } from "../data";
import { Markdown } from "../markdown";

export function Rules() {
  const { data, update, canEdit } = useData();
  const [editing, setEditing] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const set = (v: string) => update((d) => ({ ...d, rules: v }));

  const change = (fn: (text: string, s: number, e: number) => { text: string; s: number; e: number }) => {
    const el = ta.current;
    if (!el) return;
    const r = fn(el.value, el.selectionStart, el.selectionEnd);
    set(r.text);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(r.s, r.e); });
  };
  const wrap = (a: string, b = a) => change((t, s, e) => {
    const sel = t.slice(s, e) || "texte";
    return { text: t.slice(0, s) + a + sel + b + t.slice(e), s: s + a.length, e: s + a.length + sel.length };
  });
  const prefix = (p: string) => change((t, s, e) => {
    const start = t.lastIndexOf("\n", s - 1) + 1;
    const sel = t.slice(start, e) || "texte";
    const out = sel.split("\n").map((l) => p + l).join("\n");
    return { text: t.slice(0, start) + out + t.slice(e), s: start + p.length, e: start + out.length };
  });

  return (
    <div className="page">
      <div className="page-head">
        <h1>📜 Règles</h1>
        <div className="head-actions no-print">
          <button className="btn" onClick={() => window.print()}>🖨️ Imprimer</button>
          {canEdit && <button className={"btn big " + (editing ? "" : "primary")} onClick={() => setEditing(!editing)}>
            {editing ? "👁️ Voir la lecture" : "✏️ Modifier"}
          </button>}
        </div>
      </div>

      {editing && canEdit ? (
        <div className="rules-edit">
          <div className="rules-toolbar no-print">
            <button className="btn" onClick={() => prefix("# ")}>Titre</button>
            <button className="btn" onClick={() => prefix("## ")}>Sous-titre</button>
            <button className="btn" onClick={() => prefix("### ")}>Petit titre</button>
            <button className="btn" onClick={() => wrap("**")}><b>G</b>ras</button>
            <button className="btn" onClick={() => wrap("*")}><i>Italique</i></button>
            <button className="btn" onClick={() => prefix("- ")}>• Liste</button>
            <button className="btn" onClick={() => prefix("1. ")}>1. Liste numérotée</button>
            <button className="btn" onClick={() => prefix("> ")}>💡 Note</button>
            <button className="btn danger" onClick={() => { if (window.confirm("Remettre le texte des règles d'origine ? Tes modifications seront perdues.")) set(DEFAULT_RULES); }}>↺ Texte d'origine</button>
          </div>
          <div className="rules-split">
            <textarea ref={ta} className="rules-textarea" value={data.rules} onChange={(e) => set(e.target.value)} spellCheck lang="fr" aria-label="Texte des règles" />
            <div className="rules-live"><Markdown source={data.rules} /></div>
          </div>
          <p className="muted">Astuce : sélectionne du texte puis clique sur un bouton pour le mettre en forme. Les modifications sont enregistrées automatiquement.</p>
        </div>
      ) : (
        <article className="rules-read"><Markdown source={data.rules} /></article>
      )}
    </div>
  );
}
