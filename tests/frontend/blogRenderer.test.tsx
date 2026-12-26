import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StructuredContent } from '@/features/blog/content'
import { collectHeadings } from '@/features/blog/headings'
import type { BlogContent } from '@/features/blog/types'

const doc: BlogContent = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Introduction' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Hello ' },
        { type: 'text', text: 'world', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' and ' },
        {
          type: 'text',
          text: 'safe link',
          marks: [{ type: 'link', attrs: { href: 'https://example.com/docs' } }],
        },
        { type: 'text', text: ' ' },
        {
          type: 'text',
          text: 'unsafe link',
          marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
        },
      ],
    },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Details' }] },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'First item' }] }],
        },
      ],
    },
    {
      type: 'codeBlock',
      attrs: { language: 'js' },
      content: [{ type: 'text', text: 'const value = 42' }],
    },
    {
      type: 'image',
      attrs: {
        src: 'media/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/medium.webp',
        alt: 'Static diagram',
        width: 640,
        height: 480,
        mediaToken: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      },
    },
    {
      type: 'paragraph',
      content: [{ type: 'text', text: '<script>alert("xss")</script>' }],
    },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableHeader',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Name' }] }],
            },
            {
              type: 'tableCell',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Value' }] }],
            },
          ],
        },
      ],
    },
  ],
}

describe('structured blog content', () => {
  it('collects headings in order with stable ids', () => {
    expect(collectHeadings(doc)).toEqual([
      { id: 'article-heading-0', level: 1, text: 'Introduction' },
      { id: 'article-heading-1', level: 2, text: 'Details' },
    ])
    expect(collectHeadings(undefined)).toEqual([])
  })

  it('renders safe rich text elements without injecting HTML', () => {
    const { container } = render(<StructuredContent content={doc} />)

    const heading = screen.getByRole('heading', { level: 2, name: 'Introduction' })
    expect(heading).toHaveAttribute('id', 'article-heading-0')
    expect(screen.getByRole('heading', { level: 3, name: 'Details' })).toHaveAttribute(
      'id',
      'article-heading-1',
    )
    expect(screen.getByText('world').tagName).toBe('STRONG')
    expect(screen.getByRole('listitem')).toHaveTextContent('First item')
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('columnheader')).toHaveTextContent('Name')

    const safeLink = screen.getByRole('link', { name: 'safe link' })
    expect(safeLink).toHaveAttribute('href', 'https://example.com/docs')
    expect(safeLink).toHaveAttribute('rel', 'noopener noreferrer nofollow')

    expect(screen.queryByRole('link', { name: 'unsafe link' })).not.toBeInTheDocument()
    expect(screen.getByText(/unsafe link/)).toBeInTheDocument()

    expect(container.querySelector('script')).toBeNull()
    expect(screen.getByText('<script>alert("xss")</script>')).toBeInTheDocument()
    expect(container.querySelector('.article-code code')).toHaveClass('language-js')

    const image = screen.getByRole('img', { name: 'Static diagram' })
    expect(image).toHaveAttribute('src', '/media/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/medium.webp')
    expect(image).toHaveAttribute('width', '640')
    expect(image).toHaveAttribute('height', '480')
    expect(image).toHaveAttribute('loading', 'lazy')
  })
})
