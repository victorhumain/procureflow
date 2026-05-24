/**
 * @file server/services/excelService.ts
 * Service d'import et d'export Excel (format .xlsx).
 *
 * Export  : génère un fichier .xlsx avec 3 onglets structurés
 *           (Produits, Fournisseurs, Prix comparés) depuis la base MySQL.
 *
 * Import  : lit un fichier .xlsx ou .csv uploadé et importe les données
 *           dans MySQL (mécanisme de sauvegarde/restauration complète).
 *
 * Entrées  : fonctions du modèle (produitModel, fournisseurModel)
 * Sorties  : Buffer Excel (export) | { importés, erreurs } (import)
 *
 * Bibliothèque : exceljs (https://github.com/exceljs/exceljs)
 */

import ExcelJS from 'exceljs'
import * as ProduitModel from '../models/produitModel'
import * as FournisseurModel from '../models/fournisseurModel'
import type { Produit, Fournisseur, ProduitCreate, FournisseurCreate } from '../../src/types'

// ── Styles réutilisables ──────────────────────────────────────────────────

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1E3A8A' }, // Bleu Nuit (thème ProcureFlow)
}

const HEADER_FONT: Partial<ExcelJS.Font> = {
  bold: true,
  color: { argb: 'FFFFFFFF' },
  size: 11,
}

const BEST_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFD1FAE5' }, // Vert clair pour le meilleur prix
}

/** Applique les styles d'en-tête sur une ligne. */
function styleHeaderRow(row: ExcelJS.Row): void {
  row.eachCell(cell => {
    cell.fill = HEADER_FILL
    cell.font = HEADER_FONT
    cell.alignment = { vertical: 'middle', horizontal: 'center' }
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF2563EB' } },
    }
  })
  row.height = 20
}

// ── EXPORT ─────────────────────────────────────────────────────────────────

/**
 * Génère un fichier Excel (.xlsx) contenant 3 onglets :
 *   1. Produits   — liste complète du catalogue
 *   2. Fournisseurs — tous les fournisseurs avec leurs tarifs
 *   3. Prix comparés — vue synthétique produit × fournisseurs avec mise en valeur du meilleur prix
 *
 * @returns Buffer Excel prêt à être envoyé via HTTP ou écrit sur disque
 */
export async function exporterExcel(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'ProcureFlow'
  workbook.created = new Date()

  const produits    = await ProduitModel.findAll()
  const fournisseurs = await FournisseurModel.findAll()

  // ── Onglet 1 : Produits ──────────────────────────────────────────────────
  const wsProduits = workbook.addWorksheet('Produits', {
    views: [{ state: 'frozen', ySplit: 1 }],
  })
  wsProduits.columns = [
    { header: 'ID',         key: 'id',        width: 8  },
    { header: 'Nom',        key: 'nom',        width: 40 },
    { header: 'SKU',        key: 'sku',        width: 20 },
    { header: 'Catégorie',  key: 'categorie',  width: 20 },
    { header: 'Stock',      key: 'stock',      width: 10 },
    { header: 'Créé le',    key: 'cree_le',    width: 20 },
  ]
  styleHeaderRow(wsProduits.getRow(1))
  produits.forEach((p: Produit) => wsProduits.addRow(p))

  // ── Onglet 2 : Fournisseurs ──────────────────────────────────────────────
  const wsFourn = workbook.addWorksheet('Fournisseurs', {
    views: [{ state: 'frozen', ySplit: 1 }],
  })
  wsFourn.columns = [
    { header: 'ID',               key: 'id',               width: 8  },
    { header: 'Produit ID',       key: 'produit_id',       width: 12 },
    { header: 'Fournisseur',      key: 'nom',              width: 30 },
    { header: 'Prix unitaire (€)',key: 'prix_unitaire',    width: 18 },
    { header: 'Frais de port',    key: 'frais_port',       width: 20 },
    { header: 'Délai livraison',  key: 'delai_livraison',  width: 18 },
    { header: 'Minimum commande', key: 'minimum_commande', width: 18 },
    { header: 'Notes',            key: 'notes',            width: 40 },
  ]
  styleHeaderRow(wsFourn.getRow(1))
  fournisseurs.forEach((f: Fournisseur) => {
    const row = wsFourn.addRow(f)
    // Format numérique pour le prix unitaire
    row.getCell('prix_unitaire').numFmt = '#,##0.00 €'
  })

  // ── Onglet 3 : Prix comparés ─────────────────────────────────────────────
  const wsPrix = workbook.addWorksheet('Prix comparés', {
    views: [{ state: 'frozen', ySplit: 1 }],
  })
  wsPrix.columns = [
    { header: 'Produit',           key: 'produit_nom',    width: 40 },
    { header: 'SKU',               key: 'sku',            width: 20 },
    { header: 'Fournisseur',       key: 'fournisseur',    width: 30 },
    { header: 'Prix unitaire (€)', key: 'prix',           width: 18 },
    { header: 'Délai',             key: 'delai',          width: 16 },
    { header: 'Meilleur prix',     key: 'is_best',        width: 14 },
  ]
  styleHeaderRow(wsPrix.getRow(1))

  // Pour chaque produit, trouver le prix minimum parmi ses fournisseurs
  for (const produit of produits) {
    const fourn = fournisseurs.filter((f: Fournisseur) => f.produit_id === produit.id)
    if (fourn.length === 0) continue
    const prixMin = Math.min(...fourn.map((f: Fournisseur) => Number(f.prix_unitaire)))

    fourn.forEach((f: Fournisseur) => {
      const isBest = Number(f.prix_unitaire) === prixMin
      const row = wsPrix.addRow({
        produit_nom: produit.nom,
        sku:         produit.sku,
        fournisseur: f.nom,
        prix:        Number(f.prix_unitaire),
        delai:       f.delai_livraison,
        is_best:     isBest ? '✓ Meilleur prix' : '',
      })
      row.getCell('prix').numFmt = '#,##0.00 €'
      if (isBest) {
        // Mise en valeur visuelle du meilleur prix (fond vert)
        ;['produit_nom', 'sku', 'fournisseur', 'prix', 'delai', 'is_best'].forEach(key => {
          row.getCell(key).fill = BEST_FILL
        })
        row.getCell('is_best').font = { bold: true, color: { argb: 'FF166534' } }
      }
    })
  }

  return workbook.xlsx.writeBuffer() as Promise<Buffer>
}

// ── IMPORT ─────────────────────────────────────────────────────────────────

export interface ResultatImport {
  produits_importes:     number
  fournisseurs_importes: number
  erreurs:               string[]
}

/**
 * Importe un fichier Excel ou CSV dans la base de données.
 *
 * Structure attendue du fichier Excel :
 *   - Onglet "Produits"      : colonnes nom, sku, categorie, stock
 *   - Onglet "Fournisseurs"  : colonnes produit_id (ou sku), nom, prix_unitaire,
 *                              frais_port, delai_livraison, minimum_commande, notes
 *
 * @param filePath - Chemin absolu vers le fichier uploadé (temporaire)
 * @returns        Nombre de lignes importées et liste des erreurs éventuelles
 */
export async function importerExcel(filePath: string): Promise<ResultatImport> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(filePath)

  const erreurs: string[] = []
  let produits_importes     = 0
  let fournisseurs_importes = 0

  // ── Import des Produits ──────────────────────────────────────────────────
  const wsProduits = workbook.getWorksheet('Produits')
  if (wsProduits) {
    // Map SKU → ID pour la résolution des fournisseurs
    const skuToId = new Map<string, number>()

    wsProduits.eachRow((row, rowNum) => {
      if (rowNum === 1) return // Ignorer l'en-tête
      const nom       = String(row.getCell(2).value ?? '').trim()
      const sku       = String(row.getCell(3).value ?? '').trim()
      const categorie = String(row.getCell(4).value ?? 'Divers').trim()
      const stock     = Number(row.getCell(5).value ?? 0)

      if (!nom || !sku) {
        erreurs.push(`Ligne ${rowNum} (Produits) : nom et SKU obligatoires.`)
        return
      }

      // Exécution asynchrone gérée séquentiellement après eachRow
      skuToId.set(sku, 0) // Placeholder, résolu après insert
    })

    // Insérer les produits séquentiellement
    for (let rowNum = 2; rowNum <= (wsProduits.rowCount ?? 0); rowNum++) {
      const row       = wsProduits.getRow(rowNum)
      const nom       = String(row.getCell(2).value ?? '').trim()
      const sku       = String(row.getCell(3).value ?? '').trim()
      const categorie = String(row.getCell(4).value ?? 'Divers').trim()
      const stock     = Number(row.getCell(5).value ?? 0)

      if (!nom || !sku) continue

      try {
        const data: ProduitCreate = { nom, sku, categorie, stock }
        const id = await ProduitModel.create(data)
        skuToId.set(sku, id)
        produits_importes++
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        erreurs.push(`Ligne ${rowNum} (Produits) : ${msg}`)
      }
    }
  }

  // ── Import des Fournisseurs ──────────────────────────────────────────────
  const wsFourn = workbook.getWorksheet('Fournisseurs')
  if (wsFourn) {
    for (let rowNum = 2; rowNum <= (wsFourn.rowCount ?? 0); rowNum++) {
      const row        = wsFourn.getRow(rowNum)
      const produit_id = Number(row.getCell(2).value ?? 0)
      const nom        = String(row.getCell(3).value ?? '').trim()
      const prix       = Number(row.getCell(4).value ?? 0)

      if (!produit_id || !nom || !prix) {
        erreurs.push(`Ligne ${rowNum} (Fournisseurs) : produit_id, nom et prix_unitaire obligatoires.`)
        continue
      }

      try {
        const data: FournisseurCreate = {
          produit_id,
          nom,
          prix_unitaire:   prix,
          frais_port:      String(row.getCell(5).value ?? ''),
          delai_livraison: String(row.getCell(6).value ?? ''),
          minimum_commande:String(row.getCell(7).value ?? ''),
          notes:           String(row.getCell(8).value ?? ''),
        }
        await FournisseurModel.create(data)
        fournisseurs_importes++
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        erreurs.push(`Ligne ${rowNum} (Fournisseurs) : ${msg}`)
      }
    }
  }

  return { produits_importes, fournisseurs_importes, erreurs }
}
