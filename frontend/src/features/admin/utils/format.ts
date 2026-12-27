import { services } from '@/data/services'
import i18n from '@/i18n'
import type { MessageStatus } from '@/features/admin/api/types'

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat(i18n.language === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat(i18n.language === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US', {
    dateStyle: 'medium',
  }).format(date)
}

export function initialsOf(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0)
  const first = parts[0]?.[0] ?? ''
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : ''
  return `${first}${second}`.toUpperCase() || 'A'
}

export function serviceLabel(serviceId: string): string {
  const match = services.find((service) => service.id === serviceId)
  if (match) {
    return match.title
  }
  return serviceId
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export const MESSAGE_STATUSES: MessageStatus[] = ['new', 'read', 'archived']

export function messageStatusLabel(status: MessageStatus): string {
  switch (status) {
    case 'new':
      return i18n.t('admin:statuses.new')
    case 'read':
      return i18n.t('admin:statuses.read')
    case 'archived':
      return i18n.t('admin:statuses.archived')
  }
}
