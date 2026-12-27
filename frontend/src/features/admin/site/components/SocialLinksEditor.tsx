import { Plus, Trash2 } from 'lucide-react'
import type { AdminSocialLink } from '../types'

const PLATFORMS = [
  'github',
  'linkedin',
  'twitter',
  'x',
  'instagram',
  'youtube',
  'dribbble',
  'behance',
  'email',
  'website',
  'facebook',
  'telegram',
]

const inputClass =
  'h-10 w-full rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none'

export function SocialLinksEditor({
  links,
  onChange,
}: {
  links: AdminSocialLink[]
  onChange: (links: AdminSocialLink[]) => void
}) {
  const update = (index: number, patch: Partial<AdminSocialLink>) => {
    onChange(links.map((link, i) => (i === index ? { ...link, ...patch } : link)))
  }
  return (
    <div className="space-y-2.5">
      {links.map((link, index) => (
        <div
          key={index}
          className="grid gap-2 rounded-lg border border-line bg-paper p-3 sm:grid-cols-[140px_minmax(0,1fr)_minmax(0,1.4fr)_auto]"
        >
          <label className="sr-only" htmlFor={`social-platform-${index}`}>
            Social platform
          </label>
          <select
            id={`social-platform-${index}`}
            value={link.platform}
            onChange={(event) => update(index, { platform: event.target.value })}
            className={inputClass}
          >
            {PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor={`social-label-${index}`}>
            Social link label
          </label>
          <input
            id={`social-label-${index}`}
            type="text"
            value={link.label}
            onChange={(event) => update(index, { label: event.target.value })}
            placeholder="Label"
            className={inputClass}
          />
          <label className="sr-only" htmlFor={`social-url-${index}`}>
            Social link URL
          </label>
          <input
            id={`social-url-${index}`}
            type="url"
            value={link.url}
            onChange={(event) => update(index, { url: event.target.value })}
            placeholder="https://…"
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => onChange(links.filter((_, i) => i !== index))}
            aria-label={`Remove social link ${index + 1}`}
            className="inline-flex h-10 items-center justify-center rounded-[var(--radius)] border border-line px-3 text-muted hover:border-destructive hover:text-destructive"
          >
            <Trash2 aria-hidden className="size-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={links.length >= 12}
        onClick={() =>
          onChange([...links, { platform: 'github', label: 'GitHub', url: 'https://' }])
        }
        className="inline-flex h-9 items-center gap-2 rounded-[var(--radius)] border border-line px-3 text-xs font-semibold text-ink hover:border-ink disabled:opacity-50"
      >
        <Plus aria-hidden className="size-3.5" />
        Add social link
      </button>
    </div>
  )
}
