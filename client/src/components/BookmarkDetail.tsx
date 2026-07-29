import { useState } from 'react'
import { Drawer, Typography, Button, Space, Tag, Descriptions, Input, message } from 'antd'
import { EditOutlined, ReloadOutlined, LinkOutlined, ClockCircleOutlined } from '@ant-design/icons'
import type { Bookmark, UpdateBookmarkInput } from '../types'
import TagEditor from './TagEditor'

const { Title, Paragraph } = Typography

interface Props {
  bookmark: Bookmark | null
  open: boolean
  onClose: () => void
  onUpdate: (id: string, data: UpdateBookmarkInput) => void
  onRefresh: (id: string) => void
}

export default function BookmarkDetail({ bookmark, open, onClose, onUpdate, onRefresh }: Props) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editingTags, setEditingTags] = useState(false)

  if (!bookmark) return null

  const handleStartEditTitle = () => {
    setEditTitle(bookmark.title)
    setEditingTitle(true)
  }

  const handleSaveTitle = () => {
    if (editTitle.trim()) {
      onUpdate(bookmark.id, { title: editTitle.trim() })
    }
    setEditingTitle(false)
  }

  // 简易 Markdown 渲染
  const renderMarkdown = (md: string) => {
    if (!md) return <Paragraph type="secondary">暂无正文内容</Paragraph>
    // 简单分行渲染
    return md.split('\n').map((line, i) => {
      if (line.startsWith('### ')) {
        return <Title key={i} level={5}>{line.slice(4)}</Title>
      }
      if (line.startsWith('## ')) {
        return <Title key={i} level={4}>{line.slice(3)}</Title>
      }
      if (line.startsWith('# ')) {
        return <Title key={i} level={3}>{line.slice(2)}</Title>
      }
      if (line.startsWith('> ')) {
        return <Paragraph key={i} type="secondary" style={{ borderLeft: '3px solid #1677ff', paddingLeft: 12 }}>{line.slice(2)}</Paragraph>
      }
      if (line.startsWith('- ')) {
        return <Paragraph key={i} style={{ paddingLeft: 16, marginBottom: 2 }}>• {line.slice(2)}</Paragraph>
      }
      if (line.trim() === '') {
        return <div key={i} style={{ height: 8 }} />
      }
      return <Paragraph key={i} style={{ marginBottom: 2 }}>{line}</Paragraph>
    })
  }

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 40 }}>
          {editingTitle ? (
            <Input
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              onPressEnter={handleSaveTitle}
              onBlur={handleSaveTitle}
              autoFocus
              size="small"
              style={{ flex: 1 }}
            />
          ) : (
            <span
              style={{ cursor: 'pointer' }}
              onClick={handleStartEditTitle}
              title="点击编辑标题"
            >
              {bookmark.title || bookmark.url}
            </span>
          )}
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={handleStartEditTitle}
          />
          <Button
            type="text"
            size="small"
            icon={<ReloadOutlined />}
            onClick={() => onRefresh(bookmark.id)}
            title="重新抓取"
          />
        </div>
      }
      open={open}
      onClose={onClose}
      width={720}
      destroyOnClose
      extra={
        <Button
          type="link"
          icon={<LinkOutlined />}
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          打开原文
        </Button>
      }
    >
      {/* 元信息 */}
      <Descriptions size="small" column={2} style={{ marginBottom: 16 }}>
        <Descriptions.Item label="域名">{bookmark.domain}</Descriptions.Item>
        <Descriptions.Item label="收藏时间">
          <ClockCircleOutlined style={{ marginRight: 4 }} />
          {new Date(bookmark.createdAt).toLocaleString('zh-CN')}
        </Descriptions.Item>
      </Descriptions>

      {/* 标签 */}
      <div style={{ marginBottom: 16 }}>
        <Space size={4} wrap>
          {bookmark.tags.map(t => (
            <Tag key={t} color="blue">{t}</Tag>
          ))}
          <Button type="dashed" size="small" onClick={() => setEditingTags(true)}>
            {bookmark.tags.length ? '编辑标签' : '添加标签'}
          </Button>
        </Space>
      </div>

      {/* 正文 */}
      <div style={{
        background: '#fafafa',
        borderRadius: 8,
        padding: '16px 20px',
        minHeight: 300,
        maxHeight: 'calc(100vh - 280px)',
        overflow: 'auto',
      }}>
        <Title level={5} style={{ marginTop: 0 }}>📄 正文（Markdown）</Title>
        {renderMarkdown(bookmark.markdownContent)}
      </div>

      <TagEditor
        open={editingTags}
        currentTags={bookmark.tags}
        onClose={() => setEditingTags(false)}
        onSave={(tags) => {
          onUpdate(bookmark.id, { tags })
          setEditingTags(false)
        }}
      />
    </Drawer>
  )
}
