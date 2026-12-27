import type { BlogContent, TiptapNode } from '@/features/blog/types'

export const EMPTY_DOCUMENT: BlogContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
}

function hasContent(node: TiptapNode): boolean {
  if (typeof node.text === 'string' && node.text.trim() !== '') {
    return true
  }
  if (node.type === 'image' || node.type === 'horizontalRule') {
    return true
  }
  const children = Array.isArray(node.content) ? node.content : []
  return children.some((child) => hasContent(child))
}

export function isEditorContentEmpty(content: BlogContent | null | undefined): boolean {
  if (!content || !Array.isArray(content.content) || content.content.length === 0) {
    return true
  }
  return !content.content.some((node) => hasContent(node))
}
