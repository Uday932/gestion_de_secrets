"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  createSecret,
  createFileSecret,
  SecretCreateResponse,
  getActiveCount,
} from "@/lib/api";

type ContentMode = "text" | "file";

export default function HomePage() {
  const [contentMode, setContentMode] = useState<ContentMode>("text");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [lifetime, setLifetime] = useState("60");
  const [maxRetrievals, setMaxRetrievals] = useState("");
  const [notifyEmail, setNotifyEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SecretCreateResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeCount, setActiveCount] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getActiveCount().then(setActiveCount).catch(() => {});

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws";
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${wsUrl}/secrets/count/`);
      ws.onmessage = (e) => setActiveCount(JSON.parse(e.data).count);
    } catch {
      /* WebSocket non disponible */
    }
    return () => { ws?.close(); };
  }, []);

  const secretUrl = result
    ? `${window.location.origin}/secret/${result.id}`
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const options = {
        expiry_minutes: parseInt(lifetime) || undefined,
        max_retrievals: maxRetrievals ? parseInt(maxRetrievals) : undefined,
        notify_email: notifyEmail || undefined,
      };

      const response =
        contentMode === "file" && file
          ? await createFileSecret(file, password, options)
          : await createSecret({ content, password, ...options });

      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(secretUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isValid =
    password.length > 0 &&
    ((contentMode === "text" && content.length > 0) ||
      (contentMode === "file" && file !== null));

  return (
    <div className="container">
      <nav className="nav">
        <Link href="/" className="nav__brand">🔐 Secret Share</Link>
        <div className="nav__links">
          <Link href="/" className="nav__link nav__link--active">Créer</Link>
          <Link href="/admin" className="nav__link">Administration</Link>
        </div>
      </nav>

      {!result ? (
        <form onSubmit={handleSubmit} className="card">
          {/* Titre */}
          <div style={{ textAlign: "center", marginBottom: "1.25rem" }}>
            <h1 className="header__title">
              Collez votre mot de passe, message secret ou lien privé ci-dessous
            </h1>
            <p className="header__subtitle">
              Ne stockez aucune information confidentielle dans vos emails ou fils de discussion.
            </p>
            {activeCount !== null && (
              <div className="counter-badge">
                <span className="counter-badge__dot" />
                <span className="counter-badge__count">{activeCount}</span>
                <span>secret{activeCount !== 1 ? "s" : ""} actif{activeCount !== 1 ? "s" : ""}</span>
              </div>
            )}
          </div>

          {/* Mode contenu */}
          <div className="form-group">
            <div className="toggle-group">
              <button type="button" className={`toggle-option ${contentMode === "text" ? "active" : ""}`} onClick={() => setContentMode("text")}>
                📝 Texte
              </button>
              <button type="button" className={`toggle-option ${contentMode === "file" ? "active" : ""}`} onClick={() => setContentMode("file")}>
                📎 Fichier
              </button>
            </div>
          </div>

          {/* Contenu */}
          {contentMode === "text" ? (
            <div className="form-group">
              <textarea className="form-textarea" placeholder="Votre contenu secret est à coller ici" value={content} onChange={(e) => setContent(e.target.value)} />
            </div>
          ) : (
            <div className="form-group">
              <div className="file-upload" onClick={() => fileInputRef.current?.click()}>
                <div className="file-upload__icon">📁</div>
                <p className="file-upload__text">Cliquez pour sélectionner un fichier</p>
                <input ref={fileInputRef} type="file" style={{ display: "none" }} onChange={(e) => { if (e.target.files?.[0]) setFile(e.target.files[0]); }} />
              </div>
              {file && (
                <div className="file-upload__selected">
                  <span>📄</span>
                  <span className="file-upload__filename">{file.name} ({(file.size / 1024).toFixed(1)} Ko)</span>
                  <button type="button" className="file-upload__remove" onClick={() => setFile(null)}>✕</button>
                </div>
              )}
            </div>
          )}

          {/* Paramètres de confidentialité */}
          <fieldset className="fieldset">
            <legend className="fieldset__legend">Paramètres de confidentialité</legend>

            <div className="fieldset__row">
              <label className="fieldset__label">Mot de passe :</label>
              <input type="password" className="fieldset__input" placeholder="Un mot ou une phrase qui est difficile à deviner" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            <div className="fieldset__row">
              <label className="fieldset__label">Durée de vie :</label>
              <select className="fieldset__input" value={lifetime} onChange={(e) => setLifetime(e.target.value)} style={{ appearance: "auto" }}>
                <option value="5">5 minutes</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 heure</option>
                <option value="360">6 heures</option>
                <option value="1440">1 jour</option>
                <option value="10080">7 jours</option>
                <option value="43200">30 jours</option>
              </select>
            </div>

            <div className="fieldset__row">
              <label className="fieldset__label">Consultations max :</label>
              <input type="number" className="fieldset__input" placeholder="Illimité (optionnel)" min="1" max="100" value={maxRetrievals} onChange={(e) => setMaxRetrievals(e.target.value)} />
            </div>

            <div className="fieldset__row">
              <label className="fieldset__label">Email alerte :</label>
              <input type="email" className="fieldset__input" placeholder="Notification à la consultation (optionnel)" value={notifyEmail} onChange={(e) => setNotifyEmail(e.target.value)} />
            </div>
          </fieldset>

          {error && <div className="alert alert--error">⚠️ {error}</div>}

          <button type="submit" className="btn btn--primary" disabled={!isValid || loading}>
            {loading ? <><span className="spinner" /> Chiffrement en cours...</> : "Créer un lien secret*"}
          </button>
        </form>
      ) : (
        <div className="result">
          <div className="result__card">
            <div className="result__title">✅ Lien secret créé avec succès !</div>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
              Partagez ce lien avec le destinataire. Il aura besoin du mot de passe pour accéder au secret.
            </p>
            <div className="result__link-container">
              <span className="result__link">{secretUrl}</span>
              <button className={`result__copy-btn ${copied ? "copied" : ""}`} onClick={handleCopy}>
                {copied ? "✓ Copié" : "📋 Copier"}
              </button>
            </div>
            {result.expires_at && (
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                ⏱️ Expire le {new Date(result.expires_at).toLocaleString("fr-FR")}
              </p>
            )}
            {result.max_retrievals && (
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                👁️ Maximum {result.max_retrievals} consultation{result.max_retrievals > 1 ? "s" : ""}
              </p>
            )}
          </div>
          <button className="btn btn--secondary" style={{ width: "100%", marginTop: "1rem" }} onClick={() => { setResult(null); setContent(""); setFile(null); setPassword(""); }}>
            Créer un nouveau secret
          </button>
        </div>
      )}
    </div>
  );
}
