import express from 'express'
import cors from 'cors'
import bookmarkRoutes from './routes/bookmarks'
import * as bookmarkService from './services/bookmarkService'
import { initDatabase } from './db'

const PORT = process.env.PORT || 3001

async function main() {
  // 初始化数据库
  await initDatabase()

  const app = express()

  // 中间件
  app.use(cors())
  app.use(express.json({ limit: '1mb' }))

  // 路由
  app.use('/api/bookmarks', bookmarkRoutes)

  // 标签
  app.get('/api/tags', (_req, res) => {
    try {
      const tags = bookmarkService.getTags()
      res.json(tags)
    } catch (err) {
      console.error('[GET /api/tags]', err)
      res.status(500).json({ error: '查询失败' })
    }
  })

  // 删除标签
  app.delete('/api/tags/:name', (req, res) => {
    try {
      bookmarkService.deleteTag(String(req.params.name))
      res.json({ success: true })
    } catch (err: any) {
      if (err.code === 'NOT_FOUND') {
        return res.status(404).json({ error: '标签不存在' })
      }
      console.error('[DELETE /api/tags/:name]', err)
      res.status(500).json({ error: '删除失败' })
    }
  })

  // 重命名标签
  app.put('/api/tags/:name', (req, res) => {
    try {
      const { newName } = req.body
      if (!newName || typeof newName !== 'string') {
        return res.status(400).json({ error: '请提供有效的 newName' })
      }
      bookmarkService.renameTag(String(req.params.name), newName.trim())
      res.json({ success: true })
    } catch (err: any) {
      if (err.code === 'NOT_FOUND') {
        return res.status(404).json({ error: '标签不存在' })
      }
      console.error('[PUT /api/tags/:name]', err)
      res.status(500).json({ error: '重命名失败' })
    }
  })

  // 健康检查
  app.get('/api', (_req, res) => {
    res.json({ status: 'ok', service: '网址收藏夹 API' })
  })

  app.listen(PORT, () => {
    console.log(`📑 网址收藏夹 API 已启动: http://localhost:${PORT}`)
  })
}

main().catch(err => {
  console.error('启动失败:', err)
  process.exit(1)
})
