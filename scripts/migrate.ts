/**
 * @file scripts/migrate.ts
 * Crée le schéma MySQL complet (tables + index).
 * Exécuter avec : npm run db:migrate
 *
 * Toutes les requêtes utilisent IF NOT EXISTS pour idempotence.
 */

import { execute, closePool } from '../server/db/connection'

const migrations: { name: string; sql: string }[] = [
  {
    name: 'CREATE TABLE produits',
    sql: `
      CREATE TABLE IF NOT EXISTS produits (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        nom         VARCHAR(255) NOT NULL,
        sku         VARCHAR(100) NOT NULL UNIQUE,
        categorie   VARCHAR(100) NOT NULL DEFAULT 'Divers',
        stock       INT          NOT NULL DEFAULT 0,
        cree_le     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modifie_le  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_categorie (categorie),
        INDEX idx_sku       (sku)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
  },
  {
    name: 'CREATE TABLE fournisseurs',
    sql: `
      CREATE TABLE IF NOT EXISTS fournisseurs (
        id                 INT AUTO_INCREMENT PRIMARY KEY,
        produit_id         INT          NOT NULL,
        nom                VARCHAR(255) NOT NULL,
        prix_unitaire      DECIMAL(10,2) NOT NULL,
        frais_port         VARCHAR(100)  NOT NULL DEFAULT '',
        delai_livraison    VARCHAR(100)  NOT NULL DEFAULT '',
        minimum_commande   VARCHAR(100)  NOT NULL DEFAULT '',
        notes              TEXT,
        cree_le            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modifie_le         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (produit_id) REFERENCES produits(id) ON DELETE CASCADE,
        INDEX idx_produit_id   (produit_id),
        INDEX idx_prix         (prix_unitaire)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
  },
  {
    name: 'CREATE TABLE operations_fichier',
    sql: `
      CREATE TABLE IF NOT EXISTS operations_fichier (
        id              INT AUTO_INCREMENT PRIMARY KEY,
        type            ENUM('Import','Export') NOT NULL,
        nom_fichier     VARCHAR(255) NOT NULL,
        statut          ENUM('En cours','Terminé','Erreur') NOT NULL DEFAULT 'En cours',
        nb_lignes       INT,
        message_erreur  TEXT,
        date            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `,
  },
]

async function migrate(): Promise<void> {
  console.log('Démarrage des migrations...\n')
  for (const m of migrations) {
    process.stdout.write(`${m.name}... `)
    await execute(m.sql)
    console.log('done')
  }
  console.log('\nMigrations terminées.')
  await closePool()
}

migrate().catch(err => {
  console.error('Erreur de migration :', err)
  process.exit(1)
})
