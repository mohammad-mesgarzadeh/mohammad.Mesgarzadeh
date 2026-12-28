export interface HastNode {
  type: string
  value?: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

interface Highlighter {
  registered: (language: string) => boolean
  highlight: (language: string, code: string) => HastNode
}

let highlighterPromise: Promise<Highlighter> | null = null

function loadHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = import('lowlight').then(({ common, createLowlight }) => {
      const instance = createLowlight(common)
      return {
        registered: (language) => instance.registered(language),
        highlight: (language, code) => instance.highlight(language, code) as unknown as HastNode,
      }
    })
  }
  return highlighterPromise
}

export async function highlightCode(
  code: string,
  language: string | null,
): Promise<HastNode | null> {
  if (!language) {
    return null
  }
  try {
    const highlighter = await loadHighlighter()
    if (!highlighter.registered(language)) {
      return null
    }
    return highlighter.highlight(language, code)
  } catch {
    return null
  }
}
