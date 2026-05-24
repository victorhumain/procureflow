/**
 * @file types/index.ts
 * Modèles de données stricts partagés entre le frontend (React) et le backend (Express/MySQL).
 * Toute modification de structure doit passer par ces interfaces pour éviter toute régression.
 */

// ─────────────────────────────────────────────
// PRODUIT
// ─────────────────────────────────────────────

/** Représente un produit du catalogue achat-revente. */
export interface Produit {
  id: number
  nom: string
  sku: string
  categorie: string
  stock: number
  /** Date de création ISO 8601 */
  cree_le: string
  /** Date de dernière modification ISO 8601 */
  modifie_le: string
}

/** Payload pour créer un nouveau produit (sans les champs auto-générés). */
export type ProduitCreate = Omit<Produit, 'id' | 'cree_le' | 'modifie_le'>

/** Payload pour mettre à jour partiellement un produit. */
export type ProduitUpdate = Partial<ProduitCreate>

// ─────────────────────────────────────────────
// FOURNISSEUR
// ─────────────────────────────────────────────

/** Représente un fournisseur associé à un ou plusieurs produits. */
export interface Fournisseur {
  id: number
  /** Clé étrangère vers Produit.id */
  produit_id: number
  nom: string
  /** Prix unitaire en euros */
  prix_unitaire: number
  frais_port: string
  delai_livraison: string
  minimum_commande: string
  notes: string
  cree_le: string
  modifie_le: string
}

export type FournisseurCreate = Omit<Fournisseur, 'id' | 'cree_le' | 'modifie_le'>
export type FournisseurUpdate = Partial<FournisseurCreate>

// ─────────────────────────────────────────────
// VUE ENRICHIE — Catalogue
// ─────────────────────────────────────────────

/**
 * Produit enrichi avec la liste de ses fournisseurs.
 * Utilisé par le composant Catalogue pour l'affichage et la comparaison.
 */
export interface ProduitAvecFournisseurs extends Produit {
  fournisseurs: Fournisseur[]
  /** Calculé côté client ou serveur : fournisseur avec le prix le plus bas. */
  meilleur_fournisseur: Fournisseur | null
}

// ─────────────────────────────────────────────
// COMMANDE
// ─────────────────────────────────────────────

/** Une ligne d'une commande (un produit + quantité + fournisseur choisi). */
export interface LigneCommande {
  /** ID temporaire côté client (UUID ou incrément) */
  id: string
  produit_id: number | null
  produit_nom: string
  quantite: number
  /** Prix unitaire du fournisseur sélectionné */
  prix_unitaire: number
  /** Fournisseur suggéré par l'algorithme d'optimisation */
  fournisseur_suggere: Fournisseur | null
  sous_total: number
}

/** Priorité d'optimisation choisie par l'utilisateur. */
export type PrioriteOptimisation = 'cout' | 'delai'

/** Résumé financier de la commande en cours. */
export interface RecapitulatifCommande {
  sous_total: number
  livraison_estimee: number
  total: number
  nb_lignes: number
}

// ─────────────────────────────────────────────
// IMPORT / EXPORT
// ─────────────────────────────────────────────

export type TypeOperation = 'Import' | 'Export'
export type StatutOperation = 'En cours' | 'Terminé' | 'Erreur'

/** Entrée dans l'historique des opérations Import/Export. */
export interface OperationFichier {
  id: number
  type: TypeOperation
  nom_fichier: string
  statut: StatutOperation
  nb_lignes: number | null
  date: string
  message_erreur: string | null
}

// ─────────────────────────────────────────────
// API — Réponses standard
// ─────────────────────────────────────────────

/** Enveloppe générique pour toutes les réponses de l'API REST. */
export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

/** Réponse d'erreur standardisée. */
export interface ApiError {
  success: false
  message: string
  code?: string
}

// ─────────────────────────────────────────────
// UI — État partagé (non-persisté)
// ─────────────────────────────────────────────

export type PageId = 'dashboard' | 'catalogue' | 'commande' | 'import' | 'parametres'

export interface AppState {
  page: PageId
  darkMode: boolean
  devise: string
}
