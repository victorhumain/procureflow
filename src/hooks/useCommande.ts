/**
 * @file src/hooks/useCommande.ts
 * Hook React pour la gestion d'une commande en cours.
 *
 * Encapsule : ajout/suppression de lignes, calcul des totaux,
 * et l'algorithme d'optimisation (sélection automatique du meilleur fournisseur).
 *
 * Les données de commande sont en mémoire (non persistées en DB pour l'instant).
 */

import { useState, useCallback, useMemo } from 'react'
import type { LigneCommande, ProduitAvecFournisseurs, PrioriteOptimisation, RecapitulatifCommande } from '@/types'
import { fournisseurOptimal, sousTotal, totalCommande, genId } from '@/lib/utils'

interface UseCommande {
  lignes:            LigneCommande[]
  priorite:          PrioriteOptimisation
  setPriorite:       (p: PrioriteOptimisation) => void
  recapitulatif:     RecapitulatifCommande
  ajouterLigne:      () => void
  supprimerLigne:    (id: string) => void
  /** Sélectionne un produit sur une ligne, recalcule le prix via le meilleur fournisseur. */
  selectionnerProduit: (ligneId: string, produit: ProduitAvecFournisseurs) => void
  mettreAJourQte:    (ligneId: string, quantite: number) => void
  /**
   * Applique l'algorithme d'optimisation à toutes les lignes :
   * affecte automatiquement le fournisseur optimal selon la priorité.
   *
   * Entrée  : lignes existantes + produits enrichis (fournisseurs disponibles)
   * Sortie  : lignes mises à jour avec fournisseur_suggere + prix recalculé
   */
  optimiser:         (produits: ProduitAvecFournisseurs[]) => void
  reinitialiser:     () => void
  aDesLignesValides: boolean
}

export function useCommande(): UseCommande {
  const [lignes,   setLignes]   = useState<LigneCommande[]>([])
  const [priorite, setPriorite] = useState<PrioriteOptimisation>('cout')

  // ── Recapitulatif calculé en temps réel ──────────────────────────────────
  const recapitulatif = useMemo<RecapitulatifCommande>(() => {
    const sous_total = totalCommande(lignes)
    return {
      sous_total,
      livraison_estimee: 0, // À calculer selon les frais fournisseur
      total:             sous_total,
      nb_lignes:         lignes.length,
    }
  }, [lignes])

  const aDesLignesValides = useMemo(
    () => lignes.some(l => l.produit_id !== null && l.quantite > 0),
    [lignes]
  )

  // ── Gestion des lignes ───────────────────────────────────────────────────

  const ajouterLigne = useCallback(() => {
    const nouvelleLigne: LigneCommande = {
      id:                 genId(),
      produit_id:         null,
      produit_nom:        '',
      quantite:           1,
      prix_unitaire:      0,
      fournisseur_suggere: null,
      sous_total:         0,
    }
    setLignes(prev => [...prev, nouvelleLigne])
  }, [])

  const supprimerLigne = useCallback((id: string) => {
    setLignes(prev => prev.filter(l => l.id !== id))
  }, [])

  const selectionnerProduit = useCallback(
    (ligneId: string, produit: ProduitAvecFournisseurs) => {
      setLignes(prev =>
        prev.map(l => {
          if (l.id !== ligneId) return l
          // Pré-affectation du meilleur fournisseur au moment de la sélection
          const bestFourn = produit.meilleur_fournisseur
          const prix      = bestFourn ? Number(bestFourn.prix_unitaire) : 0
          return {
            ...l,
            produit_id:          produit.id,
            produit_nom:         produit.nom,
            prix_unitaire:       prix,
            fournisseur_suggere: bestFourn,
            sous_total:          l.quantite * prix,
          }
        })
      )
    },
    []
  )

  const mettreAJourQte = useCallback((ligneId: string, quantite: number) => {
    const qte = Math.max(1, quantite)
    setLignes(prev =>
      prev.map(l =>
        l.id === ligneId
          ? { ...l, quantite: qte, sous_total: sousTotal({ ...l, quantite: qte }) }
          : l
      )
    )
  }, [])

  // ── Algorithme d'optimisation ────────────────────────────────────────────

  /**
   * Pour chaque ligne de commande :
   *   1. Retrouve le produit enrichi correspondant
   *   2. Sélectionne le fournisseur optimal selon la priorité (coût ou délai)
   *   3. Met à jour le prix unitaire et le sous-total de la ligne
   *
   * Entrée  : liste des ProduitAvecFournisseurs (déjà chargés par useProduits)
   * Sortie  : setLignes() avec fournisseur_suggere et prix recalculés
   */
  const optimiser = useCallback(
    (produits: ProduitAvecFournisseurs[]) => {
      setLignes(prev =>
        prev.map(ligne => {
          if (!ligne.produit_id) return ligne
          const produit = produits.find(p => p.id === ligne.produit_id)
          if (!produit) return ligne

          const optimal = fournisseurOptimal(produit.fournisseurs, priorite)
          if (!optimal) return ligne

          const prix = Number(optimal.prix_unitaire)
          return {
            ...ligne,
            prix_unitaire:       prix,
            fournisseur_suggere: optimal,
            sous_total:          ligne.quantite * prix,
          }
        })
      )
    },
    [priorite]
  )

  const reinitialiser = useCallback(() => setLignes([]), [])

  return {
    lignes,
    priorite,
    setPriorite,
    recapitulatif,
    ajouterLigne,
    supprimerLigne,
    selectionnerProduit,
    mettreAJourQte,
    optimiser,
    reinitialiser,
    aDesLignesValides,
  }
}
