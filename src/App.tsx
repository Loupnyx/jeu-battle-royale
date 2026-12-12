import { useEffect, useRef, useState } from "react";
import { useData } from "./store";
import { Home } from "./pages/Home";
import { Cards } from "./pages/Cards";
import { Heroes } from "./pages/Heroes";
import { Tiles } from "./pages/Tiles";
import { Rules } from "./pages/Rules";
import { Print } from "./pages/Print";

const NAV = [
  { to: "/", label: "Accueil", icon: "🏠" },
  { to: "/cartes", label: "Cartes", icon: "🃏" },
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

export default function App() {
  const route = useRoute();
  const { data, exportData, importFile, saveError, lastExport } = useData();
  const file = useRef<HTMLInputElement>(null);
  const page = route.startsWith("/cartes") ? <Cards /> : route.startsWith("/heros") ? <Heroes /> : route.startsWith("/tuiles") ? <Tiles /> : route.startsWith("/regles") ? <Rules /> : route.startsWith("/imprimer") ? <Print /> : <Home />;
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
            <button className="btn primary" onClick={exportData} title="Télécharger une sauvegarde de ton jeu">⬇️ Exporter</button>
            <button className="btn" onClick={() => file.current?.click()} title="Charger une sauvegarde">⬆️ Importer</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ""; }} />
          </div>
        </div>
        <div className="datanote">
          💾 Tes données sont enregistrées <strong>uniquement dans ce navigateur</strong>. Pense à <strong>exporter régulièrement</strong> ton jeu. <em>({daysAgo(lastExport)})</em>
        </div>
        {saveError && <div className="saveerr" role="alert">{saveError}</div>}
      </header>
      <main>{page}</main>
      <footer className="footer no-print">🎲 {data.title} — atelier de création. Données enregistrées dans ce navigateur : exporte-les régulièrement.</footer>
    </div>
  );
}
