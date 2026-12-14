import type { GameData, Tile, OffCard, DefCard, Hero, DeckTargets } from "./types";

export const uid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const TILE_COLORS = [
  "#2f6f4f", "#2b5d8a", "#8a5a2b", "#6b3f8a", "#8a2b3f", "#3f7f8a",
  "#7a7a2b", "#2b3f8a", "#8a4f2b", "#2b8a6a", "#5a2b8a", "#8a2b6a",
  "#4f6f2b", "#2b6f8a", "#8a7a2b", "#6a2b2b", "#2b4f4f", "#4f2b6f",
  "#6f4f2b", "#2b6f4f", "#6f2b4f", "#4f4f6f", "#6f6f4f", "#4f6f6f",
];

export const TILE_COUNT = 24;
export const DEFAULT_TARGETS: DeckTargets = { attack: { total: 100, offPct: 70 }, defense: { total: 100, offPct: 30 } };
export const BOARD_COLS = 6;

export function defaultTiles(): Tile[] {
  return Array.from({ length: TILE_COUNT }, (_, i) => ({
    id: "tuile-" + (i + 1),
    decor: "",
    image: "",
    effect: "",
    color: TILE_COLORS[i % TILE_COLORS.length],
    removed: false,
  }));
}

const OLD_DEFAULT_RULES = String.raw`# Règles du jeu

> 💡 Ce texte est entièrement modifiable : clique sur **Modifier** pour l'adapter à ton jeu. Les passages marqués « À préciser » sont des points que tu n'as pas encore fixés.

## 1. But du jeu

Chaque joueur incarne un **héros** doté d'un sort. Les joueurs s'affrontent sur un plateau de **24 tuiles** qui se réduit au fil des tours. Le **dernier joueur en vie** remporte la partie.

## 2. Mise en place

- Disposez les **24 tuiles** sur la table pour former le plateau. Chaque tuile représente un **décor** et possède un **effet** propre.
- Chaque joueur démarre avec **5 points de vie (PV)**.
- **Tirage des héros** : chaque joueur tire (ou choisit) un héros. Chaque héros possède un **sort** qui lui est propre.
- Préparez les cartes **offensives** et les cartes **défensives**. *À préciser : nombre de cartes en main au départ, pioche, défausse.*
- *À préciser : comment les joueurs sont placés sur les tuiles au départ.*
- Désignez le joueur qui commence le premier tour.

## 3. Déroulement d'un tour

Un tour se joue en quatre étapes.

### 3.1 Déplacement (10 secondes)

- Tous les joueurs se déplacent **en même temps**, **une seule fois par tour**.
- Chacun dispose de **10 secondes** pour décider de sa destination.
- Au signal, tout le monde change de tuile **simultanément**.
- En arrivant sur une tuile, le joueur subit (ou profite de) **l'effet de cette tuile**.

### 3.2 Ordre de jeu tournant

- Un joueur est désigné **premier joueur** du tour.
- À chaque nouveau tour, le rôle de premier joueur passe **au joueur suivant**, comme le bouton de donneur au poker.
- Exemple à 4 joueurs : tour 1 → joueur 1 commence, tour 2 → joueur 2, tour 3 → joueur 3, tour 4 → joueur 4, tour 5 → joueur 1, etc.

### 3.3 Combat et défense

Le combat se résout **dans l'ordre de jeu**, en partant du premier joueur du tour.

1. Le joueur actif peut **attaquer** un autre joueur en posant une ou plusieurs **cartes offensives**.
2. La cible peut répondre avec des **cartes défensives**.
3. On applique le résultat : les **dégâts** non bloqués font perdre des PV à la cible.
4. On passe ensuite au joueur suivant dans l'ordre, jusqu'à ce que tous aient joué.

> 💡 *À préciser : règle exacte de calcul (par exemple : si la carte défensive bloque le type de l'attaque, ses points de protection sont retranchés aux dégâts), portée des attaques, usage du sort du héros.*

### 3.4 Rétrécissement du terrain

- Quand **toutes les attaques et défenses** du tour sont terminées, **certaines tuiles sont retirées** du plateau.
- Le terrain se resserre : les joueurs sont obligés de se rapprocher.
- *À préciser : combien de tuiles sont retirées par tour, et lesquelles (au hasard, choix du premier joueur…). Que devient un joueur dont la tuile disparaît ?*

## 4. Élimination et victoire

- Un joueur qui tombe à **0 PV** est **éliminé** de la partie.
- Le **dernier joueur en vie** gagne la partie.

## 5. Types de cartes

### Cartes offensives

Chaque carte offensive indique : un **nom**, une **image**, une **action**, un nombre de **dégâts** et un **type**. Il existe quatre types :

- 💥 **Explosif**
- 🏹 **Arme à distance**
- 🔫 **Arme à feu**
- ⚔️ **Corps à corps**

### Cartes défensives

Chaque carte défensive indique : un **nom**, une **image**, un nombre de **points de protection** et le ou les **types d'attaque qu'elle bloque** (explosif, arme à distance, arme à feu, corps à corps).

### Héros

Chaque héros a un **nom**, une **image** et un **sort** (nom et description). Il démarre avec **5 PV**.

### Tuiles

Il y a **24 tuiles**. Chaque tuile a un **décor** (nom et image) et un **effet** qui s'applique au joueur qui s'y trouve.
`;


export const DECK_SECTION = `## Les paquets de cartes

Il existe **deux paquets de pioche** :

- ⚔️ **Le paquet Attaque** : il contient **surtout des cartes offensives**. Exemple : 100 cartes, dont 70 offensives et 30 défensives.
- 🛡️ **Le paquet Défense** : il contient **surtout des cartes défensives**. Exemple : 100 cartes, dont 30 offensives et 70 défensives.

Chaque joueur pioche dans le paquet qui correspond à ce dont il a besoin : dans le **paquet Attaque** s'il veut attaquer, dans le **paquet Défense** s'il veut se protéger.

**La défausse :** toutes les cartes utilisées pendant la partie vont dans **une seule défausse**, commune aux deux paquets.

**Quand la pioche est vide :** dès que **l'un des deux paquets de pioche est vide**, **toutes les cartes de la défausse** retournent dans leur paquet respectif (chaque carte retourne dans le paquet d'où elle vient). Les **deux paquets sont ensuite mélangés**, et la partie continue avec les deux nouvelles pioches.`;

/** Ancien texte par défaut (avant l'ajout des paquets). */
export { OLD_DEFAULT_RULES };

/** Texte des règles par défaut actuel (avec la section « Les paquets de cartes »). */
export const DEFAULT_RULES = OLD_DEFAULT_RULES
  .replace(
    "- Préparez les cartes **offensives** et les cartes **défensives**. *À préciser : nombre de cartes en main au départ, pioche, défausse.*",
    "- Préparez les deux paquets de cartes : le **paquet Attaque** et le **paquet Défense** (voir « Les paquets de cartes »). *À préciser : nombre de cartes en main au départ.*",
  )
  .replace("## 5. Types de cartes", DECK_SECTION + "\n\n## 5. Types de cartes");

const norm = (s: string) => s.replace(/\r/g, "").replace(/\s+/g, " ").trim();

/** Met à jour les règles stockées sans détruire un texte personnalisé. */
export function migrateRules(rules: unknown): string {
  if (typeof rules !== "string" || !rules.trim()) return DEFAULT_RULES;
  if (rules === DEFAULT_RULES) return rules;
  if (norm(rules) === norm(OLD_DEFAULT_RULES)) return DEFAULT_RULES;
  if (/paquets? de cartes/i.test(rules)) return rules;
  const m = /^#{1,3}[^\n]*types de cartes[^\n]*$/im.exec(rules);
  if (m) return rules.slice(0, m.index) + DECK_SECTION + "\n\n" + rules.slice(m.index);
  return rules.replace(/\s+$/, "") + "\n\n" + DECK_SECTION + "\n";
}

export function sampleCards(): { off: OffCard[]; def: DefCard[]; heroes: Hero[] } {
  return {
    off: [
      { id: uid(), name: "Grenade", image: "", action: "Touche aussi les joueurs sur les tuiles voisines.", damage: 3, type: "explosif", copiesAttack: 1, copiesDefense: 0 },
      { id: uid(), name: "Arc long", image: "", action: "Peut viser un joueur à 2 tuiles.", damage: 2, type: "distance", copiesAttack: 2, copiesDefense: 1 },
      { id: uid(), name: "Pistolet", image: "", action: "Attaque rapide.", damage: 2, type: "feu", copiesAttack: 2, copiesDefense: 1 },
      { id: uid(), name: "Épée", image: "", action: "Attaque un joueur sur la même tuile.", damage: 1, type: "corps", copiesAttack: 3, copiesDefense: 1 },
    ],
    def: [
      { id: uid(), name: "Bouclier", image: "", protection: 2, blocks: ["corps", "distance"], text: "", copiesAttack: 1, copiesDefense: 2 },
      { id: uid(), name: "Gilet pare-balles", image: "", protection: 3, blocks: ["feu"], text: "", copiesAttack: 1, copiesDefense: 2 },
    ],
    heroes: [
      { id: uid(), name: "Le Rôdeur", image: "", spellName: "Camouflage", spellText: "Une fois par partie, esquive une attaque.", notes: "", hp: 5 },
      { id: uid(), name: "La Démolisseuse", image: "", spellName: "Détonation", spellText: "+1 dégât avec une carte explosive.", notes: "", hp: 5 },
    ],
  };
}

export function defaultData(): GameData {
  return {
    version: 1,
    title: "Mon jeu Battle Royale",
    summary:
      "Un battle royale sur plateau : 24 tuiles, des héros avec leur sort, des cartes d'attaque et de défense. Le terrain se resserre à chaque tour… le dernier survivant gagne !",
    offCards: [],
    defCards: [],
    heroes: [],
    tiles: defaultTiles(),
    rules: DEFAULT_RULES,
    deckTargets: { attack: { ...DEFAULT_TARGETS.attack }, defense: { ...DEFAULT_TARGETS.defense } },
  };
}

const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const num = (v: unknown, d: number): number => (typeof v === "number" && isFinite(v) ? v : d);
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const TYPE_SET = ["explosif", "distance", "feu", "corps"];
const cnt = (v: unknown, d: number): number => Math.max(0, Math.min(999, Math.round(num(v, d))));
/** Répartition d'une carte dans les paquets. Ancien champ « copies » → paquet naturel. */
function deckCounts(c: Record<string, unknown>, natural: "attack" | "defense"): { copiesAttack: number; copiesDefense: number } {
  const hasNew = typeof c.copiesAttack === "number" || typeof c.copiesDefense === "number";
  if (hasNew) return { copiesAttack: cnt(c.copiesAttack, 0), copiesDefense: cnt(c.copiesDefense, 0) };
  const old = cnt(c.copies, 1);
  return natural === "attack" ? { copiesAttack: old, copiesDefense: 0 } : { copiesAttack: 0, copiesDefense: old };
}
function target(v: unknown, def: { total: number; offPct: number }) {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { total: Math.max(1, Math.min(1000, Math.round(num(o.total, def.total)))), offPct: Math.max(0, Math.min(100, Math.round(num(o.offPct, def.offPct)))) };
}

/** Accepte n'importe quel JSON et le transforme en données valides. */
export function normalize(raw: unknown): GameData {
  const base = defaultData();
  if (!raw || typeof raw !== "object") throw new Error("Fichier invalide");
  const r = raw as Record<string, unknown>;
  const looksOk = "tiles" in r || "offCards" in r || "defCards" in r || "heroes" in r || "rules" in r;
  if (!looksOk) throw new Error("Ce fichier ne ressemble pas à une sauvegarde du jeu.");
  const tilesIn = arr<Record<string, unknown>>(r.tiles);
  const tiles = base.tiles.map((t, i) => {
    const s = tilesIn[i] || {};
    return {
      id: t.id,
      decor: str(s.decor),
      image: str(s.image),
      effect: str(s.effect),
      color: str(s.color, t.color) || t.color,
      removed: s.removed === true,
    };
  });
  return {
    version: 1,
    title: str(r.title, base.title),
    summary: str(r.summary, base.summary),
    offCards: arr<Record<string, unknown>>(r.offCards).map((c) => ({
      id: str(c.id) || uid(),
      name: str(c.name),
      image: str(c.image),
      action: str(c.action),
      damage: num(c.damage, 1),
      type: (TYPE_SET.includes(str(c.type)) ? c.type : "corps") as OffCard["type"],
      ...deckCounts(c, "attack"),
    })),
    defCards: arr<Record<string, unknown>>(r.defCards).map((c) => ({
      id: str(c.id) || uid(),
      name: str(c.name),
      image: str(c.image),
      protection: num(c.protection, 1),
      blocks: arr<string>(c.blocks).filter((b) => TYPE_SET.includes(b)) as DefCard["blocks"],
      text: str(c.text),
      ...deckCounts(c, "defense"),
    })),
    heroes: arr<Record<string, unknown>>(r.heroes).map((h) => ({
      id: str(h.id) || uid(),
      name: str(h.name),
      image: str(h.image),
      spellName: str(h.spellName),
      spellText: str(h.spellText),
      notes: str(h.notes),
      hp: num(h.hp, 5),
    })),
    tiles,
    rules: migrateRules(r.rules),
    deckTargets: {
      attack: target((r.deckTargets && typeof r.deckTargets === "object" ? (r.deckTargets as Record<string, unknown>) : {}).attack, DEFAULT_TARGETS.attack),
      defense: target((r.deckTargets && typeof r.deckTargets === "object" ? (r.deckTargets as Record<string, unknown>) : {}).defense, DEFAULT_TARGETS.defense),
    },
  };
}
