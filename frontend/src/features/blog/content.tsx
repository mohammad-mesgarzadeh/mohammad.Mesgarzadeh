import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { highlightCode, type HastNode } from './highlight'
import { resolveAssetUrl } from './contentSource'
import { headingId } from './headings'
import type { BlogContent, TiptapMark, TiptapNode } from './types'

function textOfNode(node: TiptapNode): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }
  return (node.content ?? []).map((child) => textOfNode(child)).join('')
}

function renderHast(nodes: HastNode[] | undefined): ReactNode {
  if (!nodes) {
    return null
  }
  return nodes.map((node, index) => {
    if (node.type === 'text') {
      return <Fragment key={index}>{node.value ?? ''}</Fragment>
    }
    if (node.type !== 'element') {
      return null
    }
    const className = Array.isArray(node.properties?.className)
      ? (node.properties?.className as unknown[])
          .filter((value): value is string => typeof value === 'string')
          .join(' ')
      : undefined
    const children = renderHast(node.children)
    switch (node.tagName) {
      case 'span':
        return (
          <span key={index} className={className}>
            {children}
          </span>
        )
      case 'br':
        return <br key={index} />
      default:
        return <Fragment key={index}>{children}</Fragment>
    }
  })
}

function CodeBlock({ code, language }: { code: string; language: string | null }) {
  const [tree, setTree] = useState<HastNode | null>(null)

  useEffect(() => {
    let active = true
    setTree(null)
    if (!language) {
      return
    }
    void highlightCode(code, language).then((result) => {
      if (active && result) {
        setTree(result)
      }
    })
    return () => {
      active = false
    }
  }, [code, language])

  const content: ReactNode = tree ? renderHast(tree.children) : code
  return (
    <div className="article-code">
      {language ? (
        <span className="article-code-language" aria-hidden>
          {language}
        </span>
      ) : null}
      <pre>
        <code className={language ? `language-${language}` : undefined}>{content}</code>
      </pre>
    </div>
  )
}

function renderMarks(node: TiptapNode, children: ReactNode): ReactNode {
  if (!node.marks || node.marks.length === 0) {
    return children
  }
  return node.marks.reduce<ReactNode>((wrapped, mark: TiptapMark, index) => {
    switch (mark.type) {
      case 'bold':
        return <strong key={index}>{wrapped}</strong>
      case 'italic':
        return <em key={index}>{wrapped}</em>
      case 'strike':
        return <s key={index}>{wrapped}</s>
      case 'underline':
        return <u key={index}>{wrapped}</u>
      case 'code':
        return <code key={index}>{wrapped}</code>
      case 'link': {
        const href = typeof mark.attrs?.href === 'string' ? mark.attrs.href : ''
        if (!/^https?:\/\/|^mailto:/i.test(href)) {
          return wrapped
        }
        return (
          <a key={index} href={href} target="_blank" rel="noopener noreferrer nofollow">
            {wrapped}
          </a>
        )
      }
      default:
        return wrapped
    }
  }, children)
}

function renderNode(node: TiptapNode, headingRef: { index: number }, key: string): ReactNode {
  switch (node.type) {
    case 'paragraph':
      return (
        <p key={key}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </p>
      )
    case 'heading': {
      const rawLevel = Number(node.attrs?.level ?? 1)
      const level = Number.isFinite(rawLevel) ? Math.min(3, Math.max(1, rawLevel)) : 1
      const id = headingId(headingRef.index)
      headingRef.index += 1
      const children = (node.content ?? []).map((child, i) =>
        renderNode(child, headingRef, `${key}-${i}`),
      )
      if (level === 1) {
        return (
          <h2 key={key} id={id}>
            {children}
          </h2>
        )
      }
      if (level === 2) {
        return (
          <h3 key={key} id={id}>
            {children}
          </h3>
        )
      }
      return (
        <h4 key={key} id={id}>
          {children}
        </h4>
      )
    }
    case 'text':
      return <Fragment key={key}>{renderMarks(node, node.text ?? '')}</Fragment>
    case 'bulletList':
      return (
        <ul key={key}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </ul>
      )
    case 'orderedList': {
      const startRaw = Number(node.attrs?.start ?? 1)
      const start = Number.isFinite(startRaw) && startRaw > 1 ? startRaw : undefined
      return (
        <ol key={key} start={start}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </ol>
      )
    }
    case 'listItem':
      return (
        <li key={key}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </li>
      )
    case 'blockquote':
      return (
        <blockquote key={key}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </blockquote>
      )
    case 'codeBlock': {
      const language = typeof node.attrs?.language === 'string' ? node.attrs.language : null
      return <CodeBlock key={key} code={textOfNode(node)} language={language} />
    }
    case 'hardBreak':
      return <br key={key} />
    case 'horizontalRule':
      return <hr key={key} />
    case 'image': {
      const src = resolveAssetUrl(typeof node.attrs?.src === 'string' ? node.attrs.src : null)
      if (!src) {
        return null
      }
      const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : ''
      const title = typeof node.attrs?.title === 'string' ? node.attrs.title : undefined
      const width =
        typeof node.attrs?.width === 'number' && node.attrs.width > 0 ? node.attrs.width : undefined
      const height =
        typeof node.attrs?.height === 'number' && node.attrs.height > 0
          ? node.attrs.height
          : undefined
      return (
        <figure key={key} className="article-figure">
          <img
            src={src}
            alt={alt}
            title={title}
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
          />
          {title ? <figcaption>{title}</figcaption> : null}
        </figure>
      )
    }
    case 'table':
      return (
        <div key={key} className="article-table-wrap">
          <table>
            <tbody>
              {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
            </tbody>
          </table>
        </div>
      )
    case 'tableRow':
      return (
        <tr key={key}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </tr>
      )
    case 'tableHeader': {
      const colspan = typeof node.attrs?.colspan === 'number' ? node.attrs.colspan : undefined
      const rowspan = typeof node.attrs?.rowspan === 'number' ? node.attrs.rowspan : undefined
      return (
        <th key={key} colSpan={colspan} rowSpan={rowspan}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </th>
      )
    }
    case 'tableCell': {
      const colspan = typeof node.attrs?.colspan === 'number' ? node.attrs.colspan : undefined
      const rowspan = typeof node.attrs?.rowspan === 'number' ? node.attrs.rowspan : undefined
      return (
        <td key={key} colSpan={colspan} rowSpan={rowspan}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </td>
      )
    }
    case 'doc':
      return (
        <Fragment key={key}>
          {(node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))}
        </Fragment>
      )
    default:
      return (node.content ?? []).map((child, i) => renderNode(child, headingRef, `${key}-${i}`))
  }
}

export function StructuredContent({ content }: { content: BlogContent | undefined }) {
  const headingRef = { index: 0 }
  return (
    <div className="article-content">
      {(content?.content ?? []).map((node, index) => renderNode(node, headingRef, `node-${index}`))}
    </div>
  )
}
