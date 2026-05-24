/**
 * @file src/hooks/useProduits.ts
 * Hook React pour la gestion du catalogue produits.
 *
 * Encapsule : chargement, recherche, création, modification, suppression.
 * Les composants n'appellent jamais l'API directement — ils utilisent ce hook.
 */

import { useState, useEffect, useCallback } from 'react'
import { produitsApi, fournisseursApi } from '@/lib/api'
import type { ProduitAvecFournisseurs, ProduitCreate, FournisseurCreate } from '@/types'

interface UseProduits {
  produits:        ProduitAvecFournisseurs[]
  loading:         boolean
  error:           string | null
  /** Recharge la liste depuis l'API */
  reload:          () => Promise<void>
  /** Filtre local (recherche + catégorie) — déclenche un rechargement API */
  filtrer:         (q?: string, categorie?: string) => Promise<void>
  creer:           (data: ProduitCreate) => Promise<void>
  supprimer:       (id: number) => Promise<void>
  ajouterFournisseur: (data: FournisseurCreate) => Promise<void>
  supprimerFournisseur: (id: number, produitId: number) => Promise<void>
}

export function useProduits(): UseProduits {
  const [produits, setProduits] = useState<ProduitAvecFournisseurs[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)

  const charger = useCallback(async (q?: string, categorie?: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await produitsApi.lister({ q, categorie })
      setProduits(res.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur réseau')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { charger() }, [charger])

  const creer = useCallback(async (data: ProduitCreate) => {
    await produitsApi.creer(data)
    await charger()
  }, [charger])

  const supprimer = useCallback(async (id: number) => {
    await produitsApi.supprimer(id)
    setProduits(prev => prev.filter(p => p.id !== id))
  }, [])

  const ajouterFournisseur = useCallback(async (data: FournisseurCreate) => {
    await fournisseursApi.creer(data)
    await charger()
  }, [charger])

  const supprimerFournisseur = useCallback(async (id: number, produitId: number) => {
    await fournisseursApi.supprimer(id)
    // Mise à jour locale optimiste : retirer le fournisseur sans rechargement complet
    setProduits(prev => prev.map(p =>
      p.id === produitId
        ? { ...p, fournisseurs: p.fournisseurs.filter(f => f.id !== id) }
        : p
    ))
  }, [])

  return {
    produits,
    loading,
    error,
    reload:     charger,
    filtrer:    charger,
    creer,
    supprimer,
    ajouterFournisseur,
    supprimerFournisseur,
  }
}
