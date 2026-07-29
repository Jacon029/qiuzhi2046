import { useState, useEffect } from 'react'
import { Modal, Select } from 'antd'
import { getTags } from '../services/api'
import type { TagInfo } from '../types'

interface Props {
  open: boolean
  currentTags: string[]
  onClose: () => void
  onSave: (tags: string[]) => void
}

export default function TagEditor({ open, currentTags, onClose, onSave }: Props) {
  const [tags, setTags] = useState<string[]>(currentTags)
  const [existingTags, setExistingTags] = useState<string[]>([])

  useEffect(() => {
    if (open) {
      setTags([...currentTags])
      getTags().then(t => setExistingTags(t.map((tg: TagInfo) => tg.name))).catch(() => {})
    }
  }, [open, currentTags])

  const handleOk = () => {
    onSave(tags)
    onClose()
  }

  return (
    <Modal
      title="编辑标签"
      open={open}
      onOk={handleOk}
      onCancel={onClose}
      okText="保存"
      cancelText="取消"
      destroyOnClose
    >
      <Select
        mode="tags"
        style={{ width: '100%' }}
        placeholder="输入标签名，回车添加"
        value={tags}
        onChange={setTags}
        options={existingTags.map(t => ({ label: t, value: t }))}
      />
    </Modal>
  )
}
