import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { TYPES, TYPE_KEYS } from "./types";
import type { WeaponType } from "./types";
import { fileToDataUrl } from "./image";
import { useData } from "./store";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => { window.removeEventListener("keydown", onKey); document.body.classList.remove("modal-open"); };
  }, [onClose]);
  return (
    <div className="modal-back no-print" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn ghost" onClick={onClose} aria-label="Fermer">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function NumberField({ label, value, onChange, min = 0, max = 99, hint }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; hint?: string }) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="stepper">
        <button type="button" className="btn" onClick={() => onChange(clamp(value - 1))} aria-label="Diminuer">−</button>
        <input type="number" inputMode="numeric" value={value} min={min} max={max}
          onChange={(e) => onChange(clamp(e.target.value === "" ? min : Number(e.target.value)))} />
        <button type="button" className="btn" onClick={() => onChange(clamp(value + 1))} aria-label="Augmenter">+</button>
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function ImageField({ label = "Image", value, onChange }: { label?: string; value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { uploadImage } = useData();
  const pick = async (f?: File | null) => {
    if (!f) return;
    setBusy(true); setErr("");
    try { onChange(await uploadImage(await fileToDataUrl(f))); } catch (e) { setErr(e instanceof Error ? e.message : "Erreur"); }
    setBusy(false);
    if (ref.current) ref.current.value = "";
  };
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="imgfield">
        {value ? <img src={value} alt="" /> : <div className="imgfield-empty">Aucune image</div>}
        <div className="imgfield-actions">
          <button type="button" className="btn primary" onClick={() => ref.current?.click()} disabled={busy}>
            {busy ? "Chargement…" : value ? "Changer l'image" : "📷 Choisir une image"}
          </button>
          {value && <button type="button" className="btn" onClick={() => onChange("")}>Retirer</button>}
          <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
      </div>
      <span className="field-hint">Photo ou image de ton ordinateur / téléphone. Elle est réduite puis enregistrée sur le serveur.</span>
      {err && <span className="field-err">{err}</span>}
    </div>
  );
}

export function TypePicker({ value, onChange }: { value: WeaponType; onChange: (t: WeaponType) => void }) {
  return (
    <div className="field">
      <span className="field-label">Type d'arme</span>
      <div className="chips">
        {TYPE_KEYS.map((t) => (
          <button type="button" key={t} className={"chip" + (value === t ? " on" : "")}
            style={{ "--c": TYPES[t].color } as React.CSSProperties} onClick={() => onChange(t)}>
            {TYPES[t].icon} {TYPES[t].label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TypeMulti({ value, onChange }: { value: WeaponType[]; onChange: (t: WeaponType[]) => void }) {
  return (
    <div className="field">
      <span className="field-label">Types bloqués</span>
      <div className="chips">
        {TYPE_KEYS.map((t) => {
          const on = value.includes(t);
          return (
            <button type="button" key={t} className={"chip" + (on ? " on" : "")}
              style={{ "--c": TYPES[t].color } as React.CSSProperties}
              onClick={() => onChange(on ? value.filter((x) => x !== t) : [...value, t])}>
              {on ? "✓ " : ""}{TYPES[t].icon} {TYPES[t].label}
            </button>
          );
        })}
      </div>
      <span className="field-hint">Clique pour choisir un ou plusieurs types bloqués par cette carte.</span>
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      {children}
    </div>
  );
}
