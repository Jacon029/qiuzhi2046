import { useState, useEffect } from 'react'
import { Card, Tag, Typography, Space, Select, Button, message } from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  CheckOutlined,
  CloseOutlined,
  LinkOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  SyncOutlined,
} from '@ant-design/icons'
import type { Bookmark, UpdateBookmarkInput } from '../types'
import { getTags } from '../services/api'

const { Text, Paragraph } = Typography

interface Props {
  bookmark: Bookmark
  isSelected: boolean
  onClick: () => void
  onDelete: () => void
  onUpdate: (data: UpdateBookmarkInput) => void
}

function statusIcon(status: string) {
  switch (status) {
    case 'success':
      return <CheckCircleOutlined style={{ color: '#52c41a' }} />
    case 'failed':
      return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
    case 'fetching':
      return <SyncOutlined spin style={{ color: '#1677ff' }} />
    default:
      return <ClockCircleOutlined style={{ color: '#d9d9d9' }} />
  }
}

export default function BookmarkCard({ bookmark, isSelected, onClick, onDelete, onUpdate }: Props) {
  const [editing, setEditing] = useState(false)
  const [editTags, setEditTags] = useState<string[]>([])
  const [existingTags, setExistingTags] = useState<string[]>([])

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditTags([...bookmark.tags])
    setEditing(true)
    getTags().then(list => setExistingTags(list.map(t => t.name))).catch(() => {})
  }

  const handleConfirm = (e: React.MouseEvent) => {
    e.stopPropagation()
    onUpdate({ tags: editTags })
    setEditing(false)
    message.success('标签已更新')
  }

  const handleCancel = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditing(false)
  }

  const handleDeleteTag = (tag: string, e: React.MouseEvent) => {
    e.stopPropagation()
    onUpdate({ tags: bookmark.tags.filter(t => t !== tag) })
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete()
    message.info('已删除')
  }

  return (
    <Card
      hoverable
      size="small"
      onClick={onClick}
      style={{
        border: isSelected ? '2px solid #1677ff' : '1px solid #f0f0f0',
        cursor: 'pointer',
      }}
      styles={{ body: { padding: 16 } }}
    >
      {/* 标题行 */}
      <div style={{ marginBottom: 8, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
        {statusIcon(bookmark.fetchStatus)}
        <Text strong ellipsis style={{ flex: 1 }}>
          {bookmark.title || bookmark.url}
        </Text>
      </div>

      {/* URL */}
      <div style={{ marginBottom: 8 }}>
        <LinkOutlined style={{ color: '#999', marginRight: 4 }} />
        <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
          {bookmark.url}
        </Text>
      </div>

      {/* 摘要 */}
      {bookmark.excerpt && (
        <Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ fontSize: 13, marginBottom: 8 }}>
          {bookmark.excerpt}
        </Paragraph>
      )}

      {/* 错误提示 */}
      {bookmark.fetchStatus === 'failed' && bookmark.fetchError && (
        <Text type="danger" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
          ⚠ {bookmark.fetchError}
        </Text>
      )}

      {/* 标签区域 */}
      <div style={{ marginTop: 8 }}>
        {editing ? (
          // 编辑模式：Select + 确认/取消按钮
          <div onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Select
              mode="tags"
              style={{ flex: 1 }}
              placeholder="输入标签名，回车添加"
              value={editTags}
              onChange={setEditTags}
              options={existingTags.map(t => ({ label: t, value: t }))}
              autoFocus
              size="small"
            />
            <Button
              type="primary"
              size="small"
              icon={<CheckOutlined />}
              onClick={handleConfirm}
            >
              确认
            </Button>
            <Button size="small" icon={<CloseOutlined />} onClick={handleCancel}>
              取消
            </Button>
          </div>
        ) : (
          // 展示模式：标签列表 + 编辑/删除按钮
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
            <Space size={4} wrap>
              {bookmark.tags.length > 0 ? (
                bookmark.tags.map(t => (
                  <Tag
                    key={t}
                    color="blue"
                    closable
                    onClose={e => handleDeleteTag(t, e)}
                    onClick={e => e.stopPropagation()}
                  >
                    {t}
                  </Tag>
                ))
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>暂无标签</Text>
              )}
              <Button type="dashed" size="small" icon={<EditOutlined />} onClick={handleStartEdit}>
                编辑标签
              </Button>
            </Space>
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={handleDelete}
              style={{ flexShrink: 0 }}
            >
              删除
            </Button>
          </div>
        )}
      </div>

      {/* 时间 */}
      <div style={{ marginTop: 8 }}>
        <Text type="secondary" style={{ fontSize: 11 }}>
          {new Date(bookmark.createdAt).toLocaleDateString('zh-CN')}
        </Text>
      </div>
    </Card>
  )
}
