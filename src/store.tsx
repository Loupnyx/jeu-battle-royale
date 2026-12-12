import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { GameData } from "./types";
import { defaultData, normalize } from "./data";
import { ApiError, apiLogin, blobToDataUrl, fetchServer, putData, uploadDataUrl } from "./api";

const KEY = "jeu-battle-royale:data:v1";
const KEY_EXPORT = "jeu-battle-royale:last-export";
const KEY_PW = "jeu-battle-royale:edit-password";
const KEY_DIRTY = "jeu-battle-royale:dirty";

export type SaveStatus = "idle" | "saving" | "saved" | "error";
export type ServerState = "loading" | "ok" | "offline";

interface Ctx {
  data: GameData;
  update: (f: (d: GameData) => GameData) => void;
  canEdit: boolean;
  login: (pw: string) => Promise<string | null>;
  logout: () => void;
  saveStatus: SaveStatus;
  serverState: ServerState;
  serverEmpty: boolean;
  localHasContent: boolean;
  sendLocalToServer: () => void;
  uploadImage: (dataUrl: string) => Promise<string>;
  saveError: string | null;
  lastExport: string | null;
  sizeKo: number;
  exportData: () => Promise<void>;
  importFile: (file: File) => Promise<void>;
  resetAll: () => void;
}
const DataCtx = createContext<Ctx | null>(null);

const lsGet = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } };

function load(): GameData {
  try {
    const s = lsGet(KEY);
    if (s) return normalize(JSON.parse(s));
  } catch { /* données illisibles */ }
  return defaultData();
}

type ImgHolder = { image: string };
function allImageHolders(d: GameData): ImgHolder[] {
  return [...d.offCards, ...d.defCards, ...d.heroes, ...d.tiles];
}
function mapImages(d: GameData, map: Map<string, string>): GameData {
  const m = <T extends ImgHolder>(x: T): T => (map.has(x.image) ? { ...x, image: map.get(x.image)! } : x);
  return { ...d, offCards: d.offCards.map(m), defCards: d.defCards.map(m), heroes: d.heroes.map(m), tiles: d.tiles.map(m) };
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<GameData>(load);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(() => lsGet(KEY_EXPORT));
  const [sizeKo, setSizeKo] = useState(0);
  const [pw, setPw] = useState<string | null>(() => lsGet(KEY_PW));
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [serverState, setServerState] = useState<ServerState>("loading");
  const [serverEmpty, setServerEmpty] = useState(false);
  const [version, setVersion] = useState(0);

  const latest = useRef(data);
  latest.current = data;
  const pwRef = useRef(pw);
  pwRef.current = pw;
  const dirty = useRef(lsGet(KEY_DIRTY) === "1");
  const saving = useRef(false);
  const again = useRef(false);
  const retry = useRef<number | undefined>(undefined);
  const serverStamp = useRef<string | null>(null);

  /* ---- cache local (hors ligne) ---- */
  const saveLocal = useCallback(() => {
    try {
      const json = JSON.stringify(latest.current);
      localStorage.setItem(KEY, json);
      setSizeKo(Math.round(json.length / 1024));
      setSaveError(null);
    } catch {
      setSaveError("⚠️ Le cache du navigateur est plein. Ce n'est pas grave si tu es connecté : tout est enregistré sur le serveur. Pense quand même à exporter une sauvegarde.");
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(saveLocal, 350);
    return () => clearTimeout(t);
  }, [data, saveLocal]);
  useEffect(() => {
    const f = () => saveLocal();
    window.addEventListener("pagehide", f);
    return () => window.removeEventListener("pagehide", f);
  }, [saveLocal]);

  const markDirty = (v: boolean) => { dirty.current = v; lsSet(KEY_DIRTY, v ? "1" : null); };

  const logout = useCallback(() => {
    lsSet(KEY_PW, null);
    setPw(null);
    pwRef.current = null;
    setSaveStatus("idle");
    window.clearTimeout(retry.current);
  }, []);

  /* ---- envoi au serveur ---- */
  const doSave = useCallback(async () => {
    const p = pwRef.current;
    if (!p) return;
    if (saving.current) { again.current = true; return; }
    saving.current = true;
    window.clearTimeout(retry.current);
    setSaveStatus("saving");
    try {
      do {
        again.current = false;
        let snap = latest.current;
        const map = new Map<string, string>();
        for (const h of allImageHolders(snap)) {
          if (h.image.startsWith("data:") && !map.has(h.image)) map.set(h.image, await uploadDataUrl(p, h.image));
        }
        if (map.size) {
          snap = mapImages(snap, map);
          latest.current = mapImages(latest.current, map);
          setData((d) => mapImages(d, map));
        }
        const res = await putData(p, snap);
        serverStamp.current = res.updatedAt;
      } while (again.current);
      markDirty(false);
      setServerEmpty(false);
      setServerState("ok");
      setSaveStatus("saved");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        logout();
        window.alert("Le mot de passe n'est plus valide : tu as été déconnecté. Tes modifications restent dans ce navigateur ; reconnecte-toi pour les envoyer.");
      } else {
        setSaveStatus("error");
        retry.current = window.setTimeout(() => { void doSave(); }, 5000);
      }
    } finally {
      saving.current = false;
    }
  }, [logout]);

  useEffect(() => {
    if (version === 0 || !pw) return;
    setSaveStatus("saving");
    const t = setTimeout(() => { void doSave(); }, 800);
    return () => clearTimeout(t);
  }, [version, pw, doSave]);

  /* ---- chargement depuis le serveur ---- */
  const sync = useCallback(async () => {
    try {
      const r = await fetchServer();
      setServerState("ok");
      if (r.data == null) {
        setServerEmpty(true);
        serverStamp.current = null;
        if (dirty.current && pwRef.current) setVersion((v) => v + 1);
        return;
      }
      setServerEmpty(false);
      if (dirty.current && pwRef.current) {
        // des modifications locales n'ont pas pu partir : la plus récente gagne
        setVersion((v) => v + 1);
        return;
      }
      markDirty(false);
      if (r.updatedAt !== serverStamp.current) {
        serverStamp.current = r.updatedAt;
        setData(normalize(r.data));
      }
    } catch {
      setServerState((s) => (s === "loading" ? "offline" : s));
    }
  }, []);

  useEffect(() => { void sync(); }, [sync]);
  useEffect(() => {
    const f = () => {
      if (document.visibilityState === "visible" && !dirty.current && !saving.current) void sync();
    };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [sync]);

  /* ---- actions ---- */
  const canEdit = !!pw;
  const update = useCallback((f: (d: GameData) => GameData) => {
    setData((d) => f(d));
    if (pwRef.current) {
      markDirty(true);
      setVersion((v) => v + 1);
    }
  }, []);

  const login = useCallback(async (p: string): Promise<string | null> => {
    try {
      await apiLogin(p);
      lsSet(KEY_PW, p);
      setPw(p);
      pwRef.current = p;
      return null;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return "Mot de passe incorrect.";
      return "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.";
    }
  }, []);

  const uploadImage = useCallback(async (dataUrl: string) => {
    if (!pwRef.current) throw new Error("Connecte-toi pour ajouter des images.");
    try {
      return await uploadDataUrl(pwRef.current, dataUrl);
    } catch (e) {
      throw new Error(e instanceof ApiError && e.status === 401 ? "Mot de passe invalide : reconnecte-toi." : "Envoi de l'image impossible. Réessaie.");
    }
  }, []);

  const sendLocalToServer = useCallback(() => {
    markDirty(true);
    void doSave();
  }, [doSave]);

  const exportData = useCallback(async () => {
    // Sauvegarde complète : on réintègre les images dans le fichier quand c'est possible.
    let d = latest.current;
    const map = new Map<string, string>();
    for (const h of allImageHolders(d)) {
      if (h.image.startsWith("http") && !map.has(h.image)) {
        try {
          const r = await fetch(h.image);
          if (r.ok) map.set(h.image, await blobToDataUrl(await r.blob()));
        } catch { /* on garde l'adresse de l'image */ }
      }
    }
    d = mapImages(d, map);
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    const now = new Date();
    const p2 = (n: number) => String(n).padStart(2, "0");
    a.href = URL.createObjectURL(blob);
    a.download = "jeu-battle-royale-" + now.getFullYear() + "-" + p2(now.getMonth() + 1) + "-" + p2(now.getDate()) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    const stamp = now.toISOString();
    lsSet(KEY_EXPORT, stamp);
    setLastExport(stamp);
  }, []);

  const importFile = useCallback(async (file: File) => {
    if (!pwRef.current) { window.alert("Connecte-toi d'abord pour importer des données."); return; }
    let parsed: GameData;
    try {
      parsed = normalize(JSON.parse(await file.text()));
    } catch (e) {
      window.alert("Import impossible : " + (e instanceof Error ? e.message : "fichier invalide") + "\nChoisis un fichier .json exporté depuis ce site.");
      return;
    }
    if (window.confirm("Remplacer tout ton jeu actuel (y compris sur le serveur) par le contenu de « " + file.name + " » ?\n(Pense à exporter ton jeu actuel avant si tu veux le garder.)")) {
      update(() => parsed);
    }
  }, [update]);

  const resetAll = useCallback(() => {
    if (window.confirm("Tout effacer et repartir de zéro, y compris sur le serveur ? (Exporte d'abord si tu veux garder une copie.)")) {
      update(() => defaultData());
    }
  }, [update]);

  const localHasContent = useMemo(() => JSON.stringify(data) !== JSON.stringify(defaultData()), [data]);

  const value = useMemo(
    () => ({ data, update, canEdit, login, logout, saveStatus, serverState, serverEmpty, localHasContent, sendLocalToServer, uploadImage, saveError, lastExport, sizeKo, exportData, importFile, resetAll }),
    [data, update, canEdit, login, logout, saveStatus, serverState, serverEmpty, localHasContent, sendLocalToServer, uploadImage, saveError, lastExport, sizeKo, exportData, importFile, resetAll]
  );
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData(): Ctx {
  const c = useContext(DataCtx);
  if (!c) throw new Error("DataProvider manquant");
  return c;
}
