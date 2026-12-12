import { useState } from "react";
import { useData } from "../store";
import { BOARD_COLS, TILE_COLORS } from "../data";
import type { Tile } from "../types";
import { TileView } from "../cardviews";
import { Field, ImageField, Modal } from "../ui";

export function Tiles() {
  const { data, update, canEdit } = useData();
  const [tab, setTab] = useState<"list" | "board">("list");
  const [edit, setEdit] = useState<{ index: number; tile: Tile } | null>(null);
  const [n, setN] = useState(2);

  const remaining = data.tiles.filter((t) => !t.removed).length;
  const toggle = (i: number) => update((d) => ({ ...d, tiles: d.tiles.map((t, j) => (j === i ? { ...t, removed: !t.removed } : t)) }));
  const resetBoard = () => update((d) => ({ ...d, tiles: d.tiles.map((t) => ({ ...t, removed: false })) }));
  const randomRemove = () =>
    update((d) => {
      const alive = d.tiles.map((t, i) => (t.removed ? -1 : i)).filter((i) => i >= 0);
      const pick = new Set<number>();
      const pool = [...alive];
      while (pick.size < Math.min(n, pool.length)) pick.add(pool[Math.floor(Math.random() * pool.length)]);
      return { ...d, tiles: d.tiles.map((t, i) => (pick.has(i) ? { ...t, removed: true } : t)) };
    });
  const save = () => {
    if (!edit) return;
    const { index, tile } = edit;
    update((d) => ({ ...d, tiles: d.tiles.map((t, i) => (i === index ? tile : t)) }));
    setEdit(null);
  };
  const clearTile = (i: number) => {
    if (!window.confirm("Vider le décor, l'image et l'effet de la tuile " + (i + 1) + " ?")) return;
    update((d) => ({ ...d, tiles: d.tiles.map((t, j) => (j === i ? { ...t, decor: "", image: "", effect: "" } : t)) }));
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>🗺️ Tuiles</h1>
      </div>
      <div className="tabs">
        <button className={"tab" + (tab === "list" ? " on" : "")} onClick={() => setTab("list")}>🧩 Les 24 tuiles</button>
        <button className={"tab" + (tab === "board" ? " on" : "")} onClick={() => setTab("board")}>🎯 Plateau</button>
      </div>

      {tab === "list" ? (
        <>
          <p className="muted">{canEdit ? "Les 24 tuiles existent déjà : clique sur une tuile pour lui donner un décor, une image et un effet." : "Les 24 tuiles du jeu. (Connecte-toi pour les modifier.)"}</p>
          <div className="tile-grid">
            {data.tiles.map((t, i) => (
              <div key={t.id} className="tile-slot">
                <button className="tile-btn" disabled={!canEdit} style={canEdit ? undefined : { cursor: "default" }} onClick={() => setEdit({ index: i, tile: { ...t } })} aria-label={(canEdit ? "Modifier la tuile " : "Tuile ") + (i + 1)}>
                  <TileView tile={t} index={i} />
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="muted">Simule le rétrécissement du terrain : clique sur une tuile pour la retirer (ou la remettre).{canEdit ? "" : " (En lecture seule, cette simulation n'est pas enregistrée.)"}</p>
          <div className="toolbar board-tools">
            <div className="board-count"><b>{remaining}</b> / {data.tiles.length} tuiles restantes</div>
            <div className="board-actions">
              <div className="mini-stepper">
                <button className="btn" onClick={() => setN(Math.max(1, n - 1))} aria-label="Moins">−</button>
                <span>{n}</span>
                <button className="btn" onClick={() => setN(Math.min(12, n + 1))} aria-label="Plus">+</button>
              </div>
              <button className="btn" onClick={randomRemove} disabled={remaining <= 1}>🎲 Retirer {n} au hasard</button>
              <button className="btn" onClick={resetBoard}>↺ Tout remettre</button>
            </div>
          </div>
          <div className="board" style={{ "--cols": BOARD_COLS } as React.CSSProperties}>
            {data.tiles.map((t, i) => (
              <button key={t.id} className={"board-cell" + (t.removed ? " gone" : "")} onClick={() => toggle(i)}
                aria-pressed={t.removed} aria-label={"Tuile " + (i + 1) + (t.removed ? " retirée" : "")}>
                <TileView tile={t} index={i} removed={t.removed} />
                {t.removed && <span className="board-x">✕</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {edit && (
        <Modal title={"Tuile " + (edit.index + 1)} onClose={() => setEdit(null)}>
          <div className="editor">
            <div className="editor-form">
              <Field label="Nom du décor" hint="Ex. : Forêt, Ruines, Marais…"><input autoFocus value={edit.tile.decor} onChange={(e) => setEdit({ ...edit, tile: { ...edit.tile, decor: e.target.value } })} /></Field>
              <ImageField label="Image du décor" value={edit.tile.image} onChange={(v) => setEdit({ ...edit, tile: { ...edit.tile, image: v } })} />
              <Field label="Effet de la tuile"><textarea rows={3} value={edit.tile.effect} onChange={(e) => setEdit({ ...edit, tile: { ...edit.tile, effect: e.target.value } })} /></Field>
              <div className="field">
                <span className="field-label">Couleur</span>
                <div className="swatches">
                  {TILE_COLORS.slice(0, 12).map((c) => (
                    <button key={c} type="button" className={"swatch" + (edit.tile.color === c ? " on" : "")} style={{ background: c }} aria-label={"Couleur " + c} onClick={() => setEdit({ ...edit, tile: { ...edit.tile, color: c } })} />
                  ))}
                  <input type="color" value={edit.tile.color} onChange={(e) => setEdit({ ...edit, tile: { ...edit.tile, color: e.target.value } })} aria-label="Autre couleur" />
                </div>
              </div>
            </div>
            <div className="editor-preview">
              <div className="preview-label">Aperçu en direct</div>
              <TileView tile={edit.tile} index={edit.index} />
            </div>
          </div>
          <div className="modal-foot">
            <button className="btn danger" onClick={() => { clearTile(edit.index); setEdit(null); }}>Vider cette tuile</button>
            <span className="grow" />
            <button className="btn" onClick={() => setEdit(null)}>Annuler</button>
            <button className="btn primary big" onClick={save}>💾 Enregistrer la tuile</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
