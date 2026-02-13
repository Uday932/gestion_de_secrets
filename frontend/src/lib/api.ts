/**
 * Client API pour communiquer avec le backend Django.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export interface SecretCreateRequest {
  content?: string;
  password: string;
  expiry_minutes?: number;
  max_retrievals?: number;
  notify_email?: string;
}

export interface SecretCreateResponse {
  id: string;
  is_file: boolean;
  file_name: string | null;
  expires_at: string | null;
  max_retrievals: number | null;
  created_at: string;
}

export interface SecretRetrieveResponse {
  content: string;
  is_file: boolean;
  retrieval_count: number;
  max_retrievals: number | null;
}

export interface SecretListItem {
  id: string;
  is_file: boolean;
  file_name: string | null;
  expires_at: string | null;
  max_retrievals: number | null;
  retrieval_count: number;
  notify_email: string | null;
  created_at: string;
  is_expired: boolean;
  expiry_type: string;
}

/**
 * Crée un nouveau secret (texte).
 */
export async function createSecret(
  data: SecretCreateRequest
): Promise<SecretCreateResponse> {
  const res = await fetch(`${API_BASE}/secrets/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || error.error || "Erreur lors de la création");
  }
  return res.json();
}

/**
 * Crée un nouveau secret (fichier).
 */
export async function createFileSecret(
  file: File,
  password: string,
  options: {
    expiry_minutes?: number;
    max_retrievals?: number;
    notify_email?: string;
  }
): Promise<SecretCreateResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("password", password);
  if (options.expiry_minutes)
    formData.append("expiry_minutes", String(options.expiry_minutes));
  if (options.max_retrievals)
    formData.append("max_retrievals", String(options.max_retrievals));
  if (options.notify_email) formData.append("notify_email", options.notify_email);

  const res = await fetch(`${API_BASE}/secrets/`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || error.error || "Erreur lors de la création");
  }
  return res.json();
}

/**
 * Récupère un secret en fournissant le mot de passe.
 */
export async function retrieveSecret(
  secretId: string,
  password: string
): Promise<SecretRetrieveResponse | Blob> {
  const res = await fetch(`${API_BASE}/secrets/${secretId}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });

  if (res.status === 403) {
    throw new Error("Mot de passe incorrect.");
  }
  if (res.status === 410) {
    throw new Error("Ce secret a expiré.");
  }
  if (res.status === 404) {
    throw new Error("Secret introuvable.");
  }
  if (!res.ok) {
    throw new Error("Erreur lors de la récupération.");
  }

  // Si c'est un fichier, retourner le Blob
  const contentType = res.headers.get("Content-Type");
  if (contentType === "application/octet-stream") {
    return res.blob();
  }

  return res.json();
}

/**
 * Liste tous les secrets (admin).
 */
export async function listSecrets(): Promise<SecretListItem[]> {
  const res = await fetch(`${API_BASE}/secrets/admin/`);
  if (!res.ok) {
    throw new Error("Erreur lors du chargement des secrets.");
  }
  return res.json();
}

/**
 * Récupère le nombre de secrets actifs.
 */
export async function getActiveCount(): Promise<number> {
  const res = await fetch(`${API_BASE}/secrets/count/`);
  if (!res.ok) return 0;
  const data = await res.json();
  return data.count;
}
