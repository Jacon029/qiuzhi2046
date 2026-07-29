import { Router, Request, Response } from 'express'
import * as service from '../services/bookmarkService'

const router = Router()

// POST /api/bookmarks — 添加收藏
router.post('/', (req: Request, res: Response) => {
  try {
    const { url, tags } = req.body
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: '请提供有效的 url' })
    }

    // 基本 URL 校验
    try {
      new URL(url)
    } catch {
      return res.status(400).json({ error: 'URL 格式无效' })
    }

    const tagList = Array.isArray(tags) ? tags.filter((t: any) => typeof t === 'string') : []
    const bookmark = service.addBookmark(url, tagList)
    res.status(201).json(bookmark)
  } catch (err: any) {
    if (err.code === 'DUPLICATE') {
      return res.status(409).json({ error: '该网址已收藏', id: err.id })
    }
    console.error('[POST /api/bookmarks]', err)
    res.status(500).json({ error: '添加失败' })
  }
})

// GET /api/bookmarks — 获取收藏列表
router.get('/', (req: Request, res: Response) => {
  try {
    const { search, tag, page, limit } = req.query
    const result = service.getBookmarks({
      search: typeof search === 'string' ? search : undefined,
      tag: typeof tag === 'string' ? tag : undefined,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    })
    res.json(result)
  } catch (err) {
    console.error('[GET /api/bookmarks]', err)
    res.status(500).json({ error: '查询失败' })
  }
})

// GET /api/bookmarks/:id — 获取单条收藏
router.get('/:id', (req: Request, res: Response) => {
  try {
    const bookmark = service.getBookmarkById(String(req.params.id))
    if (!bookmark) {
      return res.status(404).json({ error: '收藏不存在' })
    }
    res.json(bookmark)
  } catch (err) {
    console.error('[GET /api/bookmarks/:id]', err)
    res.status(500).json({ error: '查询失败' })
  }
})

// PUT /api/bookmarks/:id — 更新收藏
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { title, tags } = req.body
    const data: { title?: string; tags?: string[] } = {}
    if (title !== undefined) data.title = title
    if (tags !== undefined) {
      if (!Array.isArray(tags)) {
        return res.status(400).json({ error: 'tags 必须是字符串数组' })
      }
      data.tags = tags
    }
    const bookmark = service.updateBookmark(String(req.params.id), data)
    res.json(bookmark)
  } catch (err: any) {
    if (err.code === 'NOT_FOUND') {
      return res.status(404).json({ error: '收藏不存在' })
    }
    console.error('[PUT /api/bookmarks/:id]', err)
    res.status(500).json({ error: '更新失败' })
  }
})

// DELETE /api/bookmarks/:id — 删除收藏
router.delete('/:id', (req: Request, res: Response) => {
  try {
    service.deleteBookmark(String(req.params.id))
    res.json({ success: true })
  } catch (err) {
    console.error('[DELETE /api/bookmarks/:id]', err)
    res.status(500).json({ error: '删除失败' })
  }
})

// POST /api/bookmarks/:id/refetch — 重新抓取
router.post('/:id/refetch', (req: Request, res: Response) => {
  try {
    const bookmark = service.refetchBookmark(String(req.params.id))
    res.json(bookmark)
  } catch (err: any) {
    if (err.code === 'NOT_FOUND') {
      return res.status(404).json({ error: '收藏不存在' })
    }
    console.error('[POST /api/bookmarks/:id/refetch]', err)
    res.status(500).json({ error: '重新抓取失败' })
  }
})

export default router
