type ClassValue =
  | string
  | number
  | false
  | null
  | undefined
  | ClassValue[]
  | Record<string, boolean | null | undefined>

function appendClassNames(value: ClassValue, output: string[]): void {
  if (!value) {
    return
  }
  if (typeof value === 'string' || typeof value === 'number') {
    output.push(String(value))
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      appendClassNames(item, output)
    }
    return
  }
  for (const [key, enabled] of Object.entries(value)) {
    if (enabled) {
      output.push(key)
    }
  }
}

/**
 * Lightweight class name joiner for public pages.
 * Avoids pulling tailwind-merge into the main public bundle; admin/UI code that
 * needs conflict-aware merging continues to use `@/lib/cn`.
 */
export function cn(...inputs: ClassValue[]): string {
  const output: string[] = []
  for (const input of inputs) {
    appendClassNames(input, output)
  }
  return output.join(' ')
}
