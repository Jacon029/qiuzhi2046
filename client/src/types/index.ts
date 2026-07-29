// ============ 核心数据类型 ============

/** 抓取状态 */
export type FetchStatus = 'pending' | 'fetching' | 'success' | 'failed'

/** 收藏条目 */
export interface Bookmark {
  id: string
  url: string
  title: string
  /** 正文提取后的 Markdown 内容 */
  markdownContent: string
  /** 正文前 200 字摘要 */
  excerpt: string
  /** 域名（自动解析） */
  domain: string
  /** 抓取状态 */
  fetchStatus: FetchStatus
  /** 抓取失败时的错误信息 */
  fetchError: string
  /** 标签列表 */
  tags: string[]
  /** 收藏时间 */
  createdAt: string
  /** 最后更新时间 */
  updatedAt: string
}

/** 标签（含计数） */
export interface TagInfo {
  name: string
  count: number
}

/** 添加收藏的输入 */
export interface AddBookmarkInput {
  url: string
  tags?: string[]
}

/** 编辑收藏的输入 */
export interface UpdateBookmarkInput {
  title?: string
  tags?: string[]
}

/** 收藏列表查询参数 */
export interface BookmarkQuery {
  search?: string
  tag?: string
  page?: number
  limit?: number
}

/** 分页结果 */
export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
}
