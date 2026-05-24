/**
 * @file src/components/layout/Header.tsx
 * Barre de titre fixe en haut du contenu principal.
 * Affiche le titre de la page courante et le toggle de mode sombre.
 */

import React from 'react'

interface HeaderProps {
  title:      string
  darkMode:   boolean
  onToggleDark: () => void
}

export function Header({ title, darkMode, onToggleDark }: HeaderProps) {
  return (
    <header className="fixed top-0 right-0 left-[240px] h-14 bg-bg-card dark:bg-dk-card border-b border-brd dark:border-dk-brd flex items-center justify-between px-6 z-40">
      <span className="text-[15px] font-semibold text-txt-main dark:text-dk-act">{title}</span>

      <div className="flex items-center gap-3">
        {/* Toggle dark mode */}
        <button
          onClick={onToggleDark}
          title={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-dk-brd text-txt-muted dark:text-dk-muted transition-colors"
        >
          <span className="mi">{darkMode ? 'light_mode' : 'dark_mode'}</span>
        </button>

        <div className="w-px h-5 bg-brd dark:bg-dk-brd" />

        {/* Utilisateur */}
        <span className="text-[12px] text-txt-muted dark:text-dk-muted">Françoise D.</span>
        <div className="w-8 h-8 rounded-full bg-act dark:bg-dk-act flex items-center justify-center text-white text-[12px] font-bold select-none">
          FD
        </div>
      </div>
    </header>
  )
}
