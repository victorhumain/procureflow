/**
 * @file server/db/connection.ts
 * Couche d'accès SQLite (better-sqlite3).
 *
 * Remplace MySQL/mysql2 — l'API publique (query / execute) reste identique
 * pour que les modèles n'aient rien à changer.
 *
 * Différence clé vs MySQL :
 *   - better-sqlite3 est SYNCHRONE → plus simple, parfait pour Electron
 *   - On wrappe dans des fonctions async pour garder la même interface
 */

import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import 'dotenv/config'

// ── Chemin du fichier .db ──────────────────────────────────────────────────

function getDbPath(): string {
  // Production Electron : dossier userData de l'app
  // ~/.config/ProcureFlow/procureflow.db  (Linux)
  // C:\Users\X\AppData\Roaming\ProcureFlow\procureflow.db  (Windows)
  if (process.env.NODE_ENV === 'production' && process.env.ELECTRON_USER_DATA) {
    return path.join(process.env.ELECTRON_USER_DATA, 'procureflow.db')
  }
  // Développement : fichier local dans le projet
  return path.join(process.cwd(), 'procureflow-dev.db')
}

// ── Singleton DB ───────────────────────────────────────────────────────────

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = getDbPath()
    const dir = path.dirname(dbPath)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')  // meilleures performances
    db.pragma('foreign_keys = ON')   // activer les clés étrangères

    console.log(`✅ SQLite connecté : ${dbPath}`)
  }
  return db
}

// ── Helpers publics (interface identique à l'ancienne version MySQL) ────────

/**
 * Exécute une requête SELECT.
 * @param sql    - Requête SQL avec placeholders `?`
 * @param params - Valeurs à substituer
 */
export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const stmt = getDb().prepare(sql)
  return stmt.all(...params) as T[]
}

/**
 * Exécute une requête INSERT / UPDATE / DELETE.
 * Retourne { insertId, affectedRows } — même interface que mysql2.
 */
export async function execute(
  sql: string,
  params: unknown[] = []
): Promise<{ insertId: number; affectedRows: number }> {
  const stmt   = getDb().prepare(sql)
  const result = stmt.run(...params)
  return {
    insertId:     result.lastInsertRowid as number,
    affectedRows: result.changes,
  }
}

/**
 * Ferme proprement la connexion SQLite.
 */
export async function closePool(): Promise<void> {
  if (db) { db.close(); db = null }
}
