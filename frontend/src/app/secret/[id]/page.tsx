"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { retrieveSecret, SecretRetrieveResponse } from "@/lib/api";

export default function SecretPage() {
  const params = useParams();
  const secretId = params.id as string;

  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [secretData, setSecretData] = useState<SecretRetrieveResponse | null>(null);
  const [fileBlob, setFileBlob] = useState<Blob | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSecretData(null);
    setFileBlob(null);
    setLoading(true);

    try {
      const result = await retrieveSecret(secretId, password);
      if (result instanceof Blob) {
        setFileBlob(result);
      } else {
        setSecretData(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!fileBlob) return;
    const url = URL.createObjectURL(fileBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "secret-file";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container">
      <nav className="nav">
        <Link href="/" className="nav__brand">🔐 Secret Share</Link>
        <div className="nav__links">
          <Link href="/" className="nav__link">Créer</Link>
          <Link href="/admin" className="nav__link">Administration</Link>
        </div>
      </nav>

      <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
        <h1 className="header__title">Récupérer un secret</h1>
        <p className="header__subtitle">Entrez le mot de passe pour déchiffrer ce secret</p>
      </div>

      {!secretData && !fileBlob && (
        <form onSubmit={handleSubmit} className="card">
          <fieldset className="fieldset">
            <legend className="fieldset__legend">Authentification</legend>
            <div className="fieldset__row">
              <label className="fieldset__label">Mot de passe :</label>
              <input type="password" className="fieldset__input" placeholder="Entrez le mot de passe fourni par l'expéditeur" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
            </div>
          </fieldset>

          {error && <div className="alert alert--error">⚠️ {error}</div>}

          <button type="submit" className="btn btn--primary" disabled={!password || loading}>
            {loading ? <><span className="spinner" /> Déchiffrement...</> : "🔓 Déchiffrer le secret"}
          </button>
        </form>
      )}

      {secretData && (
        <div className="card">
          <div className="alert alert--success">✅ Secret déchiffré avec succès</div>
          <div className="form-group">
            <label className="form-label">Contenu du secret</label>
            <div className="secret-content">{secretData.content}</div>
          </div>
          {secretData.max_retrievals && (
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              👁️ Consultation {secretData.retrieval_count}/{secretData.max_retrievals}
            </p>
          )}
        </div>
      )}

      {fileBlob && (
        <div className="card">
          <div className="alert alert--success">✅ Fichier déchiffré avec succès</div>
          <button className="btn btn--primary" onClick={handleDownload}>📥 Télécharger le fichier</button>
        </div>
      )}
    </div>
  );
}
