/**
 * @file server/index.ts
 * Point d'entrée du serveur Express.
 * Écoute sur le port 3001 (accessible depuis le renderer Electron via fetch).
 */

import express from 'express'
import cors from 'cors'
import multer from 'multer'
import path from 'path'
import os from 'os'

import {
  listerProduits,
  getProduit,
  creerProduit,
  modifierProduit,
  supprimerProduit,
} from './controllers/produitController'

import {
  exportHandler,
  importHandler,
  listerOperations,
} from './controllers/excelController'

// ── Contrôleur fournisseurs (inline pour garder le fichier court) ──────────
import { z } from 'zod'
import * as FournisseurModel from './models/fournisseurModel'

// ── Configuration multer (upload vers /tmp) ───────────────────────────────
const upload = multer({
  dest: path.join(os.tmpdir(), 'procureflow-uploads'),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 Mo max
  fileFilter: (_req, file, cb) => {
    const allowed = ['.xlsx', '.csv']
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, allowed.includes(ext))
  },
})

// ── App Express ────────────────────────────────────────────────────────────
const app = express()

app.use(cors({ origin: 'http://localhost:5173' })) // Dev : autoriser Vite
app.use(express.json())

// ── Routes Produits ────────────────────────────────────────────────────────
const r = express.Router()

r.get   ('/produits',     listerProduits)
r.get   ('/produits/:id', getProduit)
r.post  ('/produits',     creerProduit)
r.patch ('/produits/:id', modifierProduit)
r.delete('/produits/:id', supprimerProduit)

// ── Routes Fournisseurs ────────────────────────────────────────────────────

const FournisseurCreateSchema = z.object({
  produit_id:       z.number().int().positive(),
  nom:              z.string().min(1).max(255),
  prix_unitaire:    z.number().positive(),
  frais_port:       z.string().default(''),
  delai_livraison:  z.string().default(''),
  minimum_commande: z.string().default(''),
  notes:            z.string().default(''),
})

r.get('/produits/:id/fournisseurs', async (req, res) => {
  const id = parseInt(req.params.id ?? '')
  if (isNaN(id)) { res.status(400).json({ success: false, message: 'ID invalide' }); return }
  const data = await FournisseurModel.findByProduit(id)
  res.json({ success: true, data })
})

r.post('/fournisseurs', async (req, res) => {
  const parsed = FournisseurCreateSchema.safeParse(req.body)
  if (!parsed.success) { res.status(422).json({ success: false, message: parsed.error.message }); return }
  const newId = await FournisseurModel.create(parsed.data)
  const item  = await FournisseurModel.findById(newId)
  res.status(201).json({ success: true, data: item, message: 'Fournisseur créé.' })
})

r.patch('/fournisseurs/:id', async (req, res) => {
  const id = parseInt(req.params.id ?? '')
  const ok = await FournisseurModel.update(id, req.body)
  if (!ok) { res.status(404).json({ success: false, message: 'Fournisseur introuvable' }); return }
  res.json({ success: true, data: await FournisseurModel.findById(id) })
})

r.delete('/fournisseurs/:id', async (req, res) => {
  const id = parseInt(req.params.id ?? '')
  const ok = await FournisseurModel.remove(id)
  if (!ok) { res.status(404).json({ success: false, message: 'Fournisseur introuvable' }); return }
  res.json({ success: true, data: null, message: 'Fournisseur supprimé.' })
})

// ── Routes Excel ───────────────────────────────────────────────────────────
r.get ('/excel/export',     exportHandler)
r.post('/excel/import',     upload.single('fichier'), importHandler)
r.get ('/excel/operations', listerOperations)

// ── Montage ────────────────────────────────────────────────────────────────
app.use('/api', r)

app.get('/health', (_req, res) => res.json({ ok: true, version: '1.0.0' }))

const PORT = process.env.PORT ?? 3001
app.listen(PORT, () => {
  console.log(`✅ ProcureFlow API — http://localhost:${PORT}`)
})

export default app
