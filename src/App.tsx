import { useEffect, useRef, useState } from "react";
import { Modal } from "./ui";
import { useData } from "./store";
import { Home } from "./pages/Home";
import { Cards } from "./pages/Cards";
import { Heroes } from "./pages/Heroes";
import { Tiles } from "./pages/Tiles";
import { Rules } from "./pages/Rules";
import { Print } from "./pages/Print";
import { Decks } from "./pages/Decks";

const NAV = [
  { to: "/", label: "Accueil", icon: "🏠" },
  { to: "/cartes", label: "Cartes", icon: "🃏" },
  { to: "/paquets", label: "Paquets", icon: "📚" },
  { to: "/heros", label: "Héros", icon: "🦸" },
  { to: "/tuiles", label: "Tuiles", icon: "🗺️" },
  { to: "/regles", label: "Règles", icon: "📜" },
  { to: "/imprimer", label: "Imprimer", icon: "🖨️" },
];

function useRoute(): string {
  const get = () => (window.location.hash.replace(/^#/, "") || "/");
  const [r, setR] = useState(get);
  useEffect(() => {
    const f = () => { setR(get()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return r;
}

function daysAgo(iso: string | null): string {
  if (!iso) return "Jamais exporté";
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d <= 0) return "Dernier export : aujourd'hui";
  return "Dernier export : il y a " + d + " jour" + (d > 1 ? "s" : "");
}

function LoginModal({ onClose }: { onClose: () => void }) {
  const { login } = useData();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw) return;
    setBusy(true);
    setErr("");
    const r = await login(pw);
    setBusy(false);
    if (r) setErr(r);
    else onClose();
  };
  return (
    <Modal title="Se connecter pour modifier" onClose={onClose}>
      <form onSubmit={submit}>
        <p className="muted">Tout le monde peut consulter le jeu. Pour le modifier, entre le mot de passe d'édition. Il sera mémorisé sur cet appareil.</p>
        <label className="field">
          <span className="field-label">Mot de passe</span>
          <input type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <span className="field-err">{err}</span>}
        </label>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn primary big" disabled={busy || !pw}>{busy ? "Vérification…" : "🔓 Se connecter"}</button>
        </div>
      </form>
    </Modal>
  );
}

function StatusChip() {
  const { canEdit, saveStatus, serverState } = useData();
  if (!canEdit) {
    return <span className="status ro" title="Tu peux consulter le jeu, mais pas le modifier.">{serverState === "offline" ? "📴 Hors ligne – lecture seule" : "👁️ Lecture seule"}</span>;
  }
  if (saveStatus === "saving") return <span className="status saving">⏳ Enregistrement…</span>;
  if (saveStatus === "error") return <span className="status error">⚠️ Erreur, réessai…</span>;
  return <span className="status ok">☁️ Enregistré sur le serveur</span>;
}

export default function App() {
  const route = useRoute();
  const { data, exportData, importFile, saveError, lastExport, canEdit, logout, serverEmpty, localHasContent, sendLocalToServer, saveStatus, serverState } = useData();
  const file = useRef<HTMLInputElement>(null);
  const [showLogin, setShowLogin] = useState(false);
  const page = route.startsWith("/cartes") ? <Cards /> : route.startsWith("/paquets") ? <Decks /> : route.startsWith("/heros") ? <Heroes /> : route.startsWith("/tuiles") ? <Tiles /> : route.startsWith("/regles") ? <Rules /> : route.startsWith("/imprimer") ? <Print /> : <Home />;
  return (
    <div className="app">
      <header className="topbar no-print">
        <div className="topbar-in">
          <a href="#/" className="brand"><span>🎲</span><strong>{data.title || "Mon jeu"}</strong></a>
          <nav className="nav" aria-label="Navigation principale">
            {NAV.map((n) => (
              <a key={n.to} href={"#" + n.to} className={"nav-link" + ((n.to === "/" ? route === "/" : route.startsWith(n.to)) ? " on" : "")}>
                <span>{n.icon}</span> {n.label}
              </a>
            ))}
          </nav>
          <div className="data-actions">
            <StatusChip />
            {canEdit ? (
              <button className="btn" onClick={logout} title="Retirer le mot de passe de cet appareil">🔒 Se déconnecter</button>
            ) : (
              <button className="btn primary" onClick={() => setShowLogin(true)}>🔓 Se connecter pour modifier</button>
            )}
            <button className="btn" onClick={() => { void exportData(); }} title="Télécharger une sauvegarde de ton jeu">⬇️ Exporter</button>
            <button className="btn" disabled={!canEdit} onClick={() => file.current?.click()} title={canEdit ? "Charger une sauvegarde" : "Connecte-toi pour importer"}>⬆️ Importer</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
          </div>
        </div>
        <div className="datanote">
          ☁️ Ton jeu est enregistré <strong>sur le serveur</strong> et se retrouve depuis tous tes appareils ; seul le mot de passe permet de le modifier. Une copie reste dans ce navigateur. Pense à <strong>exporter de temps en temps</strong> une sauvegarde. <em>({daysAgo(lastExport)})</em>
        </div>
        {serverEmpty && localHasContent && serverState === "ok" && (
          <div className="migrate">
            📦 Le serveur est encore vide, mais ce navigateur contient déjà un jeu.
            {canEdit ? (
              <button className="btn primary" disabled={saveStatus === "saving"} onClick={sendLocalToServer}>{saveStatus === "saving" ? "Envoi en cours…" : "Envoyer mes données du navigateur vers le serveur"}</button>
            ) : (
              <button className="btn primary" onClick={() => setShowLogin(true)}>Se connecter pour les envoyer</button>
            )}
          </div>
        )}
        {saveError && <div className="saveerr" role="alert">{saveError}</div>}
      </header>
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
      <main>{page}</main>
      <footer className="footer no-print">🎲 {data.title} — atelier de création. Données enregistrées sur le serveur (modification protégée par mot de passe).</footer>
    </div>
  );
}
