import { useState } from "react";
import { useData } from "../store";
import { uid } from "../data";
import type { Hero } from "../types";
import { HeroCardView } from "../cardviews";
import { Empty, Field, ImageField, Modal, NumberField } from "../ui";

export function Heroes() {
  const { data, update, canEdit } = useData();
  const [edit, setEdit] = useState<{ hero: Hero; isNew: boolean } | null>(null);
  const blank = (): Hero => ({ id: uid(), name: "", image: "", spellName: "", spellText: "", notes: "", hp: 5 });
  const save = () => {
    if (!edit) return;
    const h = edit.hero;
    update((d) => ({ ...d, heroes: edit.isNew ? [...d.heroes, h] : d.heroes.map((x) => (x.id === h.id ? h : x)) }));
    setEdit(null);
  };
  const dup = (id: string) => update((d) => {
    const i = d.heroes.findIndex((h) => h.id === id);
    if (i < 0) return d;
    const copy = { ...d.heroes[i], id: uid(), name: (d.heroes[i].name || "Héros") + " (copie)" };
    return { ...d, heroes: [...d.heroes.slice(0, i + 1), copy, ...d.heroes.slice(i + 1)] };
  });
  const del = (id: string, name: string) => {
    if (window.confirm("Supprimer le héros « " + (name || "sans nom") + " » ?")) update((d) => ({ ...d, heroes: d.heroes.filter((h) => h.id !== id) }));
  };
  return (
    <div className="page">
      <div className="page-head">
        <h1>🦸 Héros</h1>
        {canEdit && <button className="btn primary big" onClick={() => setEdit({ hero: blank(), isNew: true })}>＋ Nouveau héros</button>}
      </div>
      <p className="muted">Chaque joueur tire (ou choisit) un héros au début de la partie. Chaque héros a un sort.</p>
      {data.heroes.length === 0 ? (
        <Empty icon="🦸" title="Aucun héros pour l'instant"><p>{canEdit ? "Clique sur « Nouveau héros » pour créer le premier." : "Rien à voir pour l'instant."}</p></Empty>
      ) : (
        <div className="card-grid">
          {data.heroes.map((h) => (
            <div key={h.id} className="card-slot">
              <HeroCardView hero={h} />
              {h.notes && <div className="slot-notes">📝 {h.notes}</div>}
              {canEdit && <div className="slot-actions">
                <button className="btn" onClick={() => setEdit({ hero: { ...h }, isNew: false })}>✏️ Modifier</button>
                <button className="btn" onClick={() => dup(h.id)}>📑 Dupliquer</button>
                <button className="btn danger" onClick={() => del(h.id, h.name)}>🗑️</button>
              </div>}
            </div>
          ))}
        </div>
      )}
      {edit && (
        <Modal title={edit.isNew ? "Nouveau héros" : "Modifier le héros"} onClose={() => setEdit(null)}>
          <div className="editor">
            <div className="editor-form">
              <Field label="Nom du héros"><input autoFocus value={edit.hero.name} onChange={(e) => setEdit({ ...edit, hero: { ...edit.hero, name: e.target.value } })} /></Field>
              <ImageField value={edit.hero.image} onChange={(v) => setEdit({ ...edit, hero: { ...edit.hero, image: v } })} />
              <Field label="Nom du sort"><input value={edit.hero.spellName} onChange={(e) => setEdit({ ...edit, hero: { ...edit.hero, spellName: e.target.value } })} /></Field>
              <Field label="Description du sort"><textarea rows={3} value={edit.hero.spellText} onChange={(e) => setEdit({ ...edit, hero: { ...edit.hero, spellText: e.target.value } })} /></Field>
              <NumberField label="Points de vie de base" min={1} max={30} value={edit.hero.hp} hint="5 par défaut." onChange={(n) => setEdit({ ...edit, hero: { ...edit.hero, hp: n } })} />
              <Field label="Notes (facultatif)" hint="Pour toi : idées, équilibrage… (non imprimé)"><textarea rows={2} value={edit.hero.notes} onChange={(e) => setEdit({ ...edit, hero: { ...edit.hero, notes: e.target.value } })} /></Field>
            </div>
            <div className="editor-preview">
              <div className="preview-label">Aperçu en direct</div>
              <HeroCardView hero={edit.hero} />
            </div>
          </div>
          <div className="modal-foot">
            <button className="btn" onClick={() => setEdit(null)}>Annuler</button>
            <button className="btn primary big" onClick={save}>💾 Enregistrer le héros</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
