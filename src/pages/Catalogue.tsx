/**
 * @file src/pages/Catalogue.tsx
 * Page Catalogue Produits.
 *
 * Fonctionnalités :
 *   - Tableau interactif de tous les produits avec meilleur prix en badge vert
 *   - Clic sur une ligne → panneau fournisseurs avec comparaison automatique
 *   - Recherche et filtre par catégorie
 *   - Modales : Ajouter produit / Associer fournisseur
 */

import React, { useState } from 'react'
import { useProduits }  from '@/hooks/useProduits'
import { Badge, Button, Card, Input, Modal, Select, Spinner, Textarea, EmptyState, useToast, Toast } from '@/components/ui'
import { formatPrix }   from '@/lib/utils'
import type { ProduitAvecFournisseurs, ProduitCreate, FournisseurCreate } from '@/types'

export function Catalogue() {
  const { produits, loading, error, reload, filtrer, creer, supprimer, ajouterFournisseur, supprimerFournisseur } = useProduits()
  const { toast, show } = useToast()

  // ── État UI ──────────────────────────────────────────────────────────────
  const [recherche,      setRecherche]      = useState('')
  const [categorieFiltre,setCategorieFiltre] = useState('')
  const [produitExpand,  setProduitExpand]  = useState<ProduitAvecFournisseurs | null>(null)
  const [modalProduit,   setModalProduit]   = useState(false)
  const [modalFourn,     setModalFourn]     = useState(false)

  // ── Formulaires ──────────────────────────────────────────────────────────
  const [npForm, setNpForm] = useState<ProduitCreate>({ nom: '', sku: '', categorie: '', stock: 0 })
  const [nfForm, setNfForm] = useState<Omit<FournisseurCreate, 'produit_id'>>({
    nom: '', prix_unitaire: 0, frais_port: '', delai_livraison: '', minimum_commande: '', notes: '',
  })

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleRecherche = (val: string) => {
    setRecherche(val)
    filtrer(val || undefined, categorieFiltre || undefined)
  }

  const handleCategorie = (val: string) => {
    setCategorieFiltre(val)
    filtrer(recherche || undefined, val || undefined)
  }

  const toggleExpand = (produit: ProduitAvecFournisseurs) => {
    setProduitExpand(prev => prev?.id === produit.id ? null : produit)
  }

  const handleCreerProduit = async () => {
    if (!npForm.nom || !npForm.sku) return
    try {
      await creer({ ...npForm, categorie: npForm.categorie || 'Divers' })
      setModalProduit(false)
      setNpForm({ nom: '', sku: '', categorie: '', stock: 0 })
      show('Produit créé avec succès.')
    } catch (e) { show(String(e), 'error') }
  }

  const handleAjouterFourn = async () => {
    if (!produitExpand || !nfForm.nom || !nfForm.prix_unitaire) return
    try {
      await ajouterFournisseur({ ...nfForm, produit_id: produitExpand.id })
      // Rafraîchir le panneau avec les nouvelles données
      const updated = produits.find(p => p.id === produitExpand.id) ?? null
      setProduitExpand(updated)
      setModalFourn(false)
      setNfForm({ nom: '', prix_unitaire: 0, frais_port: '', delai_livraison: '', minimum_commande: '', notes: '' })
      show('Fournisseur associé.')
    } catch (e) { show(String(e), 'error') }
  }

  const handleSupprimer = async (id: number) => {
    if (!confirm('Supprimer ce produit et tous ses fournisseurs ?')) return
    try {
      await supprimer(id)
      if (produitExpand?.id === id) setProduitExpand(null)
      show('Produit supprimé.')
    } catch (e) { show(String(e), 'error') }
  }

  // ── Catégories disponibles (dédupliquées) ────────────────────────────────
  const categories = [...new Set(produits.map(p => p.categorie))].sort()

  return (
    <div>
      {/* Header page */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-[22px] font-semibold text-txt-main dark:text-dk-act">Catalogue Produits</h2>
        <Button icon="add" onClick={() => setModalProduit(true)}>Ajouter un produit</Button>
      </div>

      {/* Filtres */}
      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <span className="mi absolute left-3 top-1/2 -translate-y-1/2 text-txt-muted dark:text-dk-muted text-[18px]">search</span>
          <input
            type="text"
            placeholder="Rechercher un produit, SKU…"
            value={recherche}
            onChange={e => handleRecherche(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-brd dark:border-dk-brd rounded text-[13px] bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt focus:outline-none focus:border-act dark:focus:border-dk-act"
          />
        </div>
        <Select value={categorieFiltre} onChange={e => handleCategorie(e.target.value)}>
          <option value="">Toutes catégories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </Select>
        <button onClick={() => reload()} className="p-2 text-txt-muted hover:text-act dark:text-dk-muted dark:hover:text-dk-act transition-colors" title="Rafraîchir">
          <span className="mi">refresh</span>
        </button>
      </div>

      {/* Tableau */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : error ? (
          <div className="py-8 text-center text-red-500 text-[13px]">
            <p>{error}</p>
            <button onClick={() => reload()} className="mt-2 text-act dark:text-dk-act underline text-[12px]">Réessayer</button>
          </div>
        ) : produits.length === 0 ? (
          <EmptyState icon="inventory_2" message="Aucun produit dans le catalogue." action={<Button size="sm" onClick={() => setModalProduit(true)}>Ajouter un produit</Button>} />
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-dk-bg">
              <tr>
                {['Produit / SKU', 'Catégorie', 'Fournisseurs', 'Meilleur prix', ''].map(h => (
                  <th key={h} className={`px-6 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted ${h === 'Meilleur prix' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brd dark:divide-dk-brd">
              {produits.map(p => (
                <ProduitRow
                  key={p.id}
                  produit={p}
                  expanded={produitExpand?.id === p.id}
                  onClick={() => toggleExpand(p)}
                  onDelete={() => handleSupprimer(p.id)}
                />
              ))}
            </tbody>
          </table>
        )}
        <div className="px-6 py-3 border-t border-brd dark:border-dk-brd bg-slate-50 dark:bg-dk-bg">
          <span className="text-[12px] text-txt-muted dark:text-dk-muted">
            {produits.length} produit{produits.length > 1 ? 's' : ''} affiché{produits.length > 1 ? 's' : ''}
          </span>
        </div>
      </Card>

      {/* Panneau fournisseurs */}
      {produitExpand && (
        <Card className="mt-6">
          <div className="flex items-center justify-between px-6 py-4 border-b border-brd dark:border-dk-brd">
            <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act">
              Fournisseurs — {produitExpand.nom}
            </h3>
            <button onClick={() => setProduitExpand(null)} className="text-txt-muted hover:text-txt-body dark:text-dk-muted dark:hover:text-dk-txt">
              <span className="mi">close</span>
            </button>
          </div>
          <FournisseursTable
            produit={produits.find(p => p.id === produitExpand.id) ?? produitExpand}
            onSupprimerFourn={(fournId) => supprimerFournisseur(fournId, produitExpand.id).then(() => show('Fournisseur supprimé.'))}
          />
          <div className="px-6 py-4 border-t border-brd dark:border-dk-brd">
            <button
              onClick={() => setModalFourn(true)}
              className="text-act dark:text-dk-act text-[13px] hover:underline flex items-center gap-1"
            >
              <span className="mi text-[16px]">add</span> Associer un nouveau fournisseur
            </button>
          </div>
        </Card>
      )}

      {/* Modal Produit */}
      <Modal
        open={modalProduit}
        onClose={() => setModalProduit(false)}
        title="Ajouter un produit"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalProduit(false)}>Annuler</Button>
            <Button onClick={handleCreerProduit} disabled={!npForm.nom || !npForm.sku}>Enregistrer</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Nom du produit *" value={npForm.nom} onChange={e => setNpForm(f => ({ ...f, nom: e.target.value }))} placeholder="Ex. Boîte kraft 25×15×10 cm" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="SKU *" value={npForm.sku} onChange={e => setNpForm(f => ({ ...f, sku: e.target.value }))} placeholder="BK-001" />
            <Input label="Catégorie" value={npForm.categorie} onChange={e => setNpForm(f => ({ ...f, categorie: e.target.value }))} placeholder="Emballage" />
          </div>
          <Input label="Stock initial" type="number" min={0} value={npForm.stock} onChange={e => setNpForm(f => ({ ...f, stock: parseInt(e.target.value) || 0 }))} />
        </div>
      </Modal>

      {/* Modal Fournisseur */}
      <Modal
        open={modalFourn}
        onClose={() => setModalFourn(false)}
        title="Associer un fournisseur"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalFourn(false)}>Annuler</Button>
            <Button onClick={handleAjouterFourn} disabled={!nfForm.nom || !nfForm.prix_unitaire}>Enregistrer</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Nom du fournisseur *" value={nfForm.nom} onChange={e => setNfForm(f => ({ ...f, nom: e.target.value }))} placeholder="Fournisseur SAS" />
            <Input label="Prix unitaire (€) *" type="number" step="0.01" min={0} value={nfForm.prix_unitaire || ''} onChange={e => setNfForm(f => ({ ...f, prix_unitaire: parseFloat(e.target.value) || 0 }))} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Frais de port" value={nfForm.frais_port} onChange={e => setNfForm(f => ({ ...f, frais_port: e.target.value }))} placeholder="Gratuit" />
            <Input label="Délai livraison" value={nfForm.delai_livraison} onChange={e => setNfForm(f => ({ ...f, delai_livraison: e.target.value }))} placeholder="3-5 j." />
            <Input label="Min. commande" value={nfForm.minimum_commande} onChange={e => setNfForm(f => ({ ...f, minimum_commande: e.target.value }))} placeholder="50 u." />
          </div>
          <Textarea label="Notes" value={nfForm.notes} onChange={e => setNfForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Informations complémentaires…" />
        </div>
      </Modal>

      <Toast {...toast} />
    </div>
  )
}

// ── Sous-composants ────────────────────────────────────────────────────────

function ProduitRow({ produit, expanded, onClick, onDelete }: {
  produit:  ProduitAvecFournisseurs
  expanded: boolean
  onClick:  () => void
  onDelete: () => void
}) {
  const { meilleur_fournisseur: best, fournisseurs } = produit
  return (
    <tr
      className={`hover:bg-slate-50 dark:hover:bg-dk-brd transition-colors cursor-pointer text-[13px] ${expanded ? 'bg-blue-50 dark:bg-blue-950/30' : ''}`}
      onClick={onClick}
    >
      <td className="px-6 py-4">
        <span className="text-act dark:text-dk-act font-medium hover:underline">{produit.nom}</span>
        <div className="text-[11px] text-txt-muted dark:text-dk-muted">{produit.sku}</div>
      </td>
      <td className="px-6 py-4 text-txt-muted dark:text-dk-muted">{produit.categorie}</td>
      <td className="px-6 py-4">
        <span className="text-txt-muted dark:text-dk-muted">{fournisseurs.length} fournisseur{fournisseurs.length > 1 ? 's' : ''}</span>
        {produit.stock < 20 && <Badge variant="red" className="ml-2">Stock bas</Badge>}
      </td>
      <td className="px-6 py-4 text-right">
        {best
          ? <Badge variant="green" icon="check_circle">{formatPrix(Number(best.prix_unitaire))}</Badge>
          : <span className="text-txt-muted dark:text-dk-muted">—</span>}
      </td>
      <td className="px-4 py-4 text-right">
        <button onClick={e => { e.stopPropagation(); onDelete() }} className="text-txt-muted hover:text-red-500 dark:text-dk-muted dark:hover:text-red-400 transition-colors">
          <span className="mi text-[18px]">delete</span>
        </button>
      </td>
    </tr>
  )
}

function FournisseursTable({ produit, onSupprimerFourn }: {
  produit:          ProduitAvecFournisseurs
  onSupprimerFourn: (id: number) => void
}) {
  if (produit.fournisseurs.length === 0) {
    return <EmptyState icon="business" message="Aucun fournisseur associé à ce produit." />
  }
  const prixMin = Math.min(...produit.fournisseurs.map(f => Number(f.prix_unitaire)))

  return (
    <table className="w-full">
      <thead className="bg-slate-50 dark:bg-dk-bg">
        <tr>
          {['Fournisseur', 'Prix unitaire', 'Frais de port', 'Délai livraison', 'Min. commande', 'Notes', 'Statut', ''].map(h => (
            <th key={h} className={`px-6 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted ${h === 'Prix unitaire' ? 'text-right' : 'text-left'}`}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-brd dark:divide-dk-brd">
        {produit.fournisseurs.map(f => {
          const isBest = Number(f.prix_unitaire) === prixMin
          return (
            <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-dk-brd transition-colors text-[13px]">
              <td className="px-6 py-4 font-medium">{f.nom}</td>
              <td className={`px-6 py-4 text-right font-semibold tabular-nums ${isBest ? 'text-green-700 dark:text-green-400' : ''}`}>
                {formatPrix(Number(f.prix_unitaire))}
              </td>
              <td className="px-6 py-4 text-txt-muted dark:text-dk-muted">{f.frais_port || '—'}</td>
              <td className="px-6 py-4 text-txt-muted dark:text-dk-muted">{f.delai_livraison || '—'}</td>
              <td className="px-6 py-4 text-txt-muted dark:text-dk-muted">{f.minimum_commande || '—'}</td>
              <td className="px-6 py-4 text-txt-muted dark:text-dk-muted text-[12px] max-w-[160px] truncate">{f.notes || '—'}</td>
              <td className="px-6 py-4">
                {isBest
                  ? <Badge variant="green" icon="star">Meilleur prix</Badge>
                  : <Badge variant="gray">—</Badge>}
              </td>
              <td className="px-4 py-4">
                <button onClick={() => onSupprimerFourn(f.id)} className="text-txt-muted hover:text-red-500 dark:text-dk-muted dark:hover:text-red-400">
                  <span className="mi text-[18px]">delete</span>
                </button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
