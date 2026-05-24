/**
 * @file server/controllers/excelController.ts
 * Contrôleur pour les routes Import/Export Excel.
 *
 * - POST /api/excel/import  : reçoit un fichier via multer, délègue à excelService
 * - GET  /api/excel/export  : génère et renvoie le fichier Excel en téléchargement
 * - GET  /api/excel/operations : historique des opérations
 */

import { Request, Response } from 'express'
import path from 'path'
import { exporterExcel, importerExcel } from '../services/excelService'
import { query, execute } from '../db/connection'
import type { OperationFichier } from '../../src/types'

// ── Export ─────────────────────────────────────────────────────────────────

/** GET /api/excel/export — Génère et télécharge le fichier Excel complet. */
export async function exportHandler(req: Request, res: Response): Promise<void> {
  // Enregistrer l'opération en base
  const nomFichier = `procureflow_export_${new Date().toISOString().split('T')[0]}.xlsx`
  const { insertId } = await execute(
    `INSERT INTO operations_fichier (type, nom_fichier, statut) VALUES (?, ?, ?)`,
    ['Export', nomFichier, 'En cours']
  )

  try {
    const buffer = await exporterExcel()

    // Mettre à jour le statut en base
    await execute(
      `UPDATE operations_fichier SET statut = ? WHERE id = ?`,
      ['Terminé', insertId]
    )

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename="${nomFichier}"`)
    res.send(buffer)
  } catch (err) {
    await execute(
      `UPDATE operations_fichier SET statut = ?, message_erreur = ? WHERE id = ?`,
      ['Erreur', String(err), insertId]
    )
    res.status(500).json({ success: false, message: 'Erreur lors de la génération du fichier.' })
  }
}

// ── Import ─────────────────────────────────────────────────────────────────

/** POST /api/excel/import — Importe un fichier Excel uploadé. */
export async function importHandler(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'Aucun fichier fourni.' }); return
  }

  const nomFichier = req.file.originalname
  const filePath   = req.file.path

  const { insertId } = await execute(
    `INSERT INTO operations_fichier (type, nom_fichier, statut) VALUES (?, ?, ?)`,
    ['Import', nomFichier, 'En cours']
  )

  try {
    const resultat = await importerExcel(filePath)
    const total    = resultat.produits_importes + resultat.fournisseurs_importes

    await execute(
      `UPDATE operations_fichier SET statut = ?, nb_lignes = ? WHERE id = ?`,
      [resultat.erreurs.length > 0 ? 'Terminé' : 'Terminé', total, insertId]
    )

    res.json({ success: true, data: resultat, message: `Import terminé : ${total} lignes importées.` })
  } catch (err) {
    await execute(
      `UPDATE operations_fichier SET statut = ?, message_erreur = ? WHERE id = ?`,
      ['Erreur', String(err), insertId]
    )
    res.status(500).json({ success: false, message: 'Erreur lors de l\'import.' })
  }
}

// ── Historique ─────────────────────────────────────────────────────────────

/** GET /api/excel/operations — Liste les 20 dernières opérations. */
export async function listerOperations(req: Request, res: Response): Promise<void> {
  const rows = await query<OperationFichier>(
    `SELECT id, type, nom_fichier, statut, nb_lignes, message_erreur, date
       FROM operations_fichier
      ORDER BY date DESC
      LIMIT 20`
  )
  res.json({ success: true, data: rows })
}
