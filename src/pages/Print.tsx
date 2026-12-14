import { useState } from "react";
import { useData } from "../store";
import { DefCardView, HeroCardView, OffCardView, TileView } from "../cardviews";
import type { DeckKey } from "../types";

type DeckChoice = "both" | "attack" | "defense";

export function Print() {
  const { data } = useData();
  const [sel, setSel] = useState({ off: true, def: true, heroes: true, tiles: false });
  const [copies, setCopies] = useState(true);
  const [light, setLight] = useState(true);
  const [markers, setMarkers] = useState(true);
  const [deck, setDeck] = useState<DeckChoice>("both");
  const decks: DeckKey[] = deck === "both" ? ["attack", "defense"] : [deck];
  const rep = <T extends { copiesAttack: number; copiesDefense: number }>(c: T): { c: T; deck: DeckKey }[] =>
    decks.flatMap((dk) => Array.from({ length: copies ? (dk === "attack" ? c.copiesAttack : c.copiesDefense) : Math.min(1, dk === "attack" ? c.copiesAttack : c.copiesDefense) }, () => ({ c, deck: dk })));
  const offs = data.offCards.flatMap(rep);
  const defs = data.defCards.flatMap(rep);
  const Box = ({ k, label }: { k: keyof typeof sel; label: string }) => (
    <label className="check"><input type="checkbox" checked={sel[k]} onChange={(e) => setSel({ ...sel, [k]: e.target.checked })} /> {label}</label>
  );
  return (
    <div className="page print-page">
      <div className="no-print">
        <div className="page-head">
          <h1>🖨️ Impression</h1>
          <button className="btn primary big" onClick={() => window.print()}>🖨️ Imprimer / Enregistrer en PDF</button>
        </div>
        <div className="panel">
          <div className="checks">
            <Box k="off" label={"Cartes offensives (" + (sel.off ? offs.length : 0) + ")"} />
            <Box k="def" label={"Cartes défensives (" + (sel.def ? defs.length : 0) + ")"} />
            <Box k="heroes" label={"Héros (" + data.heroes.length + ")"} />
            <Box k="tiles" label="Tuiles (24)" />
          </div>
          <div className="checks deck-choice">
            <span className="field-label">Quels paquets imprimer ?</span>
            {([["both", "Les deux paquets"], ["attack", "⚔️ Paquet Attaque seulement"], ["defense", "🛡️ Paquet Défense seulement"]] as [DeckChoice, string][]).map(([v, l]) => (
              <label key={v} className="check"><input type="radio" name="deck" checked={deck === v} onChange={() => setDeck(v)} /> {l}</label>
            ))}
          </div>
          <div className="checks">
            <label className="check"><input type="checkbox" checked={copies} onChange={(e) => setCopies(e.target.checked)} /> Imprimer tous les exemplaires</label>
            <label className="check"><input type="checkbox" checked={markers} onChange={(e) => setMarkers(e.target.checked)} /> Afficher le marqueur de paquet sur chaque carte</label>
            <label className="check"><input type="checkbox" checked={light} onChange={(e) => setLight(e.target.checked)} /> Économie d'encre (fond clair)</label>
          </div>
          <p className="muted">Chaque exemplaire est imprimé une fois par paquet où il se trouve, avec un petit marqueur « ⚔️ Attaque » ou « 🛡️ Défense » pour savoir à quel paquet il appartient. Les cartes sont imprimées au format 63 × 88 mm (taille d'une carte classique), 9 par page A4. Dans la fenêtre d'impression, choisis « Échelle 100 % » et coche « Graphiques d'arrière-plan » si besoin. Tu peux aussi choisir « Enregistrer au format PDF ».</p>
        </div>
      </div>
      <div className={"sheet" + (light ? " ink-saver" : "")}>
        {sel.off && offs.map((x, i) => <OffCardView key={"o" + i} card={x.c} deck={markers ? x.deck : undefined} />)}
        {sel.def && defs.map((x, i) => <DefCardView key={"d" + i} card={x.c} deck={markers ? x.deck : undefined} />)}
        {sel.heroes && data.heroes.map((h) => <HeroCardView key={h.id} hero={h} />)}
        {sel.tiles && data.tiles.map((t, i) => <TileView key={t.id} tile={t} index={i} />)}
      </div>
      {!(sel.off || sel.def || sel.heroes || sel.tiles) && <p className="muted no-print">Coche au moins une catégorie à imprimer.</p>}
    </div>
  );
}
