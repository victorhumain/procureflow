/**
 * @file scripts/seed.ts
 * Données de démonstration pour SQLite.
 * Exécuter avec : npm run db:seed
 */

import { getDb, execute, closePool } from '../server/db/connection'

async function seed(): Promise<void> {
  console.log('🌱 Peuplement de la base SQLite...\n')

  const db = getDb()

  // Vider les tables existantes pour un seed propre
  db.exec('DELETE FROM fournisseurs; DELETE FROM produits; DELETE FROM operations_fichier;')

  const produits = [
    { nom: 'Boîte kraft 25×15×10 cm',          sku: 'BK-251510',   categorie: 'Emballage',    stock: 340 },
    { nom: 'Fond de teint SPF30 Beige Naturel', sku: 'FT-BN-30',    categorie: 'Cosmétique',   stock: 87  },
    { nom: 'T-shirt coton bio 180g – Blanc',    sku: 'TSH-CB180-W', categorie: 'Textile',      stock: 210 },
    { nom: 'Câble USB-C 2m renforcé',           sku: 'CAB-USBC-2M', categorie: 'Électronique', stock: 55  },
    { nom: 'Pochette bubble wrap 30×20',         sku: 'PBW-3020',    categorie: 'Emballage',    stock: 12  },
  ]

  const produitIds: number[] = []
  for (const p of produits) {
    const { insertId } = await execute(
      `INSERT INTO produits (nom, sku, categorie, stock) VALUES (?, ?, ?, ?)`,
      [p.nom, p.sku, p.categorie, p.stock]
    )
    produitIds.push(insertId)
    console.log(`  ▸ Produit : ${p.nom}`)
  }

  type F = { nom: string; prix: number; port: string; delai: string; min: string; notes: string }
  const fournisseurs: Record<number, F[]> = {
    0: [
      { nom: 'PackPro SAS',    prix: 0.38, port: 'Gratuit >200€', delai: '3-5 j.', min: '100 u.', notes: 'Fidèle, réactif'          },
      { nom: 'EcoBox France',  prix: 0.42, port: '15€ forfait',   delai: '2-3 j.', min: '50 u.',  notes: 'Livraison rapide'         },
      { nom: 'Global Pack EU', prix: 0.35, port: 'Gratuit >500€', delai: '7-10 j.',min: '500 u.', notes: 'Prix bas mais délai long' },
    ],
    1: [
      { nom: 'BeautyLine Dist.',prix: 3.90, port: '8€ forfait',    delai: '4-6 j.', min: '12 u.', notes: 'Packaging soigné'         },
      { nom: 'CosméPro Import', prix: 3.55, port: 'Gratuit >150€', delai: '5-8 j.', min: '24 u.', notes: 'Meilleur prix actuel'     },
    ],
    2: [
      { nom: 'TextileSud',    prix: 4.20, port: '12€',            delai: '5-7 j.',  min: '30 u.', notes: 'Coton GOTS certifié'      },
      { nom: 'FabricEast',    prix: 3.80, port: 'Gratuit >300€',  delai: '8-14 j.', min: '50 u.', notes: 'Import Asie'              },
      { nom: 'Tricot Franco', prix: 4.50, port: 'Gratuit >200€',  delai: '3-4 j.',  min: '20 u.', notes: 'Made in France, premium'  },
    ],
    3: [
      { nom: 'ElecTrade SARL', prix: 1.95, port: '5€', delai: '2-4 j.', min: '10 u.', notes: 'Stock permanent'      },
      { nom: 'TechSupply Pro', prix: 1.75, port: '0€', delai: '3-5 j.', min: '25 u.', notes: 'Câble certifié CE'    },
    ],
    4: [
      { nom: 'PackPro SAS',  prix: 0.18, port: 'Gratuit >200€', delai: '3-5 j.', min: '200 u.', notes: ''                 },
      { nom: 'BubbleMat Fr', prix: 0.15, port: '20€ forfait',   delai: '4-7 j.', min: '500 u.', notes: 'Prix le plus bas' },
    ],
  }

  for (const [idxStr, list] of Object.entries(fournisseurs)) {
    const produitId = produitIds[parseInt(idxStr)]
    if (!produitId) continue
    for (const f of list) {
      await execute(
        `INSERT INTO fournisseurs (produit_id, nom, prix_unitaire, frais_port, delai_livraison, minimum_commande, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [produitId, f.nom, f.prix, f.port, f.delai, f.min, f.notes]
      )
      console.log(`    → ${f.nom} (${f.prix} €/u)`)
    }
  }

  console.log('\n✅ Données de démonstration insérées.')
  await closePool()
}

seed().catch(err => {
  console.error('❌ Erreur :', err)
  process.exit(1)
})
