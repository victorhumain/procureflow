/**
 * @file src/lib/utils.ts
 * Fonctions utilitaires partagées entre tous les composants React.
 *
 * Contient notamment l'algorithme client de comparaison des prix fournisseurs
 * (miroir de la logique MySQL, utilisé pour les affichages instantanés).
 */

import type { Fournisseur, LigneCommande, PrioriteOptimisation } from '@/types'

// ── Formatage ──────────────────────────────────────────────────────────────

/**
 * Formate un montant en devise locale (FR).
 *
 * @param montant  - Valeur numérique
 * @param devise   - Symbole devise (défaut : '€')
 * @returns        Chaîne formatée ex: "12,50 €"
 */
export function formatPrix(montant: number, devise = '€'): string {
  return (
    montant.toLocaleString('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) +
    ' ' +
    devise
  )
}

/**
 * Formate une date ISO en date locale FR.
 *
 * @param iso - Chaîne date ISO (ex: "2026-05-22T09:14:00")
 * @returns   Date lisible ex: "22/05/2026 09:14"
 */
export function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

// ── Algorithme de comparaison des prix ────────────────────────────────────

/**
 * Identifie le fournisseur au prix unitaire le plus bas parmi une liste.
 *
 * Entrée  : tableau de Fournisseur[]
 * Sortie  : Fournisseur avec prix_unitaire minimal, ou null si liste vide
 *
 * Complexité : O(n) — parcours unique du tableau.
 *
 * @param fournisseurs - Liste des fournisseurs d'un produit
 * @returns            Le fournisseur le moins cher
 */
export function meilleurPrix(fournisseurs: Fournisseur[]): Fournisseur | null {
  if (fournisseurs.length === 0) return null
  return fournisseurs.reduce((best, current) =>
    Number(current.prix_unitaire) < Number(best.prix_unitaire) ? current : best
  )
}

/**
 * Identifie le fournisseur avec le délai de livraison le plus court.
 * Extrait le premier entier du champ texte delai_livraison ("3-5 j." → 3).
 *
 * Entrée  : tableau de Fournisseur[]
 * Sortie  : Fournisseur avec délai minimal, ou null si liste vide
 *
 * @param fournisseurs - Liste des fournisseurs d'un produit
 * @returns            Le fournisseur le plus rapide
 */
export function meilleurDelai(fournisseurs: Fournisseur[]): Fournisseur | null {
  if (fournisseurs.length === 0) return null
  const avecDelai = fournisseurs.filter(f => f.delai_livraison !== '')
  if (avecDelai.length === 0) return fournisseurs[0] ?? null
  return avecDelai.reduce((best, current) => {
    const delaiCurrent = parseInt(current.delai_livraison) || 999
    const delaiBest    = parseInt(best.delai_livraison) || 999
    return delaiCurrent < delaiBest ? current : best
  })
}

/**
 * Sélectionne le fournisseur optimal selon la priorité choisie par l'utilisateur.
 *
 * @param fournisseurs - Liste des fournisseurs disponibles pour un produit
 * @param priorite     - 'cout' (prix le plus bas) ou 'delai' (livraison la plus rapide)
 * @returns            Le fournisseur optimal
 */
export function fournisseurOptimal(
  fournisseurs: Fournisseur[],
  priorite: PrioriteOptimisation
): Fournisseur | null {
  if (priorite === 'cout')  return meilleurPrix(fournisseurs)
  if (priorite === 'delai') return meilleurDelai(fournisseurs)
  return null
}

// ── Calculs commande ───────────────────────────────────────────────────────

/**
 * Calcule le sous-total d'une ligne de commande.
 *
 * @param ligne - Ligne de commande
 * @returns     quantite × prix_unitaire
 */
export function sousTotal(ligne: LigneCommande): number {
  return ligne.quantite * ligne.prix_unitaire
}

/**
 * Calcule le total général d'une commande.
 *
 * @param lignes - Tableau de lignes de commande
 * @returns      Somme de tous les sous-totaux
 */
export function totalCommande(lignes: LigneCommande[]): number {
  return lignes.reduce((sum, l) => sum + sousTotal(l), 0)
}

// ── Divers ─────────────────────────────────────────────────────────────────

/** Génère un ID unique côté client (pour les lignes de commande non persistées). */
export function genId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

/** Retourne true si la valeur est un nombre fini positif. */
export function isPositiveNumber(val: unknown): val is number {
  return typeof val === 'number' && isFinite(val) && val > 0
}
