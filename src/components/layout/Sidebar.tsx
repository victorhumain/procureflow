/**
 * @file src/components/layout/Sidebar.tsx
 * Barre de navigation latérale fixe.
 * Reçoit la page active et un callback de navigation — aucune logique métier.
 */

import React from 'react'
import type { PageId } from '@/types'

interface NavItem {
  id:    PageId
  label: string
  icon:  string
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard',  label: 'Tableau de bord', icon: 'dashboard'       },
  { id: 'catalogue',  label: 'Catalogue',        icon: 'inventory_2'     },
  { id: 'commande',   label: 'Commandes',        icon: 'receipt_long'    },
  { id: 'import',     label: 'Import / Export',  icon: 'swap_vert'       },
]

const BOTTOM_ITEMS: NavItem[] = [
  { id: 'parametres', label: 'Paramètres', icon: 'settings' },
]

interface SidebarProps {
  page:       PageId
  onNavigate: (page: PageId) => void
}

export function Sidebar({ page, onNavigate }: SidebarProps) {
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[240px] bg-bg-card dark:bg-dk-card border-r border-brd dark:border-dk-brd flex flex-col z-50">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-brd dark:border-dk-brd">
        <div className="flex items-center gap-2">
          <span className="mi fill text-act dark:text-dk-act" style={{ fontSize: 28 }}>insights</span>
          <h1 className="text-[17px] font-bold text-act dark:text-dk-act tracking-tight">ProcureFlow</h1>
        </div>
        <p className="text-[11px] text-txt-muted dark:text-dk-muted mt-0.5">Gestion Fournisseurs</p>
      </div>

      {/* CTA Nouvelle Commande */}
      <div className="px-4 py-4">
        <button
          onClick={() => onNavigate('commande')}
          className="w-full flex items-center justify-center gap-2 bg-act dark:bg-dk-act text-white py-2.5 px-4 rounded text-[13px] font-semibold hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors"
        >
          <span className="mi text-[18px]">add_shopping_cart</span>
          Nouvelle Commande
        </button>
      </div>

      {/* Navigation principale */}
      <nav className="flex-1 px-2 space-y-0.5">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.id}
            item={item}
            active={page === item.id}
            onClick={() => onNavigate(item.id)}
          />
        ))}
      </nav>

      {/* Navigation bas */}
      <div className="border-t border-brd dark:border-dk-brd px-2 py-3 space-y-0.5">
        {BOTTOM_ITEMS.map(item => (
          <NavLink
            key={item.id}
            item={item}
            active={page === item.id}
            onClick={() => onNavigate(item.id)}
          />
        ))}
      </div>
    </aside>
  )
}

function NavLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded text-[13px] text-left transition-colors
        ${active
          ? 'border-l-[3px] border-act dark:border-dk-act bg-blue-50 dark:bg-blue-950 text-act dark:text-dk-act font-semibold pl-[13px]'
          : 'text-txt-muted dark:text-dk-muted hover:bg-slate-50 dark:hover:bg-dk-brd'
        }`}
    >
      <span className="mi text-[20px]">{item.icon}</span>
      <span>{item.label}</span>
    </button>
  )
}
