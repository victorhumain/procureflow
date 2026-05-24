/**
 * @file server/models/fournisseurModel.ts
 * Couche d'accès aux données pour l'entité Fournisseur.
 *
 * Contient également l'algorithme de comparaison des prix :
 * pour chaque produit, le fournisseur au prix unitaire le plus bas
 * est automatiquement identifié (critère principal).
 *
 * @see Produit → produitModel.ts
 */

import { query, execute } from '../db/connection'
import type { Fournisseur, FournisseurCreate, FournisseurUpdate } from '../../src/types'

// ── READ ───────────────────────────────────────────────────────────────────

/**
 * Retourne tous les fournisseurs d'un produit, triés par prix croissant.
 * Le premier élément du tableau est donc automatiquement le "meilleur prix".
 *
 * @param produitId - Identifiant du produit parent
 */
export async function findByProduit(produitId: number): Promise<Fournisseur[]> {
  return query<Fournisseur>(
    `SELECT id, produit_id, nom, prix_unitaire, frais_port,
            delai_livraison, minimum_commande, notes, cree_le, modifie_le
       FROM fournisseurs
      WHERE produit_id = ?
      ORDER BY prix_unitaire ASC`,
    [produitId]
  )
}

/**
 * Retourne l'ensemble des fournisseurs de tous les produits.
 * Utilisé par le module Export Excel.
 */
export async function findAll(): Promise<Fournisseur[]> {
  return query<Fournisseur>(
    `SELECT id, produit_id, nom, prix_unitaire, frais_port,
            delai_livraison, minimum_commande, notes, cree_le, modifie_le
       FROM fournisseurs
      ORDER BY produit_id ASC, prix_unitaire ASC`
  )
}

/**
 * Retourne un fournisseur par son identifiant.
 *
 * @param id - Identifiant MySQL du fournisseur
 */
export async function findById(id: number): Promise<Fournisseur | null> {
  const rows = await query<Fournisseur>(
    `SELECT id, produit_id, nom, prix_unitaire, frais_port,
            delai_livraison, minimum_commande, notes, cree_le, modifie_le
       FROM fournisseurs
      WHERE id = ?`,
    [id]
  )
  return rows[0] ?? null
}

// ── ALGORITHME DE COMPARAISON DES PRIX ────────────────────────────────────

/**
 * Identifie le fournisseur au prix le plus bas pour un produit donné.
 *
 * Entrée  : produitId (number)
 * Sortie  : Fournisseur avec le prix_unitaire minimal, ou null si aucun
 *
 * La requête ORDER BY prix_unitaire ASC + LIMIT 1 garantit que MySQL
 * fait la sélection en base plutôt que de rapatrier tous les fournisseurs.
 *
 * @param produitId - Identifiant du produit
 * @returns         Le fournisseur le moins cher, ou null
 */
export async function findMeilleurPrix(produitId: number): Promise<Fournisseur | null> {
  const rows = await query<Fournisseur>(
    `SELECT id, produit_id, nom, prix_unitaire, frais_port,
            delai_livraison, minimum_commande, notes, cree_le, modifie_le
       FROM fournisseurs
      WHERE produit_id = ?
      ORDER BY prix_unitaire ASC
      LIMIT 1`,
    [produitId]
  )
  return rows[0] ?? null
}

/**
 * Identifie le fournisseur avec le délai de livraison le plus court.
 * Utilisé en mode "Priorité Délai" dans le module Commande.
 *
 * Entrée  : produitId (number)
 * Sortie  : Fournisseur avec le délai minimum (extraction du premier chiffre du champ texte)
 *
 * Note : le champ delai_livraison est un VARCHAR ("3-5 j.", "2 j.", etc.).
 * CAST(delai_livraison AS UNSIGNED) extrait le premier entier du texte.
 *
 * @param produitId - Identifiant du produit
 * @returns         Le fournisseur le plus rapide, ou null
 */
export async function findMeilleurDelai(produitId: number): Promise<Fournisseur | null> {
  const rows = await query<Fournisseur>(
    `SELECT id, produit_id, nom, prix_unitaire, frais_port,
            delai_livraison, minimum_commande, notes, cree_le, modifie_le
       FROM fournisseurs
      WHERE produit_id = ?
        AND delai_livraison != ''
      ORDER BY CAST(delai_livraison AS UNSIGNED) ASC
      LIMIT 1`,
    [produitId]
  )
  return rows[0] ?? null
}

// ── WRITE ──────────────────────────────────────────────────────────────────

/**
 * Associe un nouveau fournisseur à un produit existant.
 *
 * @param data - Champs du fournisseur (sans id, sans timestamps)
 * @returns    Identifiant MySQL du fournisseur créé
 */
export async function create(data: FournisseurCreate): Promise<number> {
  const result = await execute(
    `INSERT INTO fournisseurs
       (produit_id, nom, prix_unitaire, frais_port, delai_livraison, minimum_commande, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.produit_id,
      data.nom,
      data.prix_unitaire,
      data.frais_port,
      data.delai_livraison,
      data.minimum_commande,
      data.notes,
    ]
  )
  return result.insertId
}

/**
 * Met à jour les champs fournis d'un fournisseur.
 *
 * @param id   - Identifiant du fournisseur
 * @param data - Champs à modifier (mise à jour partielle acceptée)
 * @returns    true si modifié, false si introuvable
 */
export async function update(id: number, data: FournisseurUpdate): Promise<boolean> {
  const fields: string[] = []
  const values: unknown[] = []

  if (data.nom               !== undefined) { fields.push('nom = ?');               values.push(data.nom) }
  if (data.prix_unitaire     !== undefined) { fields.push('prix_unitaire = ?');     values.push(data.prix_unitaire) }
  if (data.frais_port        !== undefined) { fields.push('frais_port = ?');        values.push(data.frais_port) }
  if (data.delai_livraison   !== undefined) { fields.push('delai_livraison = ?');   values.push(data.delai_livraison) }
  if (data.minimum_commande  !== undefined) { fields.push('minimum_commande = ?');  values.push(data.minimum_commande) }
  if (data.notes             !== undefined) { fields.push('notes = ?');             values.push(data.notes) }

  if (fields.length === 0) return false

  values.push(id)
  const result = await execute(
    `UPDATE fournisseurs SET ${fields.join(', ')} WHERE id = ?`,
    values
  )
  return result.affectedRows > 0
}

/**
 * Supprime un fournisseur.
 *
 * @param id - Identifiant du fournisseur
 * @returns  true si supprimé, false si introuvable
 */
export async function remove(id: number): Promise<boolean> {
  const result = await execute(
    `DELETE FROM fournisseurs WHERE id = ?`,
    [id]
  )
  return result.affectedRows > 0
}
