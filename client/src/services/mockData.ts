import type { Bookmark, TagInfo, AddBookmarkInput, UpdateBookmarkInput, BookmarkQuery, PaginatedResult } from '../types'

// ============ localStorage 键 ============
const BOOKMARKS_KEY = 'url_bookmark_bookmarks'

// ============ 工具函数 ============
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function extractDomain(url: string): string {
  try {
    const u = new URL(url)
    return u.hostname
  } catch {
    return ''
  }
}

function extractExcerpt(markdown: string, maxLen = 200): string {
  if (!markdown) return ''
  // 去掉 Markdown 标记符号，取纯文本前 maxLen 字
  const plain = markdown
    .replace(/#{1,6}\s/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/>\s/g, '')
    .replace(/\n+/g, ' ')
    .trim()
  return plain.length > maxLen ? plain.slice(0, maxLen) + '…' : plain
}

// ============ 数据读写 ============
function readAll(): Bookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeAll(bookmarks: Bookmark[]): void {
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks))
}

// ============ 公开 API（与后端接口一一对应） ============

/** 添加收藏 — 仅保存 URL，抓取动作由调用方触发 */
export function addBookmark(input: AddBookmarkInput): Bookmark {
  const all = readAll()

  // 防重复
  const existing = all.find(b => b.url === input.url)
  if (existing) {
    throw new Error('DUPLICATE:' + existing.id)
  }

  const now = new Date().toISOString()
  const bookmark: Bookmark = {
    id: generateId(),
    url: input.url,
    title: '',
    markdownContent: '',
    excerpt: '',
    domain: extractDomain(input.url),
    fetchStatus: 'pending',
    fetchError: '',
    tags: [],
    createdAt: now,
    updatedAt: now,
  }

  all.unshift(bookmark)
  writeAll(all)
  return bookmark
}

/** 更新收藏的抓取结果 */
export function updateBookmarkFetchResult(
  id: string,
  data: { title: string; markdownContent: string }
): Bookmark {
  const all = readAll()
  const bookmark = all.find(b => b.id === id)
  if (!bookmark) throw new Error('NOT_FOUND')

  bookmark.title = data.title || bookmark.url
  bookmark.markdownContent = data.markdownContent
  bookmark.excerpt = extractExcerpt(data.markdownContent)
  bookmark.fetchStatus = 'success'
  bookmark.fetchError = ''
  bookmark.updatedAt = new Date().toISOString()

  writeAll(all)
  return { ...bookmark }
}

/** 标记收藏抓取失败 */
export function markBookmarkFailed(id: string, error: string): Bookmark {
  const all = readAll()
  const bookmark = all.find(b => b.id === id)
  if (!bookmark) throw new Error('NOT_FOUND')

  bookmark.fetchStatus = 'failed'
  bookmark.fetchError = error
  bookmark.updatedAt = new Date().toISOString()

  writeAll(all)
  return { ...bookmark }
}

/** 获取收藏列表（支持搜索、标签筛选、分页） */
export function getBookmarks(query: BookmarkQuery = {}): PaginatedResult<Bookmark> {
  let all = readAll()
  const { search, tag, page = 1, limit = 20 } = query

  // 标签筛选
  if (tag) {
    all = all.filter(b => b.tags.includes(tag))
  }

  // 关键词搜索（标题、URL、正文）
  if (search) {
    const kw = search.toLowerCase()
    all = all.filter(b =>
      b.title.toLowerCase().includes(kw) ||
      b.url.toLowerCase().includes(kw) ||
      b.markdownContent.toLowerCase().includes(kw) ||
      b.excerpt.toLowerCase().includes(kw)
    )
  }

  const total = all.length
  const start = (page - 1) * limit
  const items = all.slice(start, start + limit)

  return { items, total, page, limit }
}

/** 获取单条收藏 */
export function getBookmark(id: string): Bookmark | null {
  const all = readAll()
  return all.find(b => b.id === id) ?? null
}

/** 编辑收藏（标题、标签） */
export function updateBookmark(id: string, input: UpdateBookmarkInput): Bookmark {
  const all = readAll()
  const bookmark = all.find(b => b.id === id)
  if (!bookmark) throw new Error('NOT_FOUND')

  if (input.title !== undefined) bookmark.title = input.title
  if (input.tags !== undefined) bookmark.tags = input.tags
  bookmark.updatedAt = new Date().toISOString()

  writeAll(all)
  return { ...bookmark }
}

/** 删除收藏 */
export function deleteBookmark(id: string): void {
  const all = readAll()
  const idx = all.findIndex(b => b.id === id)
  if (idx === -1) throw new Error('NOT_FOUND')
  all.splice(idx, 1)
  writeAll(all)
}

/** 获取所有标签（含计数） */
export function getTags(): TagInfo[] {
  const all = readAll()
  const map = new Map<string, number>()
  for (const b of all) {
    for (const t of b.tags) {
      map.set(t, (map.get(t) ?? 0) + 1)
    }
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/** 重新抓取收藏 */
export function refetchBookmark(id: string): Bookmark {
  const all = readAll()
  const bookmark = all.find(b => b.id === id)
  if (!bookmark) throw new Error('NOT_FOUND')

  bookmark.fetchStatus = 'pending'
  bookmark.fetchError = ''
  bookmark.updatedAt = new Date().toISOString()

  writeAll(all)
  return { ...bookmark }
}
