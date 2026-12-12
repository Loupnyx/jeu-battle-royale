import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { GameData } from "./types";
import { defaultData, normalize } from "./data";

const KEY = "jeu-battle-royale:data:v1";
const KEY_EXPORT = "jeu-battle-royale:last-export";

interface Ctx {
  data: GameData;
  update: (f: (d: GameData) => GameData) => void;
  saveError: string | null;
  lastExport: string | null;
  sizeKo: number;
  exportData: () => void;
  importFile: (file: File) => Promise<void>;
  resetAll: () => void;
}
const DataCtx = createContext<Ctx | null>(null);

function load(): GameData {
  try {
    const s = localStorage.getItem(KEY);
    if (s) return normalize(JSON.parse(s));
  } catch {
    /* données illisibles : on repart de zéro */
  }
  return defaultData();
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<GameData>(load);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(() => {
    try { return localStorage.getItem(KEY_EXPORT); } catch { return null; }
  });
  const [sizeKo, setSizeKo] = useState(0);
  const latest = useRef(data);
  latest.current = data;

  const save = useCallback(() => {
    try {
      const json = JSON.stringify(latest.current);
      localStorage.setItem(KEY, json);
      setSizeKo(Math.round(json.length / 1024));
      setSaveError(null);
    } catch {
      setSaveError(
        "⚠️ Le navigateur n'a plus de place pour enregistrer (trop d'images ?). Exporte tout de suite ton jeu (bouton « Exporter »), puis réduis le nombre ou la taille des images."
      );
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(save, 350);
    return () => clearTimeout(t);
  }, [data, save]);

  useEffect(() => {
    const flush = () => save();
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [save]);

  const update = useCallback((f: (d: GameData) => GameData) => setData((d) => f(d)), []);

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify(latest.current, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    a.href = URL.createObjectURL(blob);
    a.download = "jeu-battle-royale-" + d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    const stamp = d.toISOString();
    try { localStorage.setItem(KEY_EXPORT, stamp); } catch { /* ignore */ }
    setLastExport(stamp);
  }, []);

  const importFile = useCallback(async (file: File) => {
    let parsed: GameData;
    try {
      parsed = normalize(JSON.parse(await file.text()));
    } catch (e) {
      window.alert("Import impossible : " + (e instanceof Error ? e.message : "fichier invalide") + "\nChoisis un fichier .json exporté depuis ce site.");
      return;
    }
    if (window.confirm("Remplacer tout ton jeu actuel par le contenu de « " + file.name + " » ?\n(Pense à exporter ton jeu actuel avant si tu veux le garder.)")) {
      setData(parsed);
    }
  }, []);

  const resetAll = useCallback(() => {
    if (window.confirm("Tout effacer et repartir de zéro ? (Exporte d'abord si tu veux garder une copie.)")) {
      setData(defaultData());
    }
  }, []);

  const value = useMemo(
    () => ({ data, update, saveError, lastExport, sizeKo, exportData, importFile, resetAll }),
    [data, update, saveError, lastExport, sizeKo, exportData, importFile, resetAll]
  );
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData(): Ctx {
  const c = useContext(DataCtx);
  if (!c) throw new Error("DataProvider manquant");
  return c;
}
