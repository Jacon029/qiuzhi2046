import { useState, useEffect } from 'react'
import { Modal, Input, Select, Form, Space, Typography } from 'antd'
import { LinkOutlined } from '@ant-design/icons'
import type { AddBookmarkInput } from '../types'
import { getTags } from '../services/api'

const { Text } = Typography

interface Props {
  open: boolean
  onClose: () => void
  onAdd: (input: AddBookmarkInput) => void
}

export default function AddBookmark({ open, onClose, onAdd }: Props) {
  const [url, setUrl] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [existingTags, setExistingTags] = useState<string[]>([])

  useEffect(() => {
    if (open) {
      setUrl('')
      setTags([])
      getTags().then(list => setExistingTags(list.map(t => t.name))).catch(() => {})
    }
  }, [open])

  const handleOk = async () => {
    const trimmed = url.trim()
    if (!trimmed) return

    let finalUrl = trimmed
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = 'https://' + finalUrl
    }

    try {
      new URL(finalUrl)
    } catch {
      return
    }

    setLoading(true)
    await new Promise(r => setTimeout(r, 300))
    onAdd({ url: finalUrl, tags: tags.length > 0 ? tags : undefined })
    setLoading(false)
  }

  const handleClose = () => {
    setUrl('')
    setTags([])
    onClose()
  }

  return (
    <Modal
      title="添加网址"
      open={open}
      onOk={handleOk}
      onCancel={handleClose}
      okText="确认收藏"
      cancelText="取消"
      confirmLoading={loading}
      okButtonProps={{ disabled: !url.trim() }}
      destroyOnClose
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <Text type="secondary">
          贴入网页链接，自动抓取标题并提取正文为 Markdown。
        </Text>
        <Form layout="vertical">
          <Form.Item label="网址 URL">
            <Input
              prefix={<LinkOutlined />}
              placeholder="https://example.com/article"
              value={url}
              onChange={e => setUrl(e.target.value)}
              onPressEnter={handleOk}
              autoFocus
              size="large"
            />
          </Form.Item>
          <Form.Item label="标签（可选）">
            <Select
              mode="tags"
              style={{ width: '100%' }}
              placeholder="输入标签名，回车添加"
              value={tags}
              onChange={setTags}
              options={existingTags.map(t => ({ label: t, value: t }))}
            />
          </Form.Item>
        </Form>
      </Space>
    </Modal>
  )
}
