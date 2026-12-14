import { useEffect, useMemo, useState } from "react";
import { useData } from "../store";
import type { DeckKey, DefCard, OffCard } from "../types";
import { DECK_INFO } from "../cardviews";
import { buildSim, draw, play } from "../simulator";
import type { SimCard, SimState } from "../simulator";

type AnyCard = (OffCard | DefCard) & { kind: "off" | "def" };
const DECKS: DeckKey[] = ["attack", "defense"];
const field = (k: DeckKey) => (k === "attack" ? "copiesAttack" : "copiesDefense");

function CountEdit({ value, onChange, canEdit, label }: { value: number; onChange: (n: number) => void; canEdit: boolean; label: string }) {
  if (!canEdit) return <span className="cnt-ro">{value}</span>;
  const set = (n: number) => onChange(Math.max(0, Math.min(99, Math.round(n))));
  return (
    <div className="mini-stepper cnt-edit">
      <button className="btn" onClick={() => set(value - 1)} aria-label={"Moins : " + label}>−</button>
      <input type="number" min={0} max={99} value={value} aria-label={label} onChange={(e) => set(e.target.value === "" ? 0 : Number(e.target.value))} />
      <button className="btn" onClick={() => set(value + 1)} aria-label={"Plus : " + label}>+</button>
    </div>
  );
}

function DeckPanel({ deck, cards }: { deck: DeckKey; cards: AnyCard[] }) {
  const { data, update, canEdit } = useData();
  const f = field(deck);
  const inDeck = cards.filter((c) => c[f] > 0);
  const off = inDeck.filter((c) => c.kind === "off").reduce((s, c) => s + c[f], 0);
  const def = inDeck.filter((c) => c.kind === "def").reduce((s, c) => s + c[f], 0);
  const total = off + def;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const target = data.deckTargets[deck];
  const targetOff = Math.round((target.total * target.offPct) / 100);
  const targetDef = target.total - targetOff;
  const hint = (have: number, want: number, what: string) => {
    const d = want - have;
    if (d === 0) return what + " : objectif atteint ✓";
    return d > 0 ? what + " : il en manque " + d : what + " : " + -d + " de trop";
  };
  const setTarget = (k: "total" | "offPct", v: number) =>
    update((d) => ({ ...d, deckTargets: { ...d.deckTargets, [deck]: { ...d.deckTargets[deck], [k]: Math.max(k === "total" ? 1 : 0, Math.min(k === "total" ? 1000 : 100, Math.round(v || 0))) } } }));
  const setCount = (c: AnyCard, n: number) =>
    update((d) => {
      const upd = <T extends OffCard | DefCard>(x: T): T => (x.id === c.id ? { ...x, [f]: n } : x);
      return c.kind === "off" ? { ...d, offCards: d.offCards.map(upd) } : { ...d, defCards: d.defCards.map(upd) };
    });
  const diff = target.total - total;
  return (
    <section className={"panel deck-panel " + deck}>
      <h2 className="section-title">{DECK_INFO[deck].icon} Paquet {DECK_INFO[deck].label}</h2>
      <div className="deck-total"><b>{total}</b> carte{total > 1 ? "s" : ""} {diff === 0 ? <span className="ok-txt">· objectif de {target.total} atteint ✓</span> : <span className="muted">· objectif {target.total} → {diff > 0 ? "il en manque " + diff : -diff + " de trop"}</span>}</div>
      <div className="deck-stats">
        <span>⚔️ Offensives : <b>{off}</b> ({pct(off)} %)</span>
        <span>🛡️ Défensives : <b>{def}</b> ({pct(def)} %)</span>
      </div>
      <div className="bar" role="img" aria-label={pct(off) + " % offensives, " + pct(def) + " % défensives"}>
        <div className="bar-off" style={{ width: pct(off) + "%" }}>{off > 0 ? pct(off) + " %" : ""}</div>
        <div className="bar-def" style={{ width: pct(def) + "%" }}>{def > 0 ? pct(def) + " %" : ""}</div>
      </div>
      <div className="target">
        <div className="target-line">
          <span className="field-label">🎯 Objectif</span>
          {canEdit ? (
            <>
              <label>Total <input type="number" min={1} max={1000} value={target.total} onChange={(e) => setTarget("total", Number(e.target.value))} /></label>
              <label>Offensives <input type="number" min={0} max={100} value={target.offPct} onChange={(e) => setTarget("offPct", Number(e.target.value))} /> %</label>
              <span className="muted">/ Défensives {100 - target.offPct} %</span>
            </>
          ) : (
            <span>{target.total} cartes · {target.offPct} % offensives / {100 - target.offPct} % défensives</span>
          )}
        </div>
        <div className="target-line muted-line">
          <span>Objectif : {targetOff} offensives, {targetDef} défensives.</span>
          <span>{hint(off, targetOff, "Offensives")}</span>
          <span>{hint(def, targetDef, "Défensives")}</span>
        </div>
        <div className="bar thin target-bar" title="Répartition visée">
          <div className="bar-off" style={{ width: target.offPct + "%" }} />
          <div className="bar-def" style={{ width: 100 - target.offPct + "%" }} />
        </div>
        <div className="muted small">Barre fine : répartition visée.</div>
      </div>

      <h3 className="deck-list-title">Cartes de ce paquet</h3>
      {cards.length === 0 ? (
        <p className="muted">Aucune carte créée pour l'instant. Crée des cartes dans la rubrique Cartes.</p>
      ) : (
        <table className="deck-table">
          <thead><tr><th>Carte</th><th>Catégorie</th><th>Exemplaires</th></tr></thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.kind + c.id} className={c[f] > 0 ? "" : "zero"}>
                <td>{c.name || "Sans nom"}</td>
                <td>{c.kind === "off" ? "⚔️ Offensive" : "🛡️ Défensive"}</td>
                <td><CountEdit value={c[f]} canEdit={canEdit} label={"Exemplaires de " + (c.name || "sans nom") + " dans le paquet " + DECK_INFO[deck].label} onChange={(n) => setCount(c, n)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {canEdit && <p className="muted small">Modifie les exemplaires directement ici : c'est enregistré automatiquement.</p>}
    </section>
  );
}

function MiniCard({ c, onClick, selected }: { c: SimCard; onClick?: () => void; selected?: boolean }) {
  return (
    <button type="button" className={"mini-card " + c.kind + (selected ? " sel" : "")} onClick={onClick} disabled={!onClick}>
      <span className="mc-kind">{c.kind === "off" ? "⚔️" : "🛡️"}</span>
      <span className="mc-name">{c.name}</span>
      <span className={"mc-origin " + c.origin}>{DECK_INFO[c.origin].icon} {DECK_INFO[c.origin].label}</span>
    </button>
  );
}

function Simulator({ cards }: { cards: AnyCard[] }) {
  const { data } = useData();
  const signature = useMemo(() => JSON.stringify(cards.map((c) => [c.id, c.copiesAttack, c.copiesDefense])), [cards]);
  const [sim, setSim] = useState<SimState>(() => buildSim(data.offCards, data.defCards));
  const [selected, setSelected] = useState<string | null>(null);
  const reset = () => { setSim(buildSim(data.offCards, data.defCards)); setSelected(null); };
  useEffect(() => { reset(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [signature]);
  const sel = sim.hand.find((c) => c.uid === selected);
  const totalCards = sim.attack.length + sim.defense.length + sim.hand.length + sim.discard.length;
  return (
    <section className="panel sim">
      <div className="page-head">
        <h2 className="section-title">🎲 Simulateur de pioche</h2>
        <button className="btn" onClick={reset}>↺ Recommencer</button>
      </div>
      <p className="muted">Pour tester tes paquets (local uniquement, rien n'est enregistré). Pioche, puis clique sur une carte de ta main pour la jouer : elle va dans la défausse. Dès qu'un paquet de pioche est vide, la défausse revient dans les paquets d'origine et les deux sont mélangés.</p>
      {totalCards === 0 && <p className="saveerr">Aucun exemplaire dans les paquets : ajoute des exemplaires aux cartes pour simuler.</p>}
      <div className="sim-piles">
        <div className={"sim-pile attack" + (sim.attack.length === 0 ? " empty" : "")}><span className="sp-icon">⚔️</span><b>{sim.attack.length}</b><span>Paquet Attaque</span></div>
        <div className={"sim-pile defense" + (sim.defense.length === 0 ? " empty" : "")}><span className="sp-icon">🛡️</span><b>{sim.defense.length}</b><span>Paquet Défense</span></div>
        <div className="sim-pile discard"><span className="sp-icon">🗂️</span><b>{sim.discard.length}</b><span>Défausse</span></div>
        <div className="sim-pile hand-count"><span className="sp-icon">✋</span><b>{sim.hand.length}</b><span>En main</span></div>
      </div>
      <div className="sim-actions">
        <button className="btn primary big" onClick={() => setSim((s) => draw(s, "attack"))} disabled={totalCards === 0}>⚔️ Piocher Attaque</button>
        <button className="btn primary big" onClick={() => setSim((s) => draw(s, "defense"))} disabled={totalCards === 0}>🛡️ Piocher Défense</button>
      </div>
      <div className="sim-status" aria-live="polite">
        {sim.notice && <div className="sim-notice">🔄 {sim.notice}</div>}
        {sim.stuck && sim.notice && <div className="muted small">Un paquet reste vide : toutes les cartes restantes appartiennent à l'autre paquet.</div>}
        <span className="muted small">Remélanges : {sim.reshuffles}</span>
      </div>
      <h3 className="deck-list-title">Main <span className="muted small">(clique sur une carte)</span></h3>
      {sim.hand.length === 0 ? <p className="muted">Aucune carte en main. Pioche une carte !</p> : (
        <div className="mini-grid">
          {sim.hand.map((c) => <MiniCard key={c.uid} c={c} selected={c.uid === selected} onClick={() => setSelected(c.uid === selected ? null : c.uid)} />)}
        </div>
      )}
      {sel && (
        <div className="play-bar">
          Carte sélectionnée : <b>{sel.name}</b> (venue du paquet {DECK_INFO[sel.origin].label})
          <button className="btn primary" onClick={() => { setSim((s) => play(s, sel.uid)); setSelected(null); }}>▶️ Jouer</button>
          <button className="btn" onClick={() => setSelected(null)}>Annuler</button>
        </div>
      )}
      {sim.discard.length > 0 && (
        <details className="discard-view">
          <summary>Voir la défausse ({sim.discard.length})</summary>
          <div className="mini-grid">{sim.discard.map((c) => <MiniCard key={c.uid} c={c} />)}</div>
        </details>
      )}
    </section>
  );
}

export function Decks() {
  const { data, canEdit } = useData();
  const cards: AnyCard[] = [
    ...data.offCards.map((c) => ({ ...c, kind: "off" as const })),
    ...data.defCards.map((c) => ({ ...c, kind: "def" as const })),
  ];
  return (
    <div className="page">
      <div className="page-head">
        <h1>📚 Paquets</h1>
      </div>
      <p className="muted">
        Deux paquets de pioche : le <b>paquet Attaque</b> (surtout des cartes offensives) et le <b>paquet Défense</b> (surtout des cartes défensives).
        {!canEdit && " (Lecture seule : connecte-toi pour modifier les exemplaires.)"}
      </p>
      <div className="deck-grid">
        {DECKS.map((d) => <DeckPanel key={d} deck={d} cards={cards} />)}
      </div>
      <Simulator cards={cards} />
    </div>
  );
}
