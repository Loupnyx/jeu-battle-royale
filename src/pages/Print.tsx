import { useState } from "react";
import { useData } from "../store";
import { DefCardView, HeroCardView, OffCardView, TileView } from "../cardviews";

export function Print() {
  const { data } = useData();
  const [sel, setSel] = useState({ off: true, def: true, heroes: true, tiles: false });
  const [copies, setCopies] = useState(true);
  const [light, setLight] = useState(true);
  const rep = <T extends { copies: number }>(c: T) => Array.from({ length: copies ? c.copies : 1 }, () => c);
  const Box = ({ k, label }: { k: keyof typeof sel; label: string }) => (
    <label className="check"><input type="checkbox" checked={sel[k]} onChange={(e) => setSel({ ...sel, [k]: e.target.checked })} /> {label}</label>
  );
  const nOff = data.offCards.flatMap(rep).length, nDef = data.defCards.flatMap(rep).length;
  return (
    <div className="page print-page">
      <div className="no-print">
        <div className="page-head">
          <h1>🖨️ Impression</h1>
          <button className="btn primary big" onClick={() => window.print()}>🖨️ Imprimer / Enregistrer en PDF</button>
        </div>
        <div className="panel">
          <div className="checks">
            <Box k="off" label={"Cartes offensives (" + (sel.off ? nOff : 0) + ")"} />
            <Box k="def" label={"Cartes défensives (" + (sel.def ? nDef : 0) + ")"} />
            <Box k="heroes" label={"Héros (" + data.heroes.length + ")"} />
            <Box k="tiles" label="Tuiles (24)" />
          </div>
          <div className="checks">
            <label className="check"><input type="checkbox" checked={copies} onChange={(e) => setCopies(e.target.checked)} /> Imprimer tous les exemplaires</label>
            <label className="check"><input type="checkbox" checked={light} onChange={(e) => setLight(e.target.checked)} /> Économie d'encre (fond clair)</label>
          </div>
          <p className="muted">Les cartes sont imprimées au format 63 × 88 mm (taille d'une carte classique), 9 par page A4. Dans la fenêtre d'impression, choisis « Échelle 100 % » et coche « Graphiques d'arrière-plan » si besoin. Tu peux aussi choisir « Enregistrer au format PDF ».</p>
        </div>
      </div>
      <div className={"sheet" + (light ? " ink-saver" : "")}>
        {sel.off && data.offCards.flatMap(rep).map((c, i) => <OffCardView key={"o" + i} card={c} />)}
        {sel.def && data.defCards.flatMap(rep).map((c, i) => <DefCardView key={"d" + i} card={c} />)}
        {sel.heroes && data.heroes.map((h) => <HeroCardView key={h.id} hero={h} />)}
        {sel.tiles && data.tiles.map((t, i) => <TileView key={t.id} tile={t} index={i} />)}
      </div>
      {!(sel.off || sel.def || sel.heroes || sel.tiles) && <p className="muted no-print">Coche au moins une catégorie à imprimer.</p>}
    </div>
  );
}
