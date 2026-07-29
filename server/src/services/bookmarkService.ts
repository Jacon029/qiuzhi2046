import { run, getRow, getAllRows, persist } from '../db'
import { extractContent, type ExtractResult } from './extractor'

// ============ 类型 ============
export interface BookmarkRow {
  id: number
  url: string
  title: string
  markdown_content: string
  excerpt: string
  domain: string
  fetch_status: string
  fetch_error: string
  created_at: string
  updated_at: string
  tags: string | null
}

export interface BookmarkDTO {
  id: string
  url: string
  title: string
  markdownContent: string
  excerpt: string
  domain: string
  fetchStatus: string
  fetchError: string
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface TagDTO {
  name: string
  count: number
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

// ============ 转换 ============
function toDTO(row: BookmarkRow): BookmarkDTO {
  return {
    id: String(row.id),
    url: row.url,
    title: row.title,
    markdownContent: row.markdown_content,
    excerpt: row.excerpt,
    domain: row.domain,
    fetchStatus: row.fetch_status,
    fetchError: row.fetch_error,
    tags: row.tags ? row.tags.split(',').filter(Boolean) : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// ============ CRUD ============

/** 添加收藏 — 自动抓取网页内容 */
export function addBookmark(url: string, tags: string[] = []): BookmarkDTO {
  // 防重复
  const existing = getRow('SELECT id FROM bookmarks WHERE url = ?', [url])
  if (existing) {
    throw Object.assign(new Error('该网址已收藏'), { code: 'DUPLICATE', id: String(existing.id) })
  }

  const domain = extractDomain(url)

  const result = run(
    'INSERT INTO bookmarks (url, title, domain, fetch_status) VALUES (?, ?, ?, ?)',
    [url, '', domain, 'fetching']
  )
  persist()

  const id = result.lastInsertRowid

  // 保存初始标签
  if (tags.length > 0) {
    for (const tagName of tags) {
      run('INSERT OR IGNORE INTO tags (name) VALUES (?)', [tagName])
      const tagRow = getRow('SELECT id FROM tags WHERE name = ?', [tagName])
      if (tagRow) {
        run('INSERT OR IGNORE INTO bookmark_tags (bookmark_id, tag_id) VALUES (?, ?)', [id, tagRow.id])
      }
    }
    persist()
  }

  // 异步抓取（不阻塞返回）
  fetchAndUpdate(Number(id), url).catch(err => {
    console.error(`[extractor] 抓取失败 id=${id}:`, err.message)
  })

  return getBookmarkById(String(id))!
}

/** 异步抓取并更新 */
async function fetchAndUpdate(id: number, url: string): Promise<void> {
  try {
    const extracted: ExtractResult = await extractContent(url)
    run(
      `UPDATE bookmarks
       SET title = ?, markdown_content = ?, excerpt = ?, fetch_status = 'success', fetch_error = '',
           updated_at = datetime('now','localtime')
       WHERE id = ?`,
      [extracted.title, extracted.markdownContent, extracted.excerpt, id]
    )
    persist()
  } catch (err: any) {
    const errorMsg = err.message || '抓取失败'
    run(
      `UPDATE bookmarks
       SET fetch_status = 'failed', fetch_error = ?, updated_at = datetime('now','localtime')
       WHERE id = ?`,
      [errorMsg, id]
    )
    persist()
  }
}

/** 获取收藏列表 */
export function getBookmarks(params: {
  search?: string
  tag?: string
  page?: number
  limit?: number
}): PaginatedResult<BookmarkDTO> {
  const { search, tag, page = 1, limit = 20 } = params

  let where = 'WHERE 1=1'
  const bindings: any[] = []

  if (tag) {
    where += ` AND b.id IN (
      SELECT bt.bookmark_id FROM bookmark_tags bt
      JOIN tags t ON t.id = bt.tag_id
      WHERE t.name = ?
    )`
    bindings.push(tag)
  }

  if (search) {
    where += ` AND (b.title LIKE ? OR b.url LIKE ? OR b.markdown_content LIKE ? OR b.excerpt LIKE ?)`
    const kw = `%${search}%`
    bindings.push(kw, kw, kw, kw)
  }

  // 总数
  const countRow = getRow(`SELECT COUNT(*) as total FROM bookmarks b ${where}`, bindings)
  const total = countRow ? (countRow.total as number) : 0

  // 分页查询
  const offset = (page - 1) * limit
  const rows = getAllRows(
    `SELECT b.*, GROUP_CONCAT(t.name, ',') as tags
     FROM bookmarks b
     LEFT JOIN bookmark_tags bt ON bt.bookmark_id = b.id
     LEFT JOIN tags t ON t.id = bt.tag_id
     ${where}
     GROUP BY b.id
     ORDER BY b.created_at DESC
     LIMIT ? OFFSET ?`,
    [...bindings, limit, offset]
  ) as BookmarkRow[]

  return {
    items: rows.map(toDTO),
    total,
    page,
    limit,
  }
}

/** 获取单条收藏 */
export function getBookmarkById(id: string): BookmarkDTO | null {
  const row = getRow(
    `SELECT b.*, GROUP_CONCAT(t.name, ',') as tags
     FROM bookmarks b
     LEFT JOIN bookmark_tags bt ON bt.bookmark_id = b.id
     LEFT JOIN tags t ON t.id = bt.tag_id
     WHERE b.id = ?
     GROUP BY b.id`,
    [Number(id)]
  ) as BookmarkRow | undefined

  return row ? toDTO(row) : null
}

/** 更新收藏 */
export function updateBookmark(id: string, data: { title?: string; tags?: string[] }): BookmarkDTO {
  const existing = getBookmarkById(id)
  if (!existing) throw Object.assign(new Error('收藏不存在'), { code: 'NOT_FOUND' })

  if (data.title !== undefined) {
    run(
      `UPDATE bookmarks SET title = ?, updated_at = datetime('now','localtime') WHERE id = ?`,
      [data.title, Number(id)]
    )
  }

  if (data.tags !== undefined) {
    // 清除旧标签关联
    run('DELETE FROM bookmark_tags WHERE bookmark_id = ?', [Number(id)])

    // 插入新标签
    for (const tagName of data.tags) {
      run('INSERT OR IGNORE INTO tags (name) VALUES (?)', [tagName])
      const tagRow = getRow('SELECT id FROM tags WHERE name = ?', [tagName])
      if (tagRow) {
        run('INSERT OR IGNORE INTO bookmark_tags (bookmark_id, tag_id) VALUES (?, ?)', [Number(id), tagRow.id])
      }
    }
  }

  persist()
  return getBookmarkById(id)!
}

/** 删除收藏 */
export function deleteBookmark(id: string): void {
  run('DELETE FROM bookmarks WHERE id = ?', [Number(id)])
  persist()
}

/** 获取所有标签 */
export function getTags(): TagDTO[] {
  const rows = getAllRows(
    `SELECT t.name, COUNT(bt.bookmark_id) as count
     FROM tags t
     LEFT JOIN bookmark_tags bt ON bt.tag_id = t.id
     GROUP BY t.id
     HAVING count > 0
     ORDER BY count DESC, t.name ASC`
  )
  return rows as TagDTO[]
}

/** 删除标签（从所有收藏中移除） */
export function deleteTag(name: string): void {
  const tag = getRow('SELECT id FROM tags WHERE name = ?', [name])
  if (!tag) throw Object.assign(new Error('标签不存在'), { code: 'NOT_FOUND' })
  run('DELETE FROM bookmark_tags WHERE tag_id = ?', [tag.id])
  run('DELETE FROM tags WHERE id = ?', [tag.id])
  persist()
}

/** 重命名标签（更新所有关联收藏） */
export function renameTag(oldName: string, newName: string): void {
  const tag = getRow('SELECT id FROM tags WHERE name = ?', [oldName])
  if (!tag) throw Object.assign(new Error('标签不存在'), { code: 'NOT_FOUND' })

  // 检查新名称是否已存在
  const existing = getRow('SELECT id FROM tags WHERE name = ?', [newName])
  if (existing) {
    // 合并：将旧标签的关联移到新标签，删除旧标签
    run('UPDATE OR IGNORE bookmark_tags SET tag_id = ? WHERE tag_id = ?', [existing.id, tag.id])
    run('DELETE FROM bookmark_tags WHERE tag_id = ?', [tag.id])
    run('DELETE FROM tags WHERE id = ?', [tag.id])
  } else {
    // 直接重命名
    run('UPDATE tags SET name = ? WHERE id = ?', [newName, tag.id])
  }
  persist()
}

/** 重新抓取 */
export function refetchBookmark(id: string): BookmarkDTO {
  const existing = getBookmarkById(id)
  if (!existing) throw Object.assign(new Error('收藏不存在'), { code: 'NOT_FOUND' })

  run(
    `UPDATE bookmarks SET fetch_status = 'fetching', fetch_error = '',
         updated_at = datetime('now','localtime') WHERE id = ?`,
    [Number(id)]
  )
  persist()

  // 异步抓取
  fetchAndUpdate(Number(id), existing.url).catch(err => {
    console.error(`[extractor] 重新抓取失败 id=${id}:`, err.message)
  })

  return getBookmarkById(id)!
}

// ============ 工具函数 ============
function extractDomain(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}
