import type { DeckKey, DefCard, OffCard } from "./types";

export interface SimCard {
  uid: string;
  name: string;
  kind: "off" | "def";
  image: string;
  origin: DeckKey;
}

export interface SimState {
  attack: SimCard[];
  defense: SimCard[];
  hand: SimCard[];
  discard: SimCard[];
  reshuffles: number;
  notice: string | null;
  stuck: boolean;
  /** vrai dès que les pioches ont été construites */
  started: boolean;
}

const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

export function buildSim(off: OffCard[], def: DefCard[]): SimState {
  const attack: SimCard[] = [];
  const defense: SimCard[] = [];
  const add = (id: string, name: string, kind: "off" | "def", image: string, a: number, d: number) => {
    for (let i = 0; i < a; i++) attack.push({ uid: id + "-a-" + i, name: name || "Sans nom", kind, image, origin: "attack" });
    for (let i = 0; i < d; i++) defense.push({ uid: id + "-d-" + i, name: name || "Sans nom", kind, image, origin: "defense" });
  };
  off.forEach((c) => add(c.id, c.name, "off", c.image, c.copiesAttack, c.copiesDefense));
  def.forEach((c) => add(c.id, c.name, "def", c.image, c.copiesAttack, c.copiesDefense));
  return { attack: shuffle(attack), defense: shuffle(defense), hand: [], discard: [], reshuffles: 0, notice: null, stuck: false, started: true };
}

export const NOTICE = "Pioche vide : la défausse est remélangée dans les paquets";

/** Règle : si l'un des deux paquets de pioche est vide, la défausse revient dans les paquets d'origine et les deux sont mélangés. */
function maybeReshuffle(s: SimState): SimState {
  if (s.attack.length > 0 && s.defense.length > 0) return s;
  if (s.discard.length === 0) return s;
  const attack = [...s.attack];
  const defense = [...s.defense];
  for (const c of s.discard) (c.origin === "attack" ? attack : defense).push(c);
  return {
    ...s,
    attack: shuffle(attack),
    defense: shuffle(defense),
    discard: [],
    reshuffles: s.reshuffles + 1,
    notice: NOTICE,
    stuck: attack.length === 0 || defense.length === 0,
  };
}

export function draw(s: SimState, deck: DeckKey): SimState {
  let st: SimState = { ...s, notice: null };
  if (st[deck].length === 0) {
    st = maybeReshuffle(st);
    if (st[deck].length === 0) return { ...st, notice: "Le paquet " + (deck === "attack" ? "Attaque" : "Défense") + " est vide et il n'y a rien à remélanger." };
  }
  const pile = [...st[deck]];
  const card = pile.pop()!;
  st = { ...st, [deck]: pile, hand: [...st.hand, card] };
  return maybeReshuffle(st);
}

export function play(s: SimState, uid: string): SimState {
  const card = s.hand.find((c) => c.uid === uid);
  if (!card) return s;
  return maybeReshuffle({ ...s, hand: s.hand.filter((c) => c.uid !== uid), discard: [...s.discard, card], notice: null });
}
