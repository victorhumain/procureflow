/**
 * @file src/App.tsx
 * Composant racine de l'application ProcureFlow.
 *
 * Gère :
 *   - Le routage entre pages (état local — pas de react-router pour Electron)
 *   - Le mode sombre (classe CSS sur <html>)
 *   - La mise en page globale (Sidebar + Header + contenu)
 */

import React, { useState, useCallback, useEffect } from 'react'
import { Sidebar }     from '@/components/layout/Sidebar'
import { Header }      from '@/components/layout/Header'
import { Dashboard }   from '@/pages/Dashboard'
import { Catalogue }   from '@/pages/Catalogue'
import { Commande }    from '@/pages/Commande'
import { ImportExport } from '@/pages/ImportExport'
import type { PageId } from '@/types'

// Paramètres Lazy — importés de manière simple pour garder le bundle léger
function Parametres({ onToggleDark, darkMode }: { onToggleDark: () => void; darkMode: boolean }) {
  return (
    <div className="max-w-lg space-y-5">
      <h2 className="text-[22px] font-semibold text-txt-main dark:text-dk-act mb-6">Paramètres</h2>

      <div className="bg-bg-card dark:bg-dk-card border border-brd dark:border-dk-brd rounded p-6">
        <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act mb-4">Apparence</h3>
        <div className="flex items-center justify-between">
          <span className="text-[13px]">Mode sombre</span>
          <button
            onClick={onToggleDark}
            className={`w-11 h-6 rounded-full border-2 relative transition-colors duration-200
              ${darkMode ? 'bg-act dark:bg-dk-act border-act dark:border-dk-act' : 'bg-slate-200 border-brd'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${darkMode ? 'translate-x-5' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-bg-card dark:bg-dk-card border border-brd dark:border-dk-brd rounded p-6">
        <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act mb-4">Connexion base de données MySQL</h3>
        <p className="text-[12px] text-txt-muted dark:text-dk-muted mb-4">Paramètres du serveur Express local (port 3001).</p>
        <div className="space-y-3">
          {[
            { label: 'Hôte',     placeholder: 'localhost'        },
            { label: 'Base',     placeholder: 'procureflow_db'   },
            { label: 'Port',     placeholder: '3306'             },
            { label: 'Utilisateur', placeholder: 'root'          },
          ].map(f => (
            <div key={f.label}>
              <label className="block text-[11px] font-medium uppercase text-txt-muted dark:text-dk-muted mb-1">{f.label}</label>
              <input
                type="text"
                placeholder={f.placeholder}
                defaultValue={f.placeholder}
                className="border border-brd dark:border-dk-brd rounded px-3 py-2 text-[13px] bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt w-full focus:outline-none focus:border-act"
              />
            </div>
          ))}
        </div>
        <button className="mt-4 flex items-center gap-1 text-act dark:text-dk-act text-[13px] hover:underline">
          <span className="mi text-[16px]">bolt</span> Tester la connexion
        </button>
      </div>

      <div className="bg-bg-card dark:bg-dk-card border border-brd dark:border-dk-brd rounded p-6">
        <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act mb-4">À propos</h3>
        <p className="text-[13px] text-txt-muted dark:text-dk-muted">ProcureFlow v1.0.0 — Gestion et comparaison de tarifs fournisseurs.</p>
        <p className="text-[13px] text-txt-muted dark:text-dk-muted mt-1">Stack : React · TypeScript · Tailwind CSS · Electron · MySQL · Express</p>
      </div>
    </div>
  )
}

// ── Titres des pages ───────────────────────────────────────────────────────
const PAGE_TITLES: Record<PageId, string> = {
  dashboard:  'Tableau de bord',
  catalogue:  'Catalogue Produits',
  commande:   'Nouvelle Commande',
  import:     'Import / Export',
  parametres: 'Paramètres',
}

// ── Composant racine ───────────────────────────────────────────────────────

export default function App() {
  const [page,     setPage]     = useState<PageId>('dashboard')
  const [darkMode, setDarkMode] = useState(false)

  // Appliquer la classe dark sur <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  const toggleDark = useCallback(() => setDarkMode(prev => !prev), [])
  const navigate   = useCallback((p: PageId) => setPage(p), [])

  return (
    <div className="flex min-h-screen bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt">
      <Sidebar page={page} onNavigate={navigate} />

      <div className="flex-1 ml-[240px] flex flex-col min-h-screen">
        <Header
          title={PAGE_TITLES[page]}
          darkMode={darkMode}
          onToggleDark={toggleDark}
        />

        <main className="mt-14 p-8 flex-1">
          {page === 'dashboard'  && <Dashboard   onNavigate={navigate} />}
          {page === 'catalogue'  && <Catalogue   />}
          {page === 'commande'   && <Commande    />}
          {page === 'import'     && <ImportExport />}
          {page === 'parametres' && <Parametres  onToggleDark={toggleDark} darkMode={darkMode} />}
        </main>
      </div>
    </div>
  )
}
