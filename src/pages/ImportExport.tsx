/**
 * @file src/pages/ImportExport.tsx
 * Page Import / Export Excel.
 *
 * Interface volontairement ultra-simple :
 *   - Zone de drop pour importer un fichier
 *   - Bouton d'export direct
 *   - Historique des 20 dernières opérations
 */

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { excelApi }   from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Badge, Button, Card, Spinner, Toast, useToast } from '@/components/ui'
import type { OperationFichier } from '@/types'

export function ImportExport() {
  const { toast, show } = useToast()
  const [operations, setOperations]     = useState<OperationFichier[]>([])
  const [loadingOps, setLoadingOps]     = useState(true)
  const [importing,  setImporting]      = useState(false)
  const [exporting,  setExporting]      = useState(false)
  const [fichierSel, setFichierSel]     = useState<File | null>(null)
  const [dragging,   setDragging]       = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const chargerOps = useCallback(async () => {
    setLoadingOps(true)
    try {
      const res = await excelApi.operations()
      setOperations(res.data)
    } catch { /* ignore si API non dispo */ }
    finally { setLoadingOps(false) }
  }, [])

  useEffect(() => { chargerOps() }, [chargerOps])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) setFichierSel(file)
  }, [])

  const handleImport = async () => {
    if (!fichierSel) { show('Sélectionnez d\'abord un fichier.', 'info'); return }
    setImporting(true)
    try {
      const res = await excelApi.importer(fichierSel)
      const { produits_importes, fournisseurs_importes } = res.data
      show(`Import terminé : ${produits_importes} produits, ${fournisseurs_importes} fournisseurs.`)
      setFichierSel(null)
      await chargerOps()
    } catch (e) { show(String(e), 'error') }
    finally { setImporting(false) }
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await excelApi.exporter()
      show('Fichier Excel généré et téléchargé.')
      await chargerOps()
    } catch (e) { show(String(e), 'error') }
    finally { setExporting(false) }
  }

  return (
    <div>
      <h2 className="text-[22px] font-semibold text-txt-main dark:text-dk-act mb-6">Import / Export</h2>

      {/* Deux colonnes */}
      <div className="grid grid-cols-2 gap-6 max-w-3xl mb-8">

        {/* ── Import ── */}
        <Card className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="mi text-act dark:text-dk-act">upload_file</span>
            <h3 className="text-[15px] font-semibold text-txt-main dark:text-dk-act">Importer</h3>
          </div>
          <p className="text-[13px] text-txt-muted dark:text-dk-muted">
            Chargez un fichier Excel ou CSV pour importer ou restaurer vos données (Produits, Fournisseurs, Prix).
          </p>

          {/* Drop zone */}
          <div
            className={`border-2 border-dashed rounded p-8 flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-colors
              ${dragging
                ? 'border-act dark:border-dk-act bg-blue-50 dark:bg-blue-950/30'
                : 'border-brd dark:border-dk-brd hover:border-act dark:hover:border-dk-act'}`}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <span className="mi text-txt-muted dark:text-dk-muted" style={{ fontSize: 36 }}>cloud_upload</span>
            <div>
              <p className="text-[13px] font-medium">Cliquez ou glissez un fichier</p>
              <p className="text-[11px] text-txt-muted dark:text-dk-muted mt-0.5">.xlsx, .csv uniquement (max 10 Mo)</p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.csv"
              className="hidden"
              onChange={e => { if (e.target.files?.[0]) setFichierSel(e.target.files[0]) }}
            />
          </div>

          {/* Fichier sélectionné */}
          {fichierSel && (
            <div className="flex items-center gap-2 text-[12px] text-txt-muted dark:text-dk-muted">
              <span className="mi text-green-500 text-[16px]">check_circle</span>
              <span className="truncate">{fichierSel.name}</span>
              <button onClick={() => setFichierSel(null)} className="ml-auto text-txt-muted hover:text-red-500 flex-shrink-0">
                <span className="mi text-[14px]">close</span>
              </button>
            </div>
          )}

          <Button
            className="mt-auto"
            icon="publish"
            loading={importing}
            onClick={handleImport}
            disabled={!fichierSel}
          >
            Lancer l'importation
          </Button>
        </Card>

        {/* ── Export ── */}
        <Card className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="mi text-act dark:text-dk-act">download</span>
            <h3 className="text-[15px] font-semibold text-txt-main dark:text-dk-act">Exporter</h3>
          </div>
          <p className="text-[13px] text-txt-muted dark:text-dk-muted">
            Exportez l'intégralité de votre base dans un fichier Excel structuré (3 onglets).
          </p>

          <div className="flex-1 flex flex-col justify-center gap-3">
            {[
              { icon: 'table_view', label: 'Onglet Produits'      },
              { icon: 'business',   label: 'Onglet Fournisseurs'  },
              { icon: 'euro',       label: 'Onglet Prix comparés' },
            ].map(row => (
              <div key={row.label} className="flex items-center gap-2 text-[13px] text-txt-muted dark:text-dk-muted">
                <span className="mi text-[16px] text-act dark:text-dk-act">{row.icon}</span>
                {row.label}
              </div>
            ))}
          </div>

          <Button
            className="mt-auto"
            icon="download"
            loading={exporting}
            onClick={handleExport}
          >
            Exporter la base de données
          </Button>
        </Card>
      </div>

      {/* Historique */}
      <Card className="overflow-hidden max-w-3xl">
        <div className="px-6 py-4 border-b border-brd dark:border-dk-brd">
          <h3 className="text-[14px] font-semibold text-txt-main dark:text-dk-act">Opérations récentes</h3>
        </div>
        {loadingOps ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : operations.length === 0 ? (
          <p className="px-6 py-8 text-center text-[13px] text-txt-muted dark:text-dk-muted">Aucune opération enregistrée.</p>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-dk-bg">
              <tr>
                {['Date', 'Type', 'Fichier', 'Lignes', 'Statut'].map(h => (
                  <th key={h} className="text-left px-6 py-3 text-[11px] font-semibold uppercase tracking-wide text-txt-muted dark:text-dk-muted">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brd dark:divide-dk-brd text-[13px]">
              {operations.map(op => (
                <tr key={op.id} className="hover:bg-slate-50 dark:hover:bg-dk-brd transition-colors">
                  <td className="px-6 py-4 tabular-nums text-txt-muted dark:text-dk-muted">{formatDate(op.date)}</td>
                  <td className="px-6 py-4">{op.type}</td>
                  <td className="px-6 py-4 text-act dark:text-dk-act">{op.nom_fichier}</td>
                  <td className="px-6 py-4 text-txt-muted dark:text-dk-muted">{op.nb_lignes ?? '—'}</td>
                  <td className="px-6 py-4">
                    <Badge variant={op.statut === 'Terminé' ? 'green' : op.statut === 'Erreur' ? 'red' : 'yellow'}>
                      {op.statut}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Toast {...toast} />
    </div>
  )
}
