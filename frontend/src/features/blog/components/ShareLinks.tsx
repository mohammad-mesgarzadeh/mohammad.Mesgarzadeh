import { useState } from 'react'
import { Check, Link2, Linkedin, Twitter } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { absoluteUrl } from '@/lib/seo'
import { useLocale } from '@/i18n/LocaleProvider'

export function ShareLinks({ slug, title }: { slug: string; title: string }) {
  const { t } = useTranslation('blog')
  const { to } = useLocale()
  const [copied, setCopied] = useState(false)
  const url = absoluteUrl(to(`/blog/${slug}`))

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
        {t('share')}
      </span>
      <button
        type="button"
        onClick={() => void copyLink()}
        className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
      >
        {copied ? (
          <Check aria-hidden className="size-3.5" />
        ) : (
          <Link2 aria-hidden className="size-3.5" />
        )}
        {copied ? t('linkCopied') : t('copyLink')}
      </button>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
      >
        <Twitter aria-hidden className="size-3.5" />X
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
      >
        <Linkedin aria-hidden className="size-3.5" />
        LinkedIn
      </a>
    </div>
  )
}
