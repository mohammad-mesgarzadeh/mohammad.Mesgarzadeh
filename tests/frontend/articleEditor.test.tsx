import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ArticleEditor } from '@/features/admin/blog/components/ArticleEditor'
import { isEditorContentEmpty } from '@/features/admin/blog/components/editorUtils'
import type { BlogContent } from '@/features/blog/types'

beforeAll(() => {
  if (typeof Range !== 'undefined') {
    if (!Range.prototype.getClientRects) {
      Range.prototype.getClientRects = function getClientRects() {
        return {
          length: 0,
          item: () => null,
          [Symbol.iterator]: function* iterator() {},
        } as unknown as DOMRectList
      }
    }
    if (!Range.prototype.getBoundingClientRect) {
      Range.prototype.getBoundingClientRect = function getBoundingClientRect() {
        return {
          x: 0,
          y: 0,
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        } as DOMRect
      }
    }
  }
})

vi.mock('@/features/admin/media/components/MediaPicker', () => ({
  MediaPicker: ({
    open,
    onSelect,
  }: {
    open: boolean
    onSelect: (media: Record<string, unknown>) => void
  }) =>
    open ? (
      <button
        type="button"
        onClick={() =>
          onSelect({
            id: 42,
            publicToken: 'a'.repeat(32),
            originalFilename: 'photo.jpg',
            altText: 'Picked image alt',
            caption: null,
            width: 1200,
            height: 800,
            variants: {
              thumb: { url: '/media/' + 'a'.repeat(32) + '/thumb' },
              medium: { url: '/media/' + 'a'.repeat(32) + '/medium' },
              large: { url: '/media/' + 'a'.repeat(32) + '/large' },
            },
          })
        }
      >
        Pick test image
      </button>
    ) : null,
}))

const content: BlogContent = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Editor heading' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Hello editor' }] },
  ],
}

describe('article editor', () => {
  it('detects empty content accurately', () => {
    expect(isEditorContentEmpty({ type: 'doc', content: [] })).toBe(true)
    expect(isEditorContentEmpty({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe(true)
    expect(isEditorContentEmpty(content)).toBe(false)
    expect(
      isEditorContentEmpty({
        type: 'doc',
        content: [{ type: 'image', attrs: { src: 'https://example.com/a.png' } }],
      }),
    ).toBe(false)
  })

  it('renders the toolbar and content, and emits updated JSON through the toolbar', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<ArticleEditor content={content} onChange={onChange} />)

    expect(await screen.findByText('Hello editor')).toBeInTheDocument()
    const toolbar = screen.getByRole('toolbar', { name: 'Article formatting' })
    expect(toolbar).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bold' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Insert table' })).toBeInTheDocument()
    expect(screen.getByLabelText('Article content')).toBeInTheDocument()

    const heading2 = screen.getByRole('button', { name: 'Heading 2' })
    expect(heading2).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Heading 3' }))
    await waitFor(() => expect(onChange).toHaveBeenCalled())
    const updated = onChange.mock.calls[0]?.[0] as BlogContent
    expect(
      updated.content?.some((node) => node.type === 'heading' && node.attrs?.level === 3),
    ).toBe(true)
  })

  it('inserts a selected Media Library image with stable media attributes', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<ArticleEditor content={content} onChange={onChange} />)
    await screen.findByText('Hello editor')

    await user.click(screen.getByRole('button', { name: 'Insert image' }))
    await user.click(screen.getByRole('button', { name: 'Choose from Media Library' }))
    await user.click(await screen.findByRole('button', { name: 'Pick test image' }))

    await waitFor(() => expect(onChange).toHaveBeenCalled())
    const updated = onChange.mock.calls[0]?.[0] as BlogContent
    const image = updated.content?.find((node) => node.type === 'image')
    expect(image?.attrs?.src).toBe('/media/' + 'a'.repeat(32) + '/large')
    expect(image?.attrs?.alt).toBe('Picked image alt')
    expect(image?.attrs?.mediaId).toBe(42)
    expect(image?.attrs?.mediaToken).toBe('a'.repeat(32))
    expect(image?.attrs?.width).toBe(1200)
    expect(image?.attrs?.height).toBe(800)
  })
})
