/**
 * @file server/controllers/produitController.ts
 * Contrôleur HTTP pour les routes /api/produits.
 *
 * Responsabilités :
 *   - Valider les paramètres de requête (Zod)
 *   - Déléguer la logique métier au modèle (produitModel)
 *   - Formater les réponses HTTP standardisées (ApiResponse<T>)
 *
 * Séparation des responsabilités : aucune requête SQL dans ce fichier.
 */

import { Request, Response } from 'express'
import { z } from 'zod'
import * as ProduitModel from '../models/produitModel'
import * as FournisseurModel from '../models/fournisseurModel'
import type { ApiResponse, ProduitAvecFournisseurs } from '../../src/types'

// ── Schémas de validation Zod ─────────────────────────────────────────────

const CreateSchema = z.object({
  nom:       z.string().min(1).max(255),
  sku:       z.string().min(1).max(100),
  categorie: z.string().min(1).max(100).default('Divers'),
  stock:     z.number().int().min(0).default(0),
})

const UpdateSchema = CreateSchema.partial()

// ── Handlers ──────────────────────────────────────────────────────────────

/** GET /api/produits — Liste tous les produits avec leur meilleur fournisseur. */
export async function listerProduits(req: Request, res: Response): Promise<void> {
  const { q, categorie } = req.query

  let produits
  if (q && typeof q === 'string') {
    produits = await ProduitModel.search(q)
  } else if (categorie && typeof categorie === 'string') {
    produits = await ProduitModel.findByCategorie(categorie)
  } else {
    produits = await ProduitModel.findAll()
  }

  // Enrichir chaque produit avec son meilleur fournisseur
  const enrichis: ProduitAvecFournisseurs[] = await Promise.all(
    produits.map(async p => {
      const fournisseurs = await FournisseurModel.findByProduit(p.id)
      const meilleur_fournisseur = fournisseurs[0] ?? null // Trié prix ASC → premier = meilleur
      return { ...p, fournisseurs, meilleur_fournisseur }
    })
  )

  const body: ApiResponse<ProduitAvecFournisseurs[]> = { success: true, data: enrichis }
  res.json(body)
}

/** GET /api/produits/:id — Détail d'un produit + fournisseurs. */
export async function getProduit(req: Request, res: Response): Promise<void> {
  const id = parseInt(req.params.id ?? '')
  if (isNaN(id)) { res.status(400).json({ success: false, message: 'ID invalide' }); return }

  const produit = await ProduitModel.findById(id)
  if (!produit) { res.status(404).json({ success: false, message: 'Produit introuvable' }); return }

  const fournisseurs       = await FournisseurModel.findByProduit(id)
  const meilleur_fournisseur = fournisseurs[0] ?? null

  res.json({ success: true, data: { ...produit, fournisseurs, meilleur_fournisseur } })
}

/** POST /api/produits — Créer un nouveau produit. */
export async function creerProduit(req: Request, res: Response): Promise<void> {
  const parsed = CreateSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ success: false, message: parsed.error.message }); return
  }

  const id = await ProduitModel.create(parsed.data)
  const produit = await ProduitModel.findById(id)

  res.status(201).json({ success: true, data: produit, message: 'Produit créé.' })
}

/** PATCH /api/produits/:id — Mettre à jour partiellement un produit. */
export async function modifierProduit(req: Request, res: Response): Promise<void> {
  const id = parseInt(req.params.id ?? '')
  if (isNaN(id)) { res.status(400).json({ success: false, message: 'ID invalide' }); return }

  const parsed = UpdateSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ success: false, message: parsed.error.message }); return
  }

  const ok = await ProduitModel.update(id, parsed.data)
  if (!ok) { res.status(404).json({ success: false, message: 'Produit introuvable' }); return }

  const produit = await ProduitModel.findById(id)
  res.json({ success: true, data: produit, message: 'Produit modifié.' })
}

/** DELETE /api/produits/:id — Supprimer un produit (et fournisseurs via CASCADE). */
export async function supprimerProduit(req: Request, res: Response): Promise<void> {
  const id = parseInt(req.params.id ?? '')
  if (isNaN(id)) { res.status(400).json({ success: false, message: 'ID invalide' }); return }

  const ok = await ProduitModel.remove(id)
  if (!ok) { res.status(404).json({ success: false, message: 'Produit introuvable' }); return }

  res.json({ success: true, data: null, message: 'Produit supprimé.' })
}
