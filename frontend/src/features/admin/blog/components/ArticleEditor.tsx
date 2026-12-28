import '@/features/admin/adminI18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { common, createLowlight } from 'lowlight'
import {
  Bold,
  Code,
  CornerDownLeft,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Rows3,
  Columns3,
  SquareCode,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import type { BlogContent } from '@/features/blog/types'
import { MediaPicker } from '@/features/admin/media/components/MediaPicker'
import { adminMediaUrl } from '@/features/admin/media/utils'
import type { MediaItem } from '@/features/admin/media/types'

const lowlight = createLowlight(common)

const MediaImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      mediaId: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute('data-media-id')
          return value && /^[0-9]+$/.test(value) ? Number.parseInt(value, 10) : null
        },
        renderHTML: (attributes) =>
          attributes.mediaId ? { 'data-media-id': String(attributes.mediaId) } : {},
      },
      mediaToken: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-media-token'),
        renderHTML: (attributes) =>
          typeof attributes.mediaToken === 'string' && attributes.mediaToken !== ''
            ? { 'data-media-token': attributes.mediaToken }
            : {},
      },
      width: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute('width')
          return value && /^[0-9]+$/.test(value) ? Number.parseInt(value, 10) : null
        },
        renderHTML: (attributes) => (attributes.width ? { width: String(attributes.width) } : {}),
      },
      height: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute('height')
          return value && /^[0-9]+$/.test(value) ? Number.parseInt(value, 10) : null
        },
        renderHTML: (attributes) =>
          attributes.height ? { height: String(attributes.height) } : {},
      },
    }
  },
  renderHTML({ HTMLAttributes }) {
    const attrs: Record<string, unknown> = { ...this.options.HTMLAttributes, ...HTMLAttributes }
    if (typeof attrs.src === 'string') {
      attrs.src = adminMediaUrl(attrs.src) ?? attrs.src
    }
    return ['img', attrs]
  },
})

function isSafeLink(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(url) || /^mailto:[^\s@]+@[^\s@]+\S+$/i.test(url)
}

function isSafeImageUrl(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(url) || /^\/(?!\/)\S*$/.test(url)
}

function ToolbarButton({
  label,
  onClick,
  active = false,
  disabled = false,
  children,
}: {
  label: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex size-8 items-center justify-center rounded-[var(--radius)] border text-ink transition-colors',
        active
          ? 'border-ink bg-ink text-paper'
          : 'border-transparent hover:border-line hover:bg-paper-deep',
        disabled && 'cursor-not-allowed opacity-40',
      )}
    >
      {children}
    </button>
  )
}

function Divider() {
  return <span aria-hidden className="mx-1 h-5 w-px bg-line" />
}

function EditorToolbar({
  editor,
  onOpenMediaPicker,
}: {
  editor: Editor
  onOpenMediaPicker: () => void
}) {
  const [panel, setPanel] = useState<'link' | 'image' | null>(null)
  const [linkUrl, setLinkUrl] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imageAlt, setImageAlt] = useState('')
  const [panelError, setPanelError] = useState<string | null>(null)

  const openLinkPanel = () => {
    if (panel === 'link') {
      setPanel(null)
      return
    }
    const previous = editor.getAttributes('link').href
    setLinkUrl(typeof previous === 'string' ? previous : '')
    setPanelError(null)
    setPanel('link')
  }

  const openImagePanel = () => {
    if (panel === 'image') {
      setPanel(null)
      return
    }
    setImageUrl('')
    setImageAlt('')
    setPanelError(null)
    setPanel('image')
  }

  const applyLink = () => {
    const url = linkUrl.trim()
    if (!isSafeLink(url)) {
      setPanelError('Enter a valid http, https, or mailto URL.')
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    setPanel(null)
    setPanelError(null)
  }

  const removeLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    setPanel(null)
  }

  const applyImage = () => {
    const url = imageUrl.trim()
    if (!isSafeImageUrl(url)) {
      setPanelError('Enter a valid http(s) image URL or a site-relative path.')
      return
    }
    editor
      .chain()
      .focus()
      .setImage({ src: url, alt: imageAlt.trim() || undefined })
      .run()
    setPanel(null)
    setPanelError(null)
  }

  return (
    <div className="border-b border-line bg-paper">
      <div
        role="toolbar"
        aria-label="Article formatting"
        className="flex flex-wrap items-center gap-0.5 p-2"
      >
        <ToolbarButton
          label="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
        >
          <Undo2 aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
        >
          <Redo2 aria-hidden className="size-4" />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Paragraph"
          active={editor.isActive('paragraph') && !editor.isActive('heading')}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          <Pilcrow aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 1"
          active={editor.isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 2"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 3"
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 aria-hidden className="size-4" />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Strikethrough"
          active={editor.isActive('strike')}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Inline code"
          active={editor.isActive('code')}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code aria-hidden className="size-4" />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Bullet list"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Ordered list"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Blockquote"
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Code block"
          active={editor.isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <SquareCode aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Horizontal rule"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Line break"
          onClick={() => editor.chain().focus().setHardBreak().run()}
        >
          <CornerDownLeft aria-hidden className="size-4" />
        </ToolbarButton>
        <Divider />
        <ToolbarButton label="Add link" active={editor.isActive('link')} onClick={openLinkPanel}>
          <Link2 aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton label="Remove link" onClick={removeLink} disabled={!editor.isActive('link')}>
          <Unlink aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton label="Insert image" onClick={openImagePanel}>
          <ImageIcon aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Insert table"
          active={editor.isActive('table')}
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <TableIcon aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Add row"
          onClick={() => editor.chain().focus().addRowAfter().run()}
          disabled={!editor.isActive('table')}
        >
          <Rows3 aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Add column"
          onClick={() => editor.chain().focus().addColumnAfter().run()}
          disabled={!editor.isActive('table')}
        >
          <Columns3 aria-hidden className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Delete table"
          onClick={() => editor.chain().focus().deleteTable().run()}
          disabled={!editor.isActive('table')}
        >
          <Trash2 aria-hidden className="size-4" />
        </ToolbarButton>
      </div>

      {panel === 'link' ? (
        <div className="flex flex-wrap items-end gap-2 border-t border-line px-3 py-2.5">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="editor-link-url" className="block text-xs font-semibold text-ink">
              Link URL
            </label>
            <input
              id="editor-link-url"
              type="url"
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://example.com"
              className="mt-1 h-9 w-full rounded-[var(--radius)] border border-line bg-surface px-2.5 text-sm text-ink"
            />
          </div>
          <button
            type="button"
            onClick={applyLink}
            className="h-9 rounded-[var(--radius)] bg-ink px-3 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
          >
            Apply link
          </button>
          <button
            type="button"
            onClick={() => setPanel(null)}
            className="h-9 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink"
          >
            Cancel
          </button>
          {panelError ? (
            <p role="alert" className="w-full text-xs text-destructive">
              {panelError}
            </p>
          ) : null}
        </div>
      ) : null}

      {panel === 'image' ? (
        <div className="flex flex-wrap items-end gap-2 border-t border-line px-3 py-2.5">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="editor-image-url" className="block text-xs font-semibold text-ink">
              Image URL
            </label>
            <input
              id="editor-image-url"
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="https://example.com/image.png"
              className="mt-1 h-9 w-full rounded-[var(--radius)] border border-line bg-surface px-2.5 text-sm text-ink"
            />
          </div>
          <div className="min-w-[180px] flex-1">
            <label htmlFor="editor-image-alt" className="block text-xs font-semibold text-ink">
              Alt text
            </label>
            <input
              id="editor-image-alt"
              type="text"
              value={imageAlt}
              onChange={(event) => setImageAlt(event.target.value)}
              maxLength={300}
              className="mt-1 h-9 w-full rounded-[var(--radius)] border border-line bg-surface px-2.5 text-sm text-ink"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setPanel(null)
              onOpenMediaPicker()
            }}
            className="h-9 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink hover:border-ink"
          >
            Choose from Media Library
          </button>
          <button
            type="button"
            onClick={applyImage}
            className="h-9 rounded-[var(--radius)] bg-ink px-3 text-sm font-semibold text-paper hover:bg-accent hover:text-accent-ink"
          >
            Insert image URL
          </button>
          <button
            type="button"
            onClick={() => setPanel(null)}
            className="h-9 rounded-[var(--radius)] border border-line px-3 text-sm font-semibold text-ink"
          >
            Cancel
          </button>
          {panelError ? (
            <p role="alert" className="w-full text-xs text-destructive">
              {panelError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function ArticleEditor({
  content,
  onChange,
  error,
}: {
  content: BlogContent
  onChange: (content: BlogContent) => void
  error?: string | null
}) {
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const lastEmittedRef = useRef<string>(JSON.stringify(content))
  const [pickerOpen, setPickerOpen] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        protocols: ['http', 'https', 'mailto'],
      }),
      MediaImage.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder: 'Write the article content…' }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      CodeBlockLowlight.configure({ lowlight }),
    ],
    content,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Article content',
        class: 'focus:outline-none',
      },
    },
    onUpdate: ({ editor: current }) => {
      const json = current.getJSON() as BlogContent
      lastEmittedRef.current = JSON.stringify(json)
      onChangeRef.current(json)
    },
  })

  useEffect(() => {
    if (!editor) {
      return
    }
    const incoming = JSON.stringify(content)
    if (incoming !== lastEmittedRef.current) {
      lastEmittedRef.current = incoming
      editor.commands.setContent(content, false)
    }
  }, [content, editor])

  const text = editor?.getText() ?? ''
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length
  const characters = text.length
  const minutes = Math.max(1, Math.ceil(words / 200))

  return (
    <div>
      <div
        className={cn(
          'blog-editor overflow-hidden rounded-xl border bg-surface',
          error ? 'border-destructive' : 'border-line',
        )}
      >
        {editor ? (
          <EditorToolbar editor={editor} onOpenMediaPicker={() => setPickerOpen(true)} />
        ) : null}
        <EditorContent editor={editor} />
      </div>
      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Insert an image"
        onSelect={(media: MediaItem) => {
          editor
            ?.chain()
            .focus()
            .insertContent({
              type: 'image',
              attrs: {
                src: media.variants.large.url,
                alt: media.altText ?? media.caption ?? media.originalFilename,
                mediaId: media.id,
                mediaToken: media.publicToken,
                width: media.width,
                height: media.height,
              },
            })
            .run()
        }}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          {words} word{words === 1 ? '' : 's'} · {characters} character{characters === 1 ? '' : 's'}{' '}
          · ~{minutes} min read
        </span>
        {error ? (
          <span role="alert" className="text-destructive">
            {error}
          </span>
        ) : null}
      </div>
    </div>
  )
}
