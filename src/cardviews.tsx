import type { CSSProperties } from "react";
import { TYPES, TYPE_KEYS } from "./types";
import type { DeckKey, DefCard, Hero, OffCard, Tile } from "./types";

export const DECK_INFO: Record<DeckKey, { label: string; icon: string }> = {
  attack: { label: "Attaque", icon: "⚔️" },
  defense: { label: "Défense", icon: "🛡️" },
};

export function DeckBadge({ card }: { card: { copiesAttack: number; copiesDefense: number } }) {
  const none = !card.copiesAttack && !card.copiesDefense;
  return (
    <div className={"deck-badge" + (none ? " none" : "")}>
      {none ? "Aucun paquet" : (
        <>
          {card.copiesAttack > 0 && <span className="db-attack">⚔️ Attaque ×{card.copiesAttack}</span>}
          {card.copiesDefense > 0 && <span className="db-defense">🛡️ Défense ×{card.copiesDefense}</span>}
        </>
      )}
    </div>
  );
}

function DeckMark({ deck }: { deck?: DeckKey }) {
  if (!deck) return null;
  return <span className={"gc-deckmark " + deck}>{DECK_INFO[deck].icon} {DECK_INFO[deck].label}</span>;
}

const cv = (c: string) => ({ "--c": c } as CSSProperties);

function Art({ src, icon }: { src: string; icon: string }) {
  return <div className="gc-art">{src ? <img src={src} alt="" /> : <div className="gc-ph">{icon}</div>}</div>;
}

export function OffCardView({ card, deck }: { card: OffCard; deck?: DeckKey }) {
  const t = TYPES[card.type];
  return (
    <div className="gcard off" style={cv(t.color)}>
      <div className="gc-head">
        <span className="gc-name">{card.name || "Nom de la carte"}</span>
        <span className="gc-icon">{t.icon}</span>
      </div>
      <Art src={card.image} icon={t.icon} />
      <div className="gc-typebar">{t.icon} {t.label}</div>
      <div className="gc-body"><p>{card.action || "Action de la carte…"}</p></div>
      <DeckMark deck={deck} />
      <div className="gc-badge"><b>{card.damage}</b><small>Dégâts</small></div>
    </div>
  );
}

export function DefCardView({ card, deck }: { card: DefCard; deck?: DeckKey }) {
  const first = card.blocks[0];
  const color = first ? TYPES[first].color : "#5b8def";
  return (
    <div className="gcard def" style={cv(color)}>
      <div className="gc-head">
        <span className="gc-name">{card.name || "Nom de la carte"}</span>
        <span className="gc-icon">🛡️</span>
      </div>
      <Art src={card.image} icon="🛡️" />
      <div className="gc-typebar blocks">
        <span className="gc-blocklabel">Bloque</span>
        {card.blocks.length === 0 && <em>aucun type</em>}
        {TYPE_KEYS.filter((k) => card.blocks.includes(k)).map((k) => (
          <span key={k} className="gc-blockchip" style={cv(TYPES[k].color)}>{TYPES[k].icon} {TYPES[k].label}</span>
        ))}
      </div>
      <div className="gc-body"><p>{card.text}</p></div>
      <DeckMark deck={deck} />
      <div className="gc-badge"><b>{card.protection}</b><small>Protège</small></div>
    </div>
  );
}

export function HeroCardView({ hero }: { hero: Hero }) {
  return (
    <div className="gcard hero" style={cv("#f5b942")}>
      <div className="gc-head">
        <span className="gc-name">{hero.name || "Nom du héros"}</span>
        <span className="gc-icon">🦸</span>
      </div>
      <Art src={hero.image} icon="🦸" />
      <div className="gc-typebar">✨ {hero.spellName || "Nom du sort"}</div>
      <div className="gc-body"><p>{hero.spellText || "Description du sort…"}</p></div>
      <div className="gc-badge"><b>{hero.hp}</b><small>PV</small></div>
    </div>
  );
}

export function TileView({ tile, index, removed }: { tile: Tile; index: number; removed?: boolean }) {
  return (
    <div className={"tilecard" + (removed ? " removed" : "")} style={cv(tile.color)}>
      {tile.image ? <img src={tile.image} alt="" /> : <div className="tc-num">{index + 1}</div>}
      <div className="tc-label">Tuile {index + 1}</div>
      <div className="tc-text">
        <strong>{tile.decor || "Décor à nommer"}</strong>
        {tile.effect && <span>{tile.effect}</span>}
      </div>
    </div>
  );
}
