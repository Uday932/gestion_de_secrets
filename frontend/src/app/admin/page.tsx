"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { listSecrets, SecretListItem } from "@/lib/api";

export default function AdminPage() {
  const [secrets, setSecrets] = useState<SecretListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { loadSecrets(); }, []);

  const loadSecrets = async () => {
    try {
      setLoading(true);
      setSecrets(await listSecrets());
    } catch {
      setError("Impossible de charger les secrets.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

  return (
    <div className="container container--wide">
      <nav className="nav">
        <Link href="/" className="nav__brand">🔐 Secret Share</Link>
        <div className="nav__links">
          <Link href="/" className="nav__link">Créer</Link>
          <Link href="/admin" className="nav__link nav__link--active">Administration</Link>
        </div>
      </nav>

      <header className="header">
        <div className="header__icon">⚙️</div>
        <h1 className="header__title">Administration</h1>
        <p className="header__subtitle">Vue d&apos;ensemble de tous les secrets créés</p>
      </header>

      {error && <div className="alert alert--error">⚠️ {error}</div>}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
            <span className="spinner" />
            <p style={{ marginTop: "0.75rem" }}>Chargement...</p>
          </div>
        ) : secrets.length === 0 ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
            <p>📭 Aucun secret créé pour le moment.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Créé le</th>
                  <th>Expiration</th>
                  <th>Consultations</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {secrets.map((s) => (
                  <tr key={s.id}>
                    <td className="id-cell">{s.id.slice(0, 8)}...</td>
                    <td>{s.is_file ? `📎 ${s.file_name || "Fichier"}` : "📝 Texte"}</td>
                    <td>{formatDate(s.created_at)}</td>
                    <td>
                      {s.expiry_type === "time"
                        ? `⏱️ ${formatDate(s.expires_at)}`
                        : s.expiry_type === "retrievals"
                        ? `👁️ ${s.max_retrievals} consultation${(s.max_retrievals || 0) > 1 ? "s" : ""}`
                        : "—"}
                    </td>
                    <td>{s.retrieval_count}{s.max_retrievals ? ` / ${s.max_retrievals}` : ""}</td>
                    <td>
                      <span className={`status-badge ${s.is_expired ? "status-badge--expired" : "status-badge--active"}`}>
                        {s.is_expired ? "Expiré" : "Actif"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && (
        <div style={{ textAlign: "center", marginTop: "1rem" }}>
          <button className="btn btn--secondary" onClick={loadSecrets}>🔄 Rafraîchir</button>
        </div>
      )}
    </div>
  );
}
