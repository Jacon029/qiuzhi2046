import axios from 'axios'
import * as cheerio from 'cheerio'
import { JSDOM } from 'jsdom'
import { Readability } from '@mozilla/readability'
import TurndownService from 'turndown'

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  emDelimiter: '*',
})

export interface ExtractResult {
  title: string
  markdownContent: string
  excerpt: string
}

function extractExcerpt(text: string, maxLen = 200): string {
  const plain = text
    .replace(/#{1,6}\s/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/>\s/g, '')
    .replace(/\n+/g, ' ')
    .trim()
  return plain.length > maxLen ? plain.slice(0, maxLen) + '…' : plain
}

/**
 * 抓取网页 URL，提取标题 + 正文转为 Markdown
 */
export async function extractContent(url: string): Promise<ExtractResult> {
  // 1. 抓取 HTML
  const response = await axios.get(url, {
    timeout: 15000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    },
    maxRedirects: 5,
    responseType: 'text',
    // 只接受 HTML 内容类型
    validateStatus: (status) => status < 400,
  })

  const contentType = String(response.headers['content-type'] || '')
  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
    throw new Error('非 HTML 网页：' + contentType)
  }

  const html = response.data as string
  if (!html || html.length < 100) {
    throw new Error('网页内容过短，可能为空白页或重定向页')
  }

  // 2. 用 cheerio 提取 title
  const $ = cheerio.load(html)
  const title = $('title').text().trim() || new URL(url).hostname

  // 3. 用 Readability 提取正文
  const doc = new JSDOM(html, { url })
  const reader = new Readability(doc.window.document)
  const article = reader.parse()

  if (!article || !article.content) {
    // 降级：取 body 文本
    const bodyText = $('body').text().trim().slice(0, 5000)
    return {
      title,
      markdownContent: bodyText || '（无法提取正文内容）',
      excerpt: extractExcerpt(bodyText),
    }
  }

  // 4. 用 turndown 转 Markdown
  let markdown = turndown.turndown(article.content)

  // 限制长度（保留前 50000 字符）
  if (markdown.length > 50000) {
    markdown = markdown.slice(0, 50000) + '\n\n> …（内容过长，已截断）'
  }

  return {
    title: article.title || title,
    markdownContent: markdown,
    excerpt: article.excerpt ? extractExcerpt(article.excerpt) : extractExcerpt(markdown),
  }
}
