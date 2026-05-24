/**
 * @file server/db/connection.ts
 * Couche d'accès à la base de données MySQL.
 *
 * Sécurité : TOUTES les requêtes utilisent des prepared statements (placeholders `?`)
 * pour prévenir les injections SQL — conformément aux spécifications du projet.
 *
 * Pattern : pool de connexions (recommandé pour Electron + Express embarqué).
 */

import mysql, { ExecuteValues } from 'mysql2/promise'
import 'dotenv/config'
// ── Configuration ──────────────────────────────────────────────────────────
// En production Electron, ces valeurs viendraient du store Electron ou d'un .env local.
const DB_CONFIG: mysql.PoolOptions = {
  host:               process.env.DB_HOST     ?? 'localhost',
  port:               parseInt(process.env.DB_PORT ?? '3306'),
  user:               process.env.DB_USER     ?? 'root',
  password:           process.env.DB_PASSWORD ?? '',
  database:           process.env.DB_NAME     ?? 'procureflow_db',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  // Assure que les dates MySQL sont retournées en string ISO, pas en Date JS
  dateStrings: true,
  timezone: 'local',
}

// ── Singleton Pool ─────────────────────────────────────────────────────────
let pool: mysql.Pool | null = null

/**
 * Retourne le pool MySQL singleton.
 * Le crée à la première utilisation (lazy initialization).
 */
export function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool(DB_CONFIG)
  }
  return pool
}

/**
 * Exécute une requête préparée et retourne les résultats.
 *
 * @param sql    - Requête SQL avec placeholders `?`
 * @param params - Tableau des valeurs à substituer (dans l'ordre des `?`)
 * @returns      Tableau de lignes typées
 *
 * @example
 * const produits = await query<Produit>('SELECT * FROM produits WHERE id = ?', [42])
 */
export async function query<T>(sql: string, params: any[] = []): Promise<T[]> {
  const pool = getPool()
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(sql, params)
  return rows as T[]
}

/**
 * Exécute une requête d'écriture (INSERT / UPDATE / DELETE).
 *
 * @param sql    - Requête SQL avec placeholders `?`
 * @param params - Tableau des valeurs à substituer
 * @returns      Résultat contenant insertId, affectedRows, etc.
 */
export async function execute(sql: string, params: any[] = []): Promise<mysql.ResultSetHeader> {
  const pool = getPool()
  const [result] = await pool.execute<mysql.ResultSetHeader>(sql, params)
  return result
}

/**
 * Ferme proprement toutes les connexions du pool.
 * À appeler lors de l'arrêt de l'application Electron.
 */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
}
