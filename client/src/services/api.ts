/**
 * API 层 — 通过 HTTP 调用后端，接口签名与 mockData.ts 一一对应。
 * Vite 开发模式下 /api 自动代理到 http://localhost:3001。
 */
import type {
  Bookmark,
  TagInfo,
  AddBookmarkInput,
  UpdateBookmarkInput,
  BookmarkQuery,
  PaginatedResult,
} from '../types'

const BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }))
    const err = new Error(body.error || '请求失败') as any
    err.status = res.status
    err.body = body
    throw err
  }
  return res.json()
}

/** 添加收藏 */
export async function addBookmark(input: AddBookmarkInput): Promise<Bookmark> {
  return request<Bookmark>('/bookmarks', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/** 获取收藏列表 */
export async function getBookmarks(query: BookmarkQuery = {}): Promise<PaginatedResult<Bookmark>> {
  const params = new URLSearchParams()
  if (query.search) params.set('search', query.search)
  if (query.tag) params.set('tag', query.tag)
  if (query.page) params.set('page', String(query.page))
  if (query.limit) params.set('limit', String(query.limit))
  const qs = params.toString()
  return request<PaginatedResult<Bookmark>>(`/bookmarks${qs ? '?' + qs : ''}`)
}

/** 获取单条收藏 */
export async function getBookmark(id: string): Promise<Bookmark | null> {
  try {
    return await request<Bookmark>(`/bookmarks/${id}`)
  } catch (err: any) {
    if (err.status === 404) return null
    throw err
  }
}

/** 编辑收藏 */
export async function updateBookmark(id: string, input: UpdateBookmarkInput): Promise<Bookmark> {
  return request<Bookmark>(`/bookmarks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

/** 删除收藏 */
export async function deleteBookmark(id: string): Promise<void> {
  await request(`/bookmarks/${id}`, { method: 'DELETE' })
}

/** 获取所有标签 */
export async function getTags(): Promise<TagInfo[]> {
  return request<TagInfo[]>('/tags')
}

/** 删除标签 */
export async function deleteTag(name: string): Promise<void> {
  await request(`/tags/${encodeURIComponent(name)}`, { method: 'DELETE' })
}

/** 重命名标签 */
export async function renameTag(oldName: string, newName: string): Promise<void> {
  await request(`/tags/${encodeURIComponent(oldName)}`, {
    method: 'PUT',
    body: JSON.stringify({ newName }),
  })
}

/** 重新抓取 */
export async function refetchBookmark(id: string): Promise<Bookmark> {
  return request<Bookmark>(`/bookmarks/${id}/refetch`, { method: 'POST' })
}
