interface RevealObserverOptions {
  threshold: number
  rootMargin: string
}

interface RevealSubscription {
  onVisibility: (visible: boolean) => void
  once: boolean
}

type ObserverBucket = {
  observer: IntersectionObserver
  subscriptions: Map<Element, RevealSubscription>
}

const buckets = new Map<string, ObserverBucket>()

function getBucketKey(options: RevealObserverOptions): string {
  return `${options.threshold}|${options.rootMargin}`
}

function getBucket(options: RevealObserverOptions): ObserverBucket {
  const key = getBucketKey(options)
  let bucket = buckets.get(key)
  if (!bucket) {
    const subscriptions = new Map<Element, RevealSubscription>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const subscription = subscriptions.get(entry.target)
          if (!subscription) {
            continue
          }
          if (entry.isIntersecting) {
            subscription.onVisibility(true)
            if (subscription.once) {
              subscriptions.delete(entry.target)
              observer.unobserve(entry.target)
            }
          } else if (!subscription.once) {
            subscription.onVisibility(false)
          }
        }
        if (subscriptions.size === 0) {
          observer.disconnect()
          buckets.delete(key)
        }
      },
      { threshold: options.threshold, rootMargin: options.rootMargin },
    )
    bucket = { observer, subscriptions }
    buckets.set(key, bucket)
  }
  return bucket
}

/**
 * Subscribes an element to a shared IntersectionObserver bucket. Multiple
 * reveal components with the same threshold and rootMargin reuse one observer
 * and clean up automatically when no observed elements remain.
 */
export function observeReveal(
  element: Element,
  options: RevealObserverOptions,
  once: boolean,
  onVisibility: (visible: boolean) => void,
): () => void {
  const bucket = getBucket(options)
  bucket.subscriptions.set(element, { onVisibility, once })
  bucket.observer.observe(element)
  return () => {
    const current = buckets.get(getBucketKey(options))
    if (!current) {
      return
    }
    current.subscriptions.delete(element)
    current.observer.unobserve(element)
    if (current.subscriptions.size === 0) {
      current.observer.disconnect()
      buckets.delete(getBucketKey(options))
    }
  }
}
