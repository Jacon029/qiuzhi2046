import { useState, useEffect, useCallback } from 'react'
import { Layout as AntLayout, Typography, Button, message, Spin } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import type { Bookmark, TagInfo, AddBookmarkInput, BookmarkQuery } from '../types'
import TagFilter from './TagFilter'
import BookmarkList from './BookmarkList'
import BookmarkDetail from './BookmarkDetail'
import AddBookmark from './AddBookmark'
import * as api from '../services/api'

const { Header, Sider, Content, Footer } = AntLayout
const { Title } = Typography

export default function Layout() {
  const [query, setQuery] = useState<BookmarkQuery>({ search: '', tag: undefined })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // 异步状态
  const [tags, setTags] = useState<TagInfo[]>([])
  const [selectedBookmark, setSelectedBookmark] = useState<Bookmark | null>(null)
  const [loading, setLoading] = useState(false)

  // 加载标签
  const loadTags = useCallback(async () => {
    try {
      const t = await api.getTags()
      setTags(t)
    } catch {
      // 忽略
    }
  }, [])

  useEffect(() => {
    loadTags()
  }, [loadTags, refreshKey])

  // 加载选中收藏详情
  useEffect(() => {
    if (selectedId) {
      api.getBookmark(selectedId).then(setSelectedBookmark)
    } else {
      setSelectedBookmark(null)
    }
  }, [selectedId, refreshKey])

  const handleSelect = (bookmark: Bookmark) => {
    setSelectedId(bookmark.id)
  }

  const handleCloseDetail = () => {
    setSelectedId(null)
  }

  const handleAdd = async (input: AddBookmarkInput) => {
    try {
      setLoading(true)
      await api.addBookmark(input)
      setAddOpen(false)
      message.success('已添加收藏，正在后台抓取网页内容…')
      setRefreshKey(k => k + 1)
    } catch (err: any) {
      if (err.status === 409) {
        message.warning('该网址已收藏')
      } else {
        message.error('添加失败：' + (err.message || '未知错误'))
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await api.deleteBookmark(id)
      if (selectedId === id) setSelectedId(null)
      message.success('已删除')
      setRefreshKey(k => k + 1)
    } catch (err: any) {
      message.error('删除失败：' + (err.message || '未知错误'))
    }
  }

  const handleUpdate = async (id: string, data: { title?: string; tags?: string[] }) => {
    try {
      await api.updateBookmark(id, data)
      message.success('已更新')
      setRefreshKey(k => k + 1)
    } catch (err: any) {
      message.error('更新失败：' + (err.message || '未知错误'))
    }
  }

  const handleTagSelect = (tag: string | undefined) => {
    setQuery(q => ({ ...q, tag, search: '' }))
  }

  const handleSearch = (search: string) => {
    setQuery(q => ({ ...q, search }))
  }

  const handleRefresh = async (id: string) => {
    try {
      await api.refetchBookmark(id)
      message.success('已开始重新抓取')
      setRefreshKey(k => k + 1)
    } catch (err: any) {
      message.error('重新抓取失败：' + (err.message || '未知错误'))
    }
  }

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Header style={{
        background: '#fff',
        borderBottom: '1px solid #f0f0f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: 56,
      }}>
        <Title level={4} style={{ margin: 0 }}>
          📑 网址收藏夹
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAddOpen(true)} loading={loading}>
          添加网址
        </Button>
      </Header>

      <AntLayout>
        <Sider
          width={200}
          style={{
            background: '#fff',
            borderRight: '1px solid #f0f0f0',
            padding: '16px 0',
            overflow: 'auto',
          }}
        >
          <TagFilter
            tags={tags}
            selected={query.tag}
            onSelect={handleTagSelect}
            onTagsChanged={() => setRefreshKey(k => k + 1)}
          />
        </Sider>

        <Content style={{ padding: '24px', background: '#fafafa' }}>
          <Spin spinning={loading}>
            <BookmarkList
              key={refreshKey}
              query={query}
              onSelect={handleSelect}
              onDelete={handleDelete}
              onUpdate={handleUpdate}
              onSearch={handleSearch}
              selectedId={selectedId}
            />
          </Spin>
        </Content>
      </AntLayout>

      <Footer style={{ textAlign: 'center', color: '#999', background: '#fff', borderTop: '1px solid #f0f0f0' }}>
        网址收藏夹 · 数据存储在 SQLite 数据库
      </Footer>

      <BookmarkDetail
        bookmark={selectedBookmark}
        open={selectedId !== null}
        onClose={handleCloseDetail}
        onUpdate={handleUpdate}
        onRefresh={handleRefresh}
      />

      <AddBookmark
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={handleAdd}
      />
    </AntLayout>
  )
}
