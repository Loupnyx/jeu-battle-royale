import { useMemo, useState } from "react";
import { useData } from "../store";
import { uid } from "../data";
import { TYPES, TYPE_KEYS } from "../types";
import type { DefCard, OffCard, WeaponType } from "../types";
import { DeckBadge, DefCardView, OffCardView } from "../cardviews";
import { Empty, Field, ImageField, Modal, NumberField, TypeMulti, TypePicker } from "../ui";

type Edit = { kind: "off"; card: OffCard; isNew: boolean } | { kind: "def"; card: DefCard; isNew: boolean };

export function Cards() {
  const { data, update, canEdit } = useData();
  const [tab, setTab] = useState<"off" | "def">("off");
  const [filter, setFilter] = useState<WeaponType | "all">("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Edit | null>(null);

  const newOff = (): OffCard => ({ id: uid(), name: "", image: "", action: "", damage: 1, type: filter === "all" ? "corps" : filter, copiesAttack: 1, copiesDefense: 0 });
  const newDef = (): DefCard => ({ id: uid(), name: "", image: "", protection: 1, blocks: filter === "all" ? [] : [filter], text: "", copiesAttack: 0, copiesDefense: 1 });

  const offs = useMemo(() => data.offCards.filter((c) => (filter === "all" || c.type === filter) && c.name.toLowerCase().includes(q.toLowerCase())), [data.offCards, filter, q]);
  const defs = useMemo(() => data.defCards.filter((c) => (filter === "all" || c.blocks.includes(filter)) && c.name.toLowerCase().includes(q.toLowerCase())), [data.defCards, filter, q]);

  const save = () => {
    if (!edit) return;
    if (edit.kind === "off") {
      const c = edit.card;
      update((d) => ({ ...d, offCards: edit.isNew ? [...d.offCards, c] : d.offCards.map((x) => (x.id === c.id ? c : x)) }));
    } else {
      const c = edit.card;
      update((d) => ({ ...d, defCards: edit.isNew ? [...d.defCards, c] : d.defCards.map((x) => (x.id === c.id ? c : x)) }));
    }
    setEdit(null);
  };
  const dup = (kind: "off" | "def", id: string) =>
    update((d) => {
      const list = (kind === "off" ? d.offCards : d.defCards) as (OffCard | DefCard)[];
      const i = list.findIndex((c) => c.id === id);
      if (i < 0) return d;
      const copy = { ...list[i], id: uid(), name: (list[i].name || "Carte") + " (copie)" };
      const next = [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
      return kind === "off" ? { ...d, offCards: next as OffCard[] } : { ...d, defCards: next as DefCard[] };
    });
  const del = (kind: "off" | "def", id: string, name: string) => {
    if (!window.confirm("Supprimer la carte « " + (name || "sans nom") + " » ?")) return;
    update((d) => (kind === "off" ? { ...d, offCards: d.offCards.filter((c) => c.id !== id) } : { ...d, defCards: d.defCards.filter((c) => c.id !== id) }));
  };

  const list = tab === "off" ? offs : defs;
  const total = tab === "off" ? data.offCards.length : data.defCards.length;

  return (
    <div className="page">
      <div className="page-head">
        <h1>🃏 Cartes</h1>
        {canEdit && <button className="btn primary big" onClick={() => setEdit(tab === "off" ? { kind: "off", card: newOff(), isNew: true } : { kind: "def", card: newDef(), isNew: true })}>
          ＋ Nouvelle carte {tab === "off" ? "offensive" : "défensive"}
        </button>}
      </div>

      <div className="tabs">
        <button className={"tab" + (tab === "off" ? " on" : "")} onClick={() => setTab("off")}>⚔️ Offensives <span className="count">{data.offCards.length}</span></button>
        <button className={"tab" + (tab === "def" ? " on" : "")} onClick={() => setTab("def")}>🛡️ Défensives <span className="count">{data.defCards.length}</span></button>
      </div>

      <div className="toolbar">
        <div className="chips">
          <button className={"chip" + (filter === "all" ? " on" : "")} onClick={() => setFilter("all")}>Tous les types</button>
          {TYPE_KEYS.map((t) => (
            <button key={t} className={"chip" + (filter === t ? " on" : "")} style={{ "--c": TYPES[t].color } as React.CSSProperties} onClick={() => setFilter(t)}>
              {TYPES[t].icon} {TYPES[t].label}
            </button>
          ))}
        </div>
        <input className="search" placeholder="🔍 Chercher par nom…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {total === 0 ? (
        <Empty icon={tab === "off" ? "⚔️" : "🛡️"} title={"Aucune carte " + (tab === "off" ? "offensive" : "défensive") + " pour l'instant"}>
          <p>{canEdit ? "Clique sur « Nouvelle carte » pour créer la première." : "Rien à voir pour l'instant."}</p>
        </Empty>
      ) : list.length === 0 ? (
        <Empty icon="🔍" title="Aucune carte ne correspond à ce filtre" />
      ) : (
        <div className="card-grid">
          {tab === "off"
            ? offs.map((c) => (
                <div key={c.id} className="card-slot">
                  <OffCardView card={c} />
                  <DeckBadge card={c} />
                  {canEdit && <div className="slot-actions">
                    <button className="btn" onClick={() => setEdit({ kind: "off", card: { ...c }, isNew: false })}>✏️ Modifier</button>
                    <button className="btn" onClick={() => dup("off", c.id)}>📑 Dupliquer</button>
                    <button className="btn danger" onClick={() => del("off", c.id, c.name)}>🗑️</button>
                  </div>}
                </div>
              ))
            : defs.map((c) => (
                <div key={c.id} className="card-slot">
                  <DefCardView card={c} />
                  <DeckBadge card={c} />
                  {canEdit && <div className="slot-actions">
                    <button className="btn" onClick={() => setEdit({ kind: "def", card: { ...c, blocks: [...c.blocks] }, isNew: false })}>✏️ Modifier</button>
                    <button className="btn" onClick={() => dup("def", c.id)}>📑 Dupliquer</button>
                    <button className="btn danger" onClick={() => del("def", c.id, c.name)}>🗑️</button>
                  </div>}
                </div>
              ))}
        </div>
      )}

      {edit && (
        <Modal title={(edit.isNew ? "Nouvelle carte " : "Modifier la carte ") + (edit.kind === "off" ? "offensive" : "défensive")} onClose={() => setEdit(null)}>
          <div className="editor">
            <div className="editor-form">
              {edit.kind === "off" ? (
                <>
                  <Field label="Nom de la carte"><input autoFocus value={edit.card.name} onChange={(e) => setEdit({ ...edit, card: { ...edit.card, name: e.target.value } })} /></Field>
                  <TypePicker value={edit.card.type} onChange={(t) => setEdit({ ...edit, card: { ...edit.card, type: t } })} />
                  <NumberField label="Dégâts" value={edit.card.damage} onChange={(n) => setEdit({ ...edit, card: { ...edit.card, damage: n } })} />
                  <Field label="Action de la carte" hint="Ce que fait la carte quand on la joue.">
                    <textarea rows={3} value={edit.card.action} onChange={(e) => setEdit({ ...edit, card: { ...edit.card, action: e.target.value } })} />
                  </Field>
                  <ImageField value={edit.card.image} onChange={(v) => setEdit({ ...edit, card: { ...edit.card, image: v } })} />
                  <div className="deck-fields">
                    <span className="field-label">Dans quel(s) paquet(s) va cette carte ?</span>
                    <div className="deck-fields-row">
                      <NumberField label="⚔️ Exemplaires dans le paquet Attaque" min={0} max={99} value={edit.card.copiesAttack} onChange={(n) => setEdit({ ...edit, card: { ...edit.card, copiesAttack: n } })} />
                      <NumberField label="🛡️ Exemplaires dans le paquet Défense" min={0} max={99} value={edit.card.copiesDefense} onChange={(n) => setEdit({ ...edit, card: { ...edit.card, copiesDefense: n } })} />
                    </div>
                    <span className="field-hint">Mets 0 si la carte ne va pas dans ce paquet. Une carte peut être dans un seul paquet ou dans les deux.</span>
                  </div>
                </>
              ) : (
                <>
                  <Field label="Nom de la carte"><input autoFocus value={edit.card.name} onChange={(e) => setEdit({ ...edit, card: { ...edit.card, name: e.target.value } })} /></Field>
                  <NumberField label="Points de protection" value={edit.card.protection} onChange={(n) => setEdit({ ...edit, card: { ...edit.card, protection: n } })} />
                  <TypeMulti value={edit.card.blocks} onChange={(b) => setEdit({ ...edit, card: { ...edit.card, blocks: b } })} />
                  <Field label="Texte (facultatif)"><textarea rows={2} value={edit.card.text} onChange={(e) => setEdit({ ...edit, card: { ...edit.card, text: e.target.value } })} /></Field>
                  <ImageField value={edit.card.image} onChange={(v) => setEdit({ ...edit, card: { ...edit.card, image: v } })} />
                  <div className="deck-fields">
                    <span className="field-label">Dans quel(s) paquet(s) va cette carte ?</span>
                    <div className="deck-fields-row">
                      <NumberField label="⚔️ Exemplaires dans le paquet Attaque" min={0} max={99} value={edit.card.copiesAttack} onChange={(n) => setEdit({ ...edit, card: { ...edit.card, copiesAttack: n } })} />
                      <NumberField label="🛡️ Exemplaires dans le paquet Défense" min={0} max={99} value={edit.card.copiesDefense} onChange={(n) => setEdit({ ...edit, card: { ...edit.card, copiesDefense: n } })} />
                    </div>
                    <span className="field-hint">Mets 0 si la carte ne va pas dans ce paquet. Une carte peut être dans un seul paquet ou dans les deux.</span>
                  </div>
                </>
              )}
            </div>
            <div className="editor-preview">
              <div className="preview-label">Aperçu en direct</div>
              {edit.kind === "off" ? <OffCardView card={edit.card} /> : <DefCardView card={edit.card} />}
              <DeckBadge card={edit.card} />
            </div>
          </div>
          <div className="modal-foot">
            <button className="btn" onClick={() => setEdit(null)}>Annuler</button>
            <button className="btn primary big" onClick={save}>💾 Enregistrer la carte</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
