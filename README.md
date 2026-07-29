# 📑 网址收藏夹

一个本地运行的 Web 应用：贴入网址即可收藏，自动抓取网页标题和正文，转为 Markdown 保存，支持分类/标签、关键词搜索，数据长期保存。

## 功能

1. **一键收藏** — 贴入网址，自动抓取网页标题
2. **正文转 Markdown** — 服务端使用 Mozilla Readability 提取正文，Turndown 转 Markdown
3. **标签管理** — 收藏支持打标签、分类筛选
4. **关键词搜索** — 搜索标题、URL、正文内容
5. **增删改查** — 编辑标题、标签，删除收藏
6. **数据持久化** — SQLite 存储，关闭重开数据不丢失

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | React 18 + TypeScript + Vite 5 + Ant Design 5 | SPA 应用 |
| 后端 | Express 4 + TypeScript | RESTful API |
| 数据库 | SQLite (sql.js) | 零配置，WebAssembly 实现 |
| 正文提取 | @mozilla/readability + cheerio | Reader View 同款算法 |
| HTML→MD | turndown | 成熟稳定 |

## 快速开始

### 环境要求

- Node.js >= 18

### 安装

```bash
# 安装根依赖
npm install

# 安装前后端依赖
npm run install:all
```

### 启动

```bash
# 方式一：同时启动前后端
npm run dev

# 方式二：分别启动
cd server && npm run dev    # 后端 → http://localhost:3001
cd client && npm run dev    # 前端 → http://localhost:5173
```

打开浏览器访问 `http://localhost:5173`

### 使用

1. 点击右上角「添加网址」
2. 贴入网页 URL（如 `https://example.com`）
3. 系统自动抓取标题、提取正文并转 Markdown
4. 点击卡片查看正文详情
5. 使用标签筛选、关键词搜索

## 项目结构

```
qiuzhi2046/
├── client/                  # React 前端
│   └── src/
│       ├── components/      # UI 组件
│       │   ├── AddBookmark.tsx    # 添加网址弹窗
│       │   ├── BookmarkCard.tsx   # 收藏卡片
│       │   ├── BookmarkDetail.tsx # 正文详情
│       │   ├── BookmarkList.tsx   # 列表 + 搜索
│       │   ├── Layout.tsx         # 主布局
│       │   ├── TagEditor.tsx      # 标签编辑
│       │   └── TagFilter.tsx      # 标签筛选
│       ├── services/
│       │   └── api.ts             # HTTP API 封装
│       └── types/
│           └── index.ts           # 类型定义
├── server/                  # Express 后端
│   └── src/
│       ├── routes/
│       │   └── bookmarks.ts       # CRUD 路由
│       ├── services/
│       │   ├── bookmarkService.ts # 数据库操作
│       │   └── extractor.ts       # URL 抓取 + 正文提取
│       ├── db.ts                  # SQLite 初始化
│       └── index.ts               # 服务入口
└── package.json              # 根配置
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/bookmarks` | 添加收藏（自动抓取） |
| GET | `/api/bookmarks` | 列表查询（支持 search/tag/page/limit） |
| GET | `/api/bookmarks/:id` | 单个详情 |
| PUT | `/api/bookmarks/:id` | 编辑标题/标签 |
| DELETE | `/api/bookmarks/:id` | 删除 |
| POST | `/api/bookmarks/:id/refetch` | 重新抓取 |
| GET | `/api/tags` | 标签列表 |

## 设计决策

### 为何服务端做正文提取？

浏览器直接 fetch 第三方网页会遇到 CORS 限制，无法读取 HTML 内容。服务端代理可以：
- 绕过 CORS
- 使用 Mozilla Readability 等成熟库
- 统一超时和错误处理

### 为何用 sql.js 而非 better-sqlite3？

sql.js 是 SQLite 的 WebAssembly 编译版本，纯 JS 实现，无需 node-gyp 编译原生模块。在 Windows 环境下避免了 Visual Studio 编译工具链的依赖问题。

### 主动放弃

1. 用户认证（个人本地工具）
2. Docker（本地运行即可）
3. 移动端适配（桌面优先）
4. 图片抓取（避免存储膨胀）
5. 全文搜索引擎（SQLite LIKE 足够）
6. PDF 导出
7. 浏览器扩展
