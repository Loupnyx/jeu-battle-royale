export type WeaponType = "explosif" | "distance" | "feu" | "corps";

export const TYPES: Record<WeaponType, { label: string; icon: string; color: string }> = {
  explosif: { label: "Explosif", icon: "💥", color: "#e8553d" },
  distance: { label: "Arme à distance", icon: "🏹", color: "#3fae6a" },
  feu: { label: "Arme à feu", icon: "🔫", color: "#e0a21b" },
  corps: { label: "Corps à corps", icon: "⚔️", color: "#9b5de5" },
};
export const TYPE_KEYS = Object.keys(TYPES) as WeaponType[];

export interface OffCard {
  id: string;
  name: string;
  image: string;
  action: string;
  damage: number;
  type: WeaponType;
  /** Exemplaires dans le paquet Attaque */
  copiesAttack: number;
  /** Exemplaires dans le paquet Défense */
  copiesDefense: number;
}
export interface DefCard {
  id: string;
  name: string;
  image: string;
  protection: number;
  blocks: WeaponType[];
  text: string;
  copiesAttack: number;
  copiesDefense: number;
}
export interface Hero {
  id: string;
  name: string;
  image: string;
  spellName: string;
  spellText: string;
  notes: string;
  hp: number;
}
export interface Tile {
  id: string;
  decor: string;
  image: string;
  effect: string;
  color: string;
  removed: boolean;
}
export type DeckKey = "attack" | "defense";
export interface DeckTarget { total: number; offPct: number; }
export interface DeckTargets { attack: DeckTarget; defense: DeckTarget; }

export interface GameData {
  version: 1;
  title: string;
  summary: string;
  offCards: OffCard[];
  defCards: DefCard[];
  heroes: Hero[];
  tiles: Tile[];
  rules: string;
  /** Objectifs des paquets (optionnels) */
  deckTargets: DeckTargets;
}
