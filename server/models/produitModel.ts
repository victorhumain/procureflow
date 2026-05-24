/**
 * @file server/models/produitModel.ts
 * Couche d'accès aux données pour l'entité Produit.
 *
 * Principe : ce fichier est la SEULE source d'interaction avec la table `produits`.
 * Toutes les requêtes utilisent des prepared statements (paramètres `?`).
 *
 * @see Fournisseur → fournisseurModel.ts
 */

import { query, execute } from '../db/connection'
import type { Produit, ProduitCreate, ProduitUpdate } from '../../src/types'

// ── READ ───────────────────────────────────────────────────────────────────

/**
 * Retourne tous les produits, triés par nom.
 */
export async function findAll(): Promise<Produit[]> {
  return query<Produit>(
    `SELECT id, nom, sku, categorie, stock, cree_le, modifie_le
       FROM produits
      ORDER BY nom ASC`
  )
}

/**
 * Retourne un produit par son identifiant.
 *
 * @param id - Identifiant MySQL du produit
 * @returns  Le produit trouvé, ou null si inexistant
 */
export async function findById(id: number): Promise<Produit | null> {
  const rows = await query<Produit>(
    `SELECT id, nom, sku, categorie, stock, cree_le, modifie_le
       FROM produits
      WHERE id = ?`,
    [id]
  )
  return rows[0] ?? null
}

/**
 * Cherche des produits par terme (nom ou SKU, insensible à la casse).
 *
 * @param terme - Texte de recherche (min. 1 caractère)
 */
export async function search(terme: string): Promise<Produit[]> {
  const pattern = `%${terme}%`
  return query<Produit>(
    `SELECT id, nom, sku, categorie, stock, cree_le, modifie_le
       FROM produits
      WHERE nom LIKE ? OR sku LIKE ?
      ORDER BY nom ASC`,
    [pattern, pattern]
  )
}

/**
 * Filtre les produits par catégorie.
 *
 * @param categorie - Nom exact de la catégorie
 */
export async function findByCategorie(categorie: string): Promise<Produit[]> {
  return query<Produit>(
    `SELECT id, nom, sku, categorie, stock, cree_le, modifie_le
       FROM produits
      WHERE categorie = ?
      ORDER BY nom ASC`,
    [categorie]
  )
}


/**
 * Crée un nouveau produit.
 *
 * @param data - Champs du produit (sans id, sans timestamps)
 * @returns    Identifiant MySQL du produit créé
 */
export async function create(data: ProduitCreate): Promise<number> {
  const result = await execute(
    `INSERT INTO produits (nom, sku, categorie, stock)
     VALUES (?, ?, ?, ?)`,
    [data.nom, data.sku, data.categorie, data.stock]
  )
  return result.insertId
}

/**
 * Met à jour les champs fournis d'un produit existant.
 *
 * @param id   - Identifiant du produit à modifier
 * @param data - Champs à mettre à jour (mise à jour partielle acceptée)
 * @returns    true si au moins une ligne modifiée, false sinon
 */
export async function update(id: number, data: ProduitUpdate): Promise<boolean> {
  const fields: string[] = []
  const values: unknown[] = []

  if (data.nom        !== undefined) { fields.push('nom = ?');        values.push(data.nom) }
  if (data.sku        !== undefined) { fields.push('sku = ?');        values.push(data.sku) }
  if (data.categorie  !== undefined) { fields.push('categorie = ?');  values.push(data.categorie) }
  if (data.stock      !== undefined) { fields.push('stock = ?');      values.push(data.stock) }

  if (fields.length === 0) return false

  values.push(id)
  const result = await execute(
    `UPDATE produits SET ${fields.join(', ')} WHERE id = ?`,
    values
  )
  return result.affectedRows > 0
}

/**
 * Supprime un produit et tous ses fournisseurs associés (CASCADE via FK).
 *
 * @param id - Identifiant du produit
 * @returns  true si supprimé, false si introuvable
 */
export async function remove(id: number): Promise<boolean> {
  const result = await execute(
    `DELETE FROM produits WHERE id = ?`,
    [id]
  )
  return result.affectedRows > 0
}
