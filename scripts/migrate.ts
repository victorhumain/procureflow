/**
 * @file scripts/migrate.ts
 * Crée le schéma SQLite (tables + index).
 * Exécuter avec : npm run db:migrate
 *
 * Différences SQLite vs MySQL :
 *   - AUTO_INCREMENT → INTEGER PRIMARY KEY (SQLite auto-incrémente implicitement)
 *   - DATETIME → TEXT (SQLite stocke les dates en texte ISO)
 *   - ENGINE=InnoDB → supprimé (SQLite n'a qu'un seul moteur)
 *   - Les clés étrangères sont activées via PRAGMA dans connection.ts
 */

import { getDb, closePool } from '../server/db/connection'

const migrations: { name: string; sql: string }[] = [
  {
    name: 'CREATE TABLE produits',
    sql: `
      CREATE TABLE IF NOT EXISTS produits (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        nom         TEXT    NOT NULL,
        sku         TEXT    NOT NULL UNIQUE,
        categorie   TEXT    NOT NULL DEFAULT 'Divers',
        stock       INTEGER NOT NULL DEFAULT 0,
        cree_le     TEXT    NOT NULL DEFAULT (datetime('now')),
        modifie_le  TEXT    NOT NULL DEFAULT (datetime('now'))
      );
    `,
  },
  {
    name: 'CREATE INDEX idx_produits_sku',
    sql: `CREATE INDEX IF NOT EXISTS idx_produits_sku ON produits(sku);`,
  },
  {
    name: 'CREATE TABLE fournisseurs',
    sql: `
      CREATE TABLE IF NOT EXISTS fournisseurs (
        id                 INTEGER PRIMARY KEY AUTOINCREMENT,
        produit_id         INTEGER NOT NULL,
        nom                TEXT    NOT NULL,
        prix_unitaire      REAL    NOT NULL,
        frais_port         TEXT    NOT NULL DEFAULT '',
        delai_livraison    TEXT    NOT NULL DEFAULT '',
        minimum_commande   TEXT    NOT NULL DEFAULT '',
        notes              TEXT    NOT NULL DEFAULT '',
        cree_le            TEXT    NOT NULL DEFAULT (datetime('now')),
        modifie_le         TEXT    NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (produit_id) REFERENCES produits(id) ON DELETE CASCADE
      );
    `,
  },
  {
    name: 'CREATE INDEX idx_fournisseurs_produit',
    sql: `CREATE INDEX IF NOT EXISTS idx_fournisseurs_produit ON fournisseurs(produit_id);`,
  },
  {
    name: 'CREATE TABLE operations_fichier',
    sql: `
      CREATE TABLE IF NOT EXISTS operations_fichier (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        type            TEXT    NOT NULL CHECK(type IN ('Import','Export')),
        nom_fichier     TEXT    NOT NULL,
        statut          TEXT    NOT NULL DEFAULT 'En cours'
                                CHECK(statut IN ('En cours','Terminé','Erreur')),
        nb_lignes       INTEGER,
        message_erreur  TEXT,
        date            TEXT    NOT NULL DEFAULT (datetime('now'))
      );
    `,
  },
]

async function migrate(): Promise<void> {
  console.log('🚀 Démarrage des migrations SQLite...\n')

  // SQLite : on peut exécuter plusieurs statements via db.exec()
  const db = getDb()

  for (const m of migrations) {
    process.stdout.write(`  ▸ ${m.name}... `)
    db.exec(m.sql)
    console.log('✓')
  }

  console.log('\n✅ Migrations terminées.')
  await closePool()
}

migrate().catch(err => {
  console.error('❌ Erreur de migration :', err)
  process.exit(1)
})
