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
  copies: number;
}
export interface DefCard {
  id: string;
  name: string;
  image: string;
  protection: number;
  blocks: WeaponType[];
  text: string;
  copies: number;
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
export interface GameData {
  version: 1;
  title: string;
  summary: string;
  offCards: OffCard[];
  defCards: DefCard[];
  heroes: Hero[];
  tiles: Tile[];
  rules: string;
}
