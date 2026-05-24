/**
 * @file src/lib/api.ts
 * Client HTTP centralisé pour communiquer avec l'API Express locale (port 3001).
 *
 * - Toutes les requêtes passent par cette couche (pas de fetch() dispersé dans les composants)
 * - Typage strict : chaque fonction retourne un type précis issu de types/index.ts
 * - Gestion d'erreur uniforme via ApiResponse<T>
 */

import type {
  Produit,
  ProduitCreate,
  ProduitUpdate,
  ProduitAvecFournisseurs,
  Fournisseur,
  FournisseurCreate,
  FournisseurUpdate,
  OperationFichier,
  ApiResponse,
} from '@/types'

const BASE_URL = 'http://localhost:3001/api'

// ── Utilitaire fetch typé ──────────────────────────────────────────────────

/**
 * Wrapper fetch avec gestion d'erreur et typage automatique.
 *
 * @param url     - URL relative (ex: '/produits')
 * @param options - Options fetch standard
 * @returns       ApiResponse<T> déjà parsée
 */
async function apiFetch<T>(url: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? `Erreur HTTP ${res.status}`)
  return json as ApiResponse<T>
}

// ── Produits ───────────────────────────────────────────────────────────────

export const produitsApi = {
  /** Récupère tous les produits enrichis (avec fournisseurs + meilleur prix). */
  lister: (params?: { q?: string; categorie?: string }) => {
    const qs = new URLSearchParams()
    if (params?.q)         qs.set('q', params.q)
    if (params?.categorie) qs.set('categorie', params.categorie)
    const query = qs.toString() ? `?${qs}` : ''
    return apiFetch<ProduitAvecFournisseurs[]>(`/produits${query}`)
  },

  /** Récupère un produit par son ID. */
  getById: (id: number) =>
    apiFetch<ProduitAvecFournisseurs>(`/produits/${id}`),

  /** Crée un nouveau produit. */
  creer: (data: ProduitCreate) =>
    apiFetch<Produit>('/produits', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /** Met à jour partiellement un produit. */
  modifier: (id: number, data: ProduitUpdate) =>
    apiFetch<Produit>(`/produits/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  /** Supprime un produit (et ses fournisseurs via CASCADE). */
  supprimer: (id: number) =>
    apiFetch<null>(`/produits/${id}`, { method: 'DELETE' }),
}

// ── Fournisseurs ───────────────────────────────────────────────────────────

export const fournisseursApi = {
  /** Récupère tous les fournisseurs d'un produit. */
  parProduit: (produitId: number) =>
    apiFetch<Fournisseur[]>(`/produits/${produitId}/fournisseurs`),

  /** Crée un nouveau fournisseur associé à un produit. */
  creer: (data: FournisseurCreate) =>
    apiFetch<Fournisseur>('/fournisseurs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /** Met à jour un fournisseur. */
  modifier: (id: number, data: FournisseurUpdate) =>
    apiFetch<Fournisseur>(`/fournisseurs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  /** Supprime un fournisseur. */
  supprimer: (id: number) =>
    apiFetch<null>(`/fournisseurs/${id}`, { method: 'DELETE' }),
}

// ── Excel ──────────────────────────────────────────────────────────────────

export const excelApi = {
  /**
   * Déclenche le téléchargement du fichier Excel exporté.
   * Crée un lien <a> temporaire pour forcer le téléchargement navigateur.
   */
  exporter: async (): Promise<void> => {
    const res = await fetch(`${BASE_URL}/excel/export`)
    if (!res.ok) throw new Error('Erreur lors de l\'export')
    const blob = await res.blob()
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `procureflow_export_${new Date().toISOString().split('T')[0]}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  },

  /**
   * Envoie un fichier Excel/CSV pour import.
   *
   * @param fichier - Objet File sélectionné par l'utilisateur
   */
  importer: async (fichier: File): Promise<ApiResponse<{ produits_importes: number; fournisseurs_importes: number; erreurs: string[] }>> => {
    const form = new FormData()
    form.append('fichier', fichier)
    const res  = await fetch(`${BASE_URL}/excel/import`, { method: 'POST', body: form })
    const json = await res.json()
    if (!res.ok) throw new Error(json.message ?? 'Erreur import')
    return json
  },

  /** Historique des opérations Import/Export. */
  operations: () =>
    apiFetch<OperationFichier[]>('/excel/operations'),
}
