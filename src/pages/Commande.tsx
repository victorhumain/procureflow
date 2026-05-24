/**
 * @file src/pages/Commande.tsx
 * Page Nouvelle Commande.
 *
 * Utilise useCommande pour la logique métier et useProduits pour la liste des produits.
 * L'algorithme d'optimisation est déclenché par le bouton "Optimiser".
 */

import React from 'react'
import { useCommande }  from '@/hooks/useCommande'
import { useProduits }  from '@/hooks/useProduits'
import { Button, Card, Spinner, useToast, Toast } from '@/components/ui'
import { formatPrix }   from '@/lib/utils'
import type { LigneCommande } from '@/types'

export function Commande() {
  const { produits, loading } = useProduits()
  const cmd = useCommande()
  const { toast, show } = useToast()

  const handleOptimiser = () => {
    if (cmd.lignes.length === 0) { show('Ajoutez au moins une ligne.', 'info'); return }
    cmd.optimiser(produits)
    show('Optimisation appliquée.')
  }

  const handleValider = () => {
    if (!cmd.aDesLignesValides) { show('Ajoutez au moins un produit valide.', 'info'); return }
    cmd.reinitialiser()
    show('Commande validée avec succès.')
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-[22px] font-semibold text-txt-main dark:text-dk-act">Nouvelle Commande</h2>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => show('Brouillon enregistré.', 'info')}>
            Enregistrer le brouillon
          </Button>
          <Button icon="auto_fix_high" onClick={handleOptimiser} disabled={loading}>
            Optimiser
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner /></div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Lignes de commande */}
          <div className="col-span-8 space-y-5">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-brd dark:border-dk-brd">
                <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act">Articles</h3>
                <button
                  onClick={cmd.ajouterLigne}
                  className="text-act dark:text-dk-act text-[13px] hover:underline flex items-center gap-1"
                >
                  <span className="mi text-[16px]">add</span> Ajouter un produit
                </button>
              </div>

              {cmd.lignes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 gap-3 text-txt-muted dark:text-dk-muted">
                  <span className="mi" style={{ fontSize: 40, opacity: 0.3 }}>receipt_long</span>
                  <p className="text-[13px]">Aucun article. Cliquez sur « Ajouter un produit ».</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-dk-bg">
                    <tr>
                      <th className="text-left px-6 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted">Produit</th>
                      <th className="text-center px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted w-28">Quantité</th>
                      <th className="text-right px-6 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted">Prix unit.</th>
                      <th className="text-right px-6 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted">Sous-total</th>
                      <th className="w-12 px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brd dark:divide-dk-brd">
                    {cmd.lignes.map(ligne => (
                      <LigneRow
                        key={ligne.id}
                        ligne={ligne}
                        produits={produits}
                        onSelectProduit={p => cmd.selectionnerProduit(ligne.id, p)}
                        onChangeQte={q => cmd.mettreAJourQte(ligne.id, q)}
                        onDelete={() => cmd.supprimerLigne(ligne.id)}
                      />
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            {/* Priorité */}
            <Card className="p-6">
              <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act mb-3">Priorité d'optimisation</h3>
              <div className="flex gap-5">
                {[
                  { value: 'cout',  label: 'Coût minimum' },
                  { value: 'delai', label: 'Délai le plus court' },
                ].map(opt => (
                  <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="priorite"
                      value={opt.value}
                      checked={cmd.priorite === opt.value}
                      onChange={() => cmd.setPriorite(opt.value as 'cout' | 'delai')}
                      className="accent-act dark:accent-dk-act"
                    />
                    <span className="text-[13px]">{opt.label}</span>
                  </label>
                ))}
              </div>
            </Card>
          </div>

          {/* Récapitulatif */}
          <div className="col-span-4 space-y-5">
            <Card className="p-6">
              <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act mb-5">Récapitulatif</h3>
              <div className="space-y-3 text-[13px]">
                <div className="flex justify-between text-txt-muted dark:text-dk-muted">
                  <span>Sous-total ({cmd.recapitulatif.nb_lignes} article{cmd.recapitulatif.nb_lignes > 1 ? 's' : ''})</span>
                  <span className="tabular-nums">{formatPrix(cmd.recapitulatif.sous_total)}</span>
                </div>
                <div className="flex justify-between text-txt-muted dark:text-dk-muted">
                  <span>Livraison estimée</span>
                  <span>—</span>
                </div>
                <div className="pt-3 border-t border-brd dark:border-dk-brd flex justify-between items-baseline">
                  <span className="font-semibold text-[14px]">Total</span>
                  <span className="tabular-nums text-[18px] font-bold text-act dark:text-dk-act">
                    {formatPrix(cmd.recapitulatif.total)}
                  </span>
                </div>
              </div>
              <Button className="w-full mt-6" onClick={handleValider} disabled={!cmd.aDesLignesValides}>
                Valider la commande
              </Button>
            </Card>

            {/* Résultats optimisation */}
            <Card className="p-6">
              <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act mb-3">
                Résultats d'optimisation
              </h3>
              {cmd.lignes.some(l => l.fournisseur_suggere) ? (
                <div className="space-y-3">
                  {cmd.lignes
                    .filter(l => l.fournisseur_suggere && l.produit_id)
                    .map(l => (
                      <div key={l.id} className="pb-2 border-b border-brd dark:border-dk-brd last:border-0">
                        <p className="text-[13px] font-medium text-txt-body dark:text-dk-txt truncate">{l.produit_nom}</p>
                        <p className="text-[12px] text-txt-muted dark:text-dk-muted mt-0.5">
                          → <span className="text-act dark:text-dk-act">{l.fournisseur_suggere!.nom}</span>
                          {' '}— {formatPrix(Number(l.fournisseur_suggere!.prix_unitaire))}/u
                          {l.fournisseur_suggere!.delai_livraison && ` · ${l.fournisseur_suggere!.delai_livraison}`}
                        </p>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-[13px] text-txt-muted dark:text-dk-muted">
                  Cliquez sur « Optimiser » pour voir les fournisseurs suggérés.
                </p>
              )}
            </Card>
          </div>
        </div>
      )}
      <Toast {...toast} />
    </div>
  )
}

// ── Sous-composant : ligne de commande ─────────────────────────────────────

function LigneRow({ ligne, produits, onSelectProduit, onChangeQte, onDelete }: {
  ligne:           LigneCommande
  produits:        ReturnType<typeof useProduits>['produits']
  onSelectProduit: (p: ReturnType<typeof useProduits>['produits'][0]) => void
  onChangeQte:     (q: number) => void
  onDelete:        () => void
}) {
  return (
    <tr className="text-[13px]">
      <td className="px-6 py-3">
        <select
          value={ligne.produit_id ?? ''}
          onChange={e => {
            const p = produits.find(p => p.id === parseInt(e.target.value))
            if (p) onSelectProduit(p)
          }}
          className="border border-brd dark:border-dk-brd rounded px-2 py-1.5 text-[13px] bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt w-full focus:outline-none focus:border-act dark:focus:border-dk-act"
        >
          <option value="">— Sélectionner —</option>
          {produits.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
        </select>
      </td>
      <td className="px-4 py-3 text-center">
        <input
          type="number"
          min={1}
          value={ligne.quantite}
          onChange={e => onChangeQte(parseInt(e.target.value) || 1)}
          className="w-20 text-center border border-brd dark:border-dk-brd rounded px-2 py-1.5 text-[13px] bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt focus:outline-none focus:border-act"
        />
      </td>
      <td className="px-6 py-3 text-right tabular-nums text-txt-muted dark:text-dk-muted">
        {ligne.prix_unitaire ? formatPrix(ligne.prix_unitaire) : '—'}
      </td>
      <td className="px-6 py-3 text-right tabular-nums font-semibold">
        {ligne.sous_total ? formatPrix(ligne.sous_total) : '—'}
      </td>
      <td className="px-4 py-3">
        <button onClick={onDelete} className="text-txt-muted hover:text-red-500 dark:text-dk-muted dark:hover:text-red-400 transition-colors">
          <span className="mi text-[18px]">delete</span>
        </button>
      </td>
    </tr>
  )
}
