import { useData } from "../store";
import { sampleCards } from "../data";

export function Home() {
  const { data, update, sizeKo, resetAll, canEdit } = useData();
  const filledTiles = data.tiles.filter((t) => t.decor.trim()).length;
  const sections = [
    { to: "#/cartes", icon: "🃏", title: "Cartes", text: "Crée tes cartes offensives et défensives avec un aperçu en direct.", count: data.offCards.length + data.defCards.length + " carte(s)" },
    { to: "#/heros", icon: "🦸", title: "Héros", text: "Donne un nom, une image et un sort à chaque héros.", count: data.heroes.length + " héros" },
    { to: "#/tuiles", icon: "🗺️", title: "Tuiles & plateau", text: "Remplis les 24 tuiles et simule le rétrécissement du terrain.", count: filledTiles + " / 24 décors remplis" },
    { to: "#/regles", icon: "📜", title: "Règles", text: "Lis et modifie les règles de ton jeu.", count: "Lire / modifier" },
    { to: "#/imprimer", icon: "🖨️", title: "Imprimer", text: "Imprime tes cartes, héros et tuiles prêts à découper.", count: "Cartes au format réel" },
  ];
  const empty = !data.offCards.length && !data.defCards.length && !data.heroes.length;
  return (
    <div className="page">
      <section className="hero-banner">
        <div className="hb-kicker">⚔️ Atelier de création</div>
        <input className="title-input" value={data.title} aria-label="Titre du jeu" readOnly={!canEdit}
          onChange={(e) => update((d) => ({ ...d, title: e.target.value }))} />
        <textarea className="summary-input" rows={3} value={data.summary} aria-label="Résumé du jeu" readOnly={!canEdit}
          onChange={(e) => update((d) => ({ ...d, summary: e.target.value }))} />
        <div className="hb-hint">{canEdit ? "✏️ Le titre et le résumé sont modifiables directement ici." : "🔒 Lecture seule : clique sur « Se connecter pour modifier » en haut de la page."}</div>
      </section>

      <section>
        <h2 className="section-title">Les rubriques</h2>
        <div className="tiles-grid">
          {sections.map((s) => (
            <a key={s.to} href={s.to} className="home-card">
              <span className="hc-icon">{s.icon}</span>
              <strong>{s.title}</strong>
              <span>{s.text}</span>
              <em>{s.count}</em>
            </a>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="section-title">Par où commencer ?</h2>
        <ol className="steps">
          <li><strong>Les tuiles</strong> : donne un décor, une image et un effet à chacune des 24 tuiles.</li>
          <li><strong>Les héros</strong> : crée chaque héros avec son sort.</li>
          <li><strong>Les cartes</strong> : ajoute tes cartes offensives, puis défensives.</li>
          <li><strong>Les règles</strong> : relis le texte déjà écrit et ajuste-le.</li>
          <li><strong>Exporte</strong> ton jeu (bouton en haut) pour en garder une copie.</li>
        </ol>
        {empty && canEdit && (
          <p>
            Envie de voir à quoi ça ressemble ?{" "}
            <button className="btn" onClick={() => update((d) => {
              const s = sampleCards();
              return { ...d, offCards: s.off, defCards: s.def, heroes: s.heroes };
            })}>Ajouter quelques exemples</button>
          </p>
        )}
      </section>

      <section className="panel notice-panel">
        <h2 className="section-title">☁️ Où sont enregistrées mes données ?</h2>
        <p>
          Ton jeu (cartes, héros, tuiles, règles et images) est enregistré <strong>sur le serveur</strong> : tu le retrouves depuis n'importe quel appareil.
          Tout le monde peut le <strong>consulter</strong>, mais seule une personne connectée avec le mot de passe peut le <strong>modifier</strong>.
          Quand tu es connecté, chaque modification est enregistrée automatiquement.
        </p>
        <p>
          Une copie est gardée dans ce navigateur pour fonctionner hors ligne. Par sécurité, <strong>utilise le bouton « Exporter » de temps en temps</strong> pour télécharger une sauvegarde, et « Importer » pour la remettre.
        </p>
        <p className="muted">Taille du cache local : environ {sizeKo > 1024 ? (sizeKo / 1024).toFixed(1) + " Mo" : sizeKo + " Ko"}.</p>
        {canEdit && <button className="btn danger" onClick={resetAll}>Tout effacer et recommencer</button>}
      </section>
    </div>
  );
}
