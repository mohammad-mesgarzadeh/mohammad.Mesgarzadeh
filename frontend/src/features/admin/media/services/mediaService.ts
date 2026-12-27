import { adminApiRequest, adminApiUpload } from '@/features/admin/api/client'
import type { MediaItem, MediaMetadataPayload, MediaPage, MediaQuery } from '../types'

function buildQuery(params: MediaQuery): string {
  const search = new URLSearchParams()
  if (params.page !== undefined) {
    search.set('page', String(params.page))
  }
  if (params.perPage !== undefined) {
    search.set('perPage', String(params.perPage))
  }
  if (params.search && params.search.trim() !== '') {
    search.set('search', params.search.trim())
  }
  if (params.mimeType) {
    search.set('mimeType', params.mimeType)
  }
  if (params.sort) {
    search.set('sort', params.sort)
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export function listMedia(params: MediaQuery): Promise<MediaPage> {
  return adminApiRequest<MediaPage>(`/api/admin/media${buildQuery(params)}`)
}

export function getMedia(id: string | number): Promise<MediaItem> {
  return adminApiRequest<{ media: MediaItem }>(
    `/api/admin/media/${encodeURIComponent(String(id))}`,
  ).then((data) => data.media)
}

export function updateMedia(
  id: string | number,
  payload: MediaMetadataPayload,
): Promise<MediaItem> {
  return adminApiRequest<{ media: MediaItem }>(
    `/api/admin/media/${encodeURIComponent(String(id))}`,
    { method: 'PATCH', body: payload, csrf: true },
  ).then((data) => data.media)
}

export function deleteMedia(id: string | number): Promise<void> {
  return adminApiRequest<{ deleted: boolean }>(
    `/api/admin/media/${encodeURIComponent(String(id))}`,
    { method: 'DELETE', csrf: true },
  ).then(() => undefined)
}

export function uploadMediaFile(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<MediaItem> {
  const formData = new FormData()
  formData.append('files[]', file, file.name)
  return adminApiUpload<{ media: MediaItem[] }>('/api/admin/media', formData, {
    csrf: true,
    onProgress,
  }).then((data) => {
    const uploaded = data.media[0]
    if (!uploaded) {
      throw new Error('The upload did not return media metadata.')
    }
    return uploaded
  })
}
