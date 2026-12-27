import type { BlogContent, TiptapNode } from './types'

export interface ArticleHeading {
  id: string
  level: number
  text: string
}

function textOfNode(node: TiptapNode): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }
  return (node.content ?? []).map((child) => textOfNode(child)).join('')
}

export function headingId(index: number): string {
  return `article-heading-${index}`
}

export function collectHeadings(content: BlogContent | undefined): ArticleHeading[] {
  const headings: ArticleHeading[] = []
  let index = 0

  const visit = (node: TiptapNode) => {
    if (node.type === 'heading') {
      const level = Number(node.attrs?.level ?? 1)
      headings.push({
        id: headingId(index),
        level: Number.isFinite(level) ? Math.min(3, Math.max(1, level)) : 1,
        text: textOfNode(node),
      })
      index += 1
    }
    for (const child of node.content ?? []) {
      visit(child)
    }
  }

  for (const child of content?.content ?? []) {
    visit(child)
  }
  return headings
}
