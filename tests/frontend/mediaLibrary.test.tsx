import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MediaLibraryPage } from '@/features/admin/media/pages/MediaLibraryPage'
import { MediaDetailPage } from '@/features/admin/media/pages/MediaDetailPage'
import { MediaPicker } from '@/features/admin/media/components/MediaPicker'
import type { MediaItem, MediaPage } from '@/features/admin/media/types'

const mocks = vi.hoisted(() => ({
  listMedia: vi.fn(),
  getMedia: vi.fn(),
  updateMedia: vi.fn(),
  deleteMedia: vi.fn(),
  uploadMediaFile: vi.fn(),
}))

vi.mock('@/features/admin/media/services/mediaService', () => ({
  listMedia: mocks.listMedia,
  getMedia: mocks.getMedia,
  updateMedia: mocks.updateMedia,
  deleteMedia: mocks.deleteMedia,
  uploadMediaFile: mocks.uploadMediaFile,
}))

const item: MediaItem = {
  id: 1,
  publicToken: 'a'.repeat(32),
  originalFilename: 'workspace-photo.jpg',
  mimeType: 'image/jpeg',
  fileExtension: 'jpg',
  fileSize: 204800,
  width: 1200,
  height: 800,
  altText: 'Workspace photo',
  caption: 'Editorial caption',
  checksum: 'b'.repeat(64),
  variants: {
    thumb: { url: '/media/' + 'a'.repeat(32) + '/thumb', width: 320, height: 213, bytes: 10000 },
    medium: { url: '/media/' + 'a'.repeat(32) + '/medium', width: 640, height: 427, bytes: 30000 },
    large: { url: '/media/' + 'a'.repeat(32) + '/large', width: 1200, height: 800, bytes: 70000 },
  },
  publicUrl: '/media/' + 'a'.repeat(32) + '/large',
  createdAt: '2026-03-01 10:00:00',
  updatedAt: '2026-03-02 10:00:00',
}

const secondItem: MediaItem = {
  ...item,
  id: 2,
  publicToken: 'b'.repeat(32),
  originalFilename: 'diagram.png',
  mimeType: 'image/png',
  fileExtension: 'png',
  altText: null,
  caption: null,
  variants: {
    thumb: { url: '/media/' + 'b'.repeat(32) + '/thumb', width: 320, height: 320, bytes: 9000 },
    medium: { url: '/media/' + 'b'.repeat(32) + '/medium', width: 640, height: 640, bytes: 20000 },
    large: { url: '/media/' + 'b'.repeat(32) + '/large', width: 1000, height: 1000, bytes: 50000 },
  },
  publicUrl: '/media/' + 'b'.repeat(32) + '/large',
}

const page: MediaPage = {
  media: [item, secondItem],
  pagination: {
    page: 1,
    perPage: 24,
    total: 2,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
}

function resetMocks() {
  for (const mock of Object.values(mocks)) {
    mock.mockReset()
  }
  mocks.listMedia.mockResolvedValue(page)
}

function renderLibrary() {
  return render(
    <MemoryRouter initialEntries={['/admin/media']}>
      <MediaLibraryPage />
    </MemoryRouter>,
  )
}

describe('media library', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('shows images with metadata and supports search, MIME filter, and pagination controls', async () => {
    const user = userEvent.setup()
    renderLibrary()

    expect(screen.getByText('Loading media…')).toBeInTheDocument()
    expect(await screen.findByText('workspace-photo.jpg')).toBeInTheDocument()
    expect(screen.getByText('diagram.png')).toBeInTheDocument()
    expect(screen.getAllByText('1200 × 800 · 200.0 KB').length).toBeGreaterThanOrEqual(1)
    const thumb = screen.getByRole('img', { name: 'Workspace photo' })
    expect(thumb).toHaveAttribute('src', item.variants.thumb.url)

    await user.type(screen.getByLabelText('Search'), 'workspace')
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    await waitFor(() =>
      expect(mocks.listMedia).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'workspace', page: 1 }),
      ),
    )

    await user.selectOptions(screen.getByLabelText('File type'), 'image/png')
    await waitFor(() =>
      expect(mocks.listMedia).toHaveBeenLastCalledWith(
        expect.objectContaining({ mimeType: 'image/png' }),
      ),
    )
  })

  it('uploads multiple files with progress, reloads, and reports validation errors', async () => {
    mocks.uploadMediaFile.mockImplementation(
      async (file: File, onProgress?: (percent: number) => void) => {
        onProgress?.(50)
        onProgress?.(100)
        return { ...item, originalFilename: file.name }
      },
    )
    const { container } = renderLibrary()
    await screen.findByText('workspace-photo.jpg')

    const input = screen.getByLabelText('Choose image files')
    const fileA = new File(['a'], 'one.png', { type: 'image/png' })
    const fileB = new File(['b'], 'two.jpg', { type: 'image/jpeg' })
    fireEvent.change(input, { target: { files: [fileA, fileB] } })

    await waitFor(() => expect(mocks.uploadMediaFile).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getAllByText(/Uploaded/).length).toBeGreaterThanOrEqual(2))
    expect(container.querySelector('[role="progressbar"]')).toBeInTheDocument()

    const svg = new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' })
    fireEvent.change(input, { target: { files: [svg] } })
    expect(
      await screen.findByText(/only JPEG, PNG, and WebP images are supported/i),
    ).toBeInTheDocument()
    expect(mocks.uploadMediaFile).toHaveBeenCalledTimes(2)
  })

  it('shows an empty state when no images exist', async () => {
    mocks.listMedia.mockResolvedValue({
      media: [],
      pagination: {
        page: 1,
        perPage: 24,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    })
    renderLibrary()
    expect(await screen.findByText('No images yet')).toBeInTheDocument()
  })
})

describe('media picker', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('searches, selects an image, and returns it', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    render(<MediaPicker open onOpenChange={onOpenChange} onSelect={onSelect} />)

    expect(
      await screen.findByRole('button', { name: 'Select workspace-photo.jpg' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Select workspace-photo.jpg' }))
    expect(screen.getByText(/Alt: Workspace photo/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Use this image' }))

    expect(onSelect).toHaveBeenCalledWith(item)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('uploads a new image from inside the picker', async () => {
    mocks.uploadMediaFile.mockResolvedValue(item)
    render(<MediaPicker open onOpenChange={() => undefined} onSelect={() => undefined} />)
    await screen.findByRole('button', { name: 'Select workspace-photo.jpg' })

    const file = new File(['a'], 'new.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Upload new image files'), { target: { files: [file] } })
    await waitFor(() =>
      expect(mocks.uploadMediaFile).toHaveBeenCalledWith(file, expect.any(Function)),
    )
  })
})

describe('media detail', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('updates metadata and deletes unused media after confirmation', async () => {
    mocks.getMedia.mockResolvedValue({ ...item, usage: [] })
    mocks.updateMedia.mockResolvedValue({ ...item, altText: 'Updated alt text', usage: [] })
    mocks.deleteMedia.mockResolvedValue(undefined)
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/admin/media/1']}>
        <Routes>
          <Route path="/admin/media/:id" element={<MediaDetailPage />} />
          <Route path="/admin/media" element={<div>Media library page</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'workspace-photo.jpg' })).toBeInTheDocument()
    const alt = screen.getByLabelText('Alt text')
    await user.clear(alt)
    await user.type(alt, 'Updated alt text')
    await user.click(screen.getByRole('button', { name: 'Save metadata' }))
    await waitFor(() =>
      expect(mocks.updateMedia).toHaveBeenCalledWith(1, {
        altText: 'Updated alt text',
        caption: 'Editorial caption',
      }),
    )
    expect(await screen.findByText('Metadata saved.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /delete image/i }))
    expect(screen.getByText(/delete this image permanently/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }))
    await waitFor(() => expect(mocks.deleteMedia).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Media library page')).toBeInTheDocument()
  })

  it('shows usage warnings and disables deletion for referenced images', async () => {
    mocks.getMedia.mockResolvedValue({
      ...item,
      usage: [
        {
          articleId: 12,
          title: 'Media reference test',
          slug: 'media-reference-test',
          status: 'published',
          locations: ['cover', 'content'],
        },
      ],
    })
    render(
      <MemoryRouter initialEntries={['/admin/media/1']}>
        <Routes>
          <Route path="/admin/media/:id" element={<MediaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText(/used by 1 article/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Media reference test' })).toHaveAttribute(
      'href',
      '/admin/posts/12/edit',
    )
    expect(screen.getByRole('button', { name: /delete image/i })).toBeDisabled()
    expect(
      screen.getByText(/delete is disabled while the image is referenced/i),
    ).toBeInTheDocument()
  })
})
