/**
 * @file src/pages/Dashboard.tsx
 * Tableau de bord — KPIs et aperçu du catalogue.
 */

import React, { useEffect, useState } from 'react'
import { useProduits } from '@/hooks/useProduits'
import { Card, Spinner } from '@/components/ui'
import { formatPrix }   from '@/lib/utils'
import type { PageId }  from '@/types'

interface DashboardProps {
  onNavigate: (page: PageId) => void
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { produits, loading } = useProduits()

  const nbFournisseurs = produits.reduce((s, p) => s + p.fournisseurs.length, 0)
  const nbCategories   = new Set(produits.map(p => p.categorie)).size

  return (
    <div>
      <h2 className="text-[22px] font-semibold text-txt-main dark:text-dk-act mb-6">Tableau de bord</h2>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-5 mb-8">
        {[
          { label: 'Produits actifs',      value: produits.length, sub: 'dans le catalogue',  icon: 'inventory_2'   },
          { label: 'Fournisseurs',          value: nbFournisseurs,  sub: 'référencés',         icon: 'business'      },
          { label: 'Catégories',            value: nbCategories,    sub: 'de produits',        icon: 'category'      },
          { label: 'Stock bas (< 20 u.)',   value: produits.filter(p => p.stock < 20).length, sub: 'à réapprovisionner', icon: 'warning' },
        ].map(kpi => (
          <Card key={kpi.label} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-txt-muted dark:text-dk-muted mb-2">{kpi.label}</p>
                {loading
                  ? <Spinner />
                  : <p className="text-[28px] font-bold tabular-nums text-txt-main dark:text-dk-act">{kpi.value}</p>}
                <p className="text-[12px] text-txt-muted dark:text-dk-muted mt-1">{kpi.sub}</p>
              </div>
              <span className="mi text-txt-muted dark:text-dk-muted opacity-40" style={{ fontSize: 28 }}>{kpi.icon}</span>
            </div>
          </Card>
        ))}
      </div>

      {/* Tableau derniers produits */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-brd dark:border-dk-brd">
          <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act">Produits récents</h3>
          <button onClick={() => onNavigate('catalogue')} className="text-[13px] text-act dark:text-dk-act hover:underline">
            Voir le catalogue →
          </button>
        </div>
        {loading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-dk-bg">
              <tr>
                {['Produit', 'Catégorie', 'Meilleur fournisseur', 'Meilleur prix'].map(h => (
                  <th key={h} className={`px-6 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted ${h === 'Meilleur prix' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brd dark:divide-dk-brd">
              {produits.slice(0, 8).map(p => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-dk-brd transition-colors text-[13px]">
                  <td className="px-6 py-4">
                    <button onClick={() => onNavigate('catalogue')} className="text-act dark:text-dk-act hover:underline font-medium text-left">
                      {p.nom}
                    </button>
                    <div className="text-[11px] text-txt-muted dark:text-dk-muted">{p.sku}</div>
                  </td>
                  <td className="px-6 py-4 text-txt-muted dark:text-dk-muted">{p.categorie}</td>
                  <td className="px-6 py-4">{p.meilleur_fournisseur?.nom ?? <span className="text-txt-muted dark:text-dk-muted">—</span>}</td>
                  <td className="px-6 py-4 text-right tabular-nums font-medium">
                    {p.meilleur_fournisseur
                      ? formatPrix(Number(p.meilleur_fournisseur.prix_unitaire))
                      : <span className="text-txt-muted dark:text-dk-muted">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
