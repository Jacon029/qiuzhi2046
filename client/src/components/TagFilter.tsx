import { useState } from 'react'
import { Menu, Input, Dropdown, Modal, message } from 'antd'
import { TagOutlined, SearchOutlined, DeleteOutlined, EditOutlined, EllipsisOutlined } from '@ant-design/icons'
import type { TagInfo } from '../types'
import * as api from '../services/api'

interface Props {
  tags: TagInfo[]
  selected: string | undefined
  onSelect: (tag: string | undefined) => void
  onTagsChanged: () => void  // 通知父组件刷新
}

export default function TagFilter({ tags, selected, onSelect, onTagsChanged }: Props) {
  const [filterText, setFilterText] = useState('')
  const [renameModalOpen, setRenameModalOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState('')
  const [newName, setNewName] = useState('')

  const filteredTags = filterText.trim()
    ? tags.filter(t => t.name.toLowerCase().includes(filterText.toLowerCase()))
    : tags

  const handleDeleteTag = async (name: string) => {
    try {
      await api.deleteTag(name)
      message.success(`已删除标签「${name}」`)
      if (selected === name) onSelect(undefined)
      onTagsChanged()
    } catch {
      message.error('删除失败')
    }
  }

  const openRename = (name: string) => {
    setRenameTarget(name)
    setNewName(name)
    setRenameModalOpen(true)
  }

  const handleRename = async () => {
    const trimmed = newName.trim()
    if (!trimmed || trimmed === renameTarget) {
      setRenameModalOpen(false)
      return
    }
    try {
      await api.renameTag(renameTarget, trimmed)
      message.success(`已重命名为「${trimmed}」`)
      if (selected === renameTarget) onSelect(trimmed)
      setRenameModalOpen(false)
      onTagsChanged()
    } catch {
      message.error('重命名失败')
    }
  }

  const items = [
    {
      key: '__all__',
      icon: <TagOutlined />,
      label: `全部收藏${tags.length > 0 ? ` (${tags.reduce((s, t) => s + t.count, 0)})` : ''}`,
    },
    ...filteredTags.map(t => ({
      key: t.name,
      label: (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {t.name}
            <span style={{ color: '#999', fontSize: 12, marginLeft: 4 }}>{t.count}</span>
          </span>
          <Dropdown
            menu={{
              items: [
                { key: 'rename', label: '重命名', icon: <EditOutlined />, onClick: () => openRename(t.name) },
                { key: 'delete', label: '删除', icon: <DeleteOutlined />, danger: true, onClick: () => handleDeleteTag(t.name) },
              ],
            }}
            trigger={['click']}
          >
            <EllipsisOutlined
              style={{ fontSize: 12, padding: '2px 4px', color: '#bbb' }}
              onClick={e => e.stopPropagation()}
            />
          </Dropdown>
        </div>
      ),
    })),
  ]

  return (
    <div>
      <div style={{ padding: '0 16px 8px' }}>
        <Input
          size="small"
          prefix={<SearchOutlined />}
          placeholder="筛选标签…"
          value={filterText}
          onChange={e => setFilterText(e.target.value)}
          allowClear
        />
      </div>

      <Menu
        mode="inline"
        selectedKeys={selected ? [selected] : ['__all__']}
        style={{ borderInlineEnd: 'none' }}
        items={items}
        onClick={({ key }) => {
          onSelect(key === '__all__' ? undefined : key)
        }}
      />

      {filterText.trim() && filteredTags.length === 0 && (
        <div style={{ padding: '8px 24px', color: '#999', fontSize: 12 }}>
          没有匹配的标签
        </div>
      )}

      <Modal
        title="重命名标签"
        open={renameModalOpen}
        onOk={handleRename}
        onCancel={() => setRenameModalOpen(false)}
        okText="确认"
        cancelText="取消"
        destroyOnClose
      >
        <Input
          placeholder="输入新名称"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onPressEnter={handleRename}
          autoFocus
        />
      </Modal>
    </div>
  )
}
