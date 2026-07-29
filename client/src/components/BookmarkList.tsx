import { useState, useEffect } from 'react'
import { Input, Empty, Typography, Spin } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import type { Bookmark, BookmarkQuery, UpdateBookmarkInput } from '../types'
import { getBookmarks } from '../services/api'
import BookmarkCard from './BookmarkCard'

const { Text } = Typography

interface Props {
  query: BookmarkQuery
  onSelect: (bm: Bookmark) => void
  onDelete: (id: string) => void
  onUpdate: (id: string, data: UpdateBookmarkInput) => void
  onSearch: (search: string) => void
  selectedId: string | null
}

export default function BookmarkList({ query, onSelect, onDelete, onUpdate, onSearch, selectedId }: Props) {
  const [items, setItems] = useState<Bookmark[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getBookmarks(query)
      .then(result => {
        if (!cancelled) {
          setItems(result.items)
          setTotal(result.total)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItems([])
          setTotal(0)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [query])

  return (
    <div>
      <div style={{ marginBottom: 16, maxWidth: 480 }}>
        <Input
          prefix={<SearchOutlined />}
          placeholder="搜索标题、URL 或正文关键词…"
          value={query.search || ''}
          onChange={e => onSearch(e.target.value)}
          allowClear
          size="middle"
        />
      </div>

      <Spin spinning={loading}>
        {!loading && total === 0 ? (
          <Empty
            description={query.search || query.tag ? '没有匹配的收藏' : '还没有收藏，点击右上角「添加网址」开始吧'}
            style={{ marginTop: 80 }}
          />
        ) : (
          <>
            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ fontSize: 13 }}>
                {query.tag ? `标签「${query.tag}」· ` : ''}
                共 {total} 条收藏
              </Text>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
              gap: 16,
            }}>
              {items.map(bm => (
                <BookmarkCard
                  key={bm.id}
                  bookmark={bm}
                  isSelected={bm.id === selectedId}
                  onClick={() => onSelect(bm)}
                  onDelete={() => onDelete(bm.id)}
                  onUpdate={(data) => onUpdate(bm.id, data)}
                />
              ))}
            </div>
          </>
        )}
      </Spin>
    </div>
  )
}
