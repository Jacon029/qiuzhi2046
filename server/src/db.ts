// @ts-nocheck - sql.js uses WebAssembly, types not fully resolved
import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js'
import fs from 'fs'
import path from 'path'

const DB_PATH = path.join(__dirname, '..', 'bookmarks.db')

let db: SqlJsDatabase

// sql.js 返回结构
interface QueryResult {
  columns: string[]
  values: any[][]
}

function exec(sql: string, params: any[] = []): QueryResult[] {
  let idx = 0
  const filled = sql.replace(/\?/g, () => {
    const val = params[idx++]
    if (val === undefined || val === null) return 'NULL'
    if (typeof val === 'number') return String(val)
    return `'${String(val).replace(/'/g, "''")}'`
  })
  return db.exec(filled) as any as QueryResult[]
}

function run(sql: string, params: any[] = []): { changes: number; lastInsertRowid: number } {
  let idx = 0
  const filled = sql.replace(/\?/g, () => {
    const val = params[idx++]
    if (val === undefined || val === null) return 'NULL'
    if (typeof val === 'number') return String(val)
    return `'${String(val).replace(/'/g, "''")}'`
  })
  db.run(filled)
  const meta = exec('SELECT last_insert_rowid() as id, changes() as changes')[0]
  return {
    lastInsertRowid: meta?.values?.[0]?.[0] ?? 0,
    changes: meta?.values?.[0]?.[1] ?? 0,
  }
}

function getRow(sql: string, params: any[] = []): Record<string, any> | undefined {
  const results = exec(sql, params)
  if (!results.length || !results[0].values.length) return undefined
  const { columns, values } = results[0]
  const row: Record<string, any> = {}
  columns.forEach((col: string, i: number) => {
    row[col] = values[0][i]
  })
  return row
}

function getAllRows(sql: string, params: any[] = []): Record<string, any>[] {
  const results = exec(sql, params)
  if (!results.length) return []
  const { columns, values } = results[0]
  return values.map((vals: any[]) => {
    const row: Record<string, any> = {}
    columns.forEach((col: string, i: number) => {
      row[col] = vals[i]
    })
    return row
  })
}

function save(): void {
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

export async function initDatabase(): Promise<void> {
  const SQL = await initSqlJs()

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL DEFAULT '',
      markdown_content TEXT DEFAULT '',
      excerpt TEXT DEFAULT '',
      domain TEXT DEFAULT '',
      fetch_status TEXT DEFAULT 'pending',
      fetch_error TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS bookmark_tags (
      bookmark_id INTEGER NOT NULL REFERENCES bookmarks(id) ON DELETE CASCADE,
      tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (bookmark_id, tag_id)
    )
  `)

  db.run('PRAGMA foreign_keys = ON')

  save()
  console.log('[db] SQLite 数据库已就绪:', DB_PATH)
}

export { run, getRow, getAllRows, save as persist }
