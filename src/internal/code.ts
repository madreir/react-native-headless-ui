export type CodeType = 'numeric' | 'alphanumeric'

export function codeLength(value: number) {
  return Number.isFinite(value) ? Math.min(128, Math.max(1, Math.trunc(value))) : 6
}

// Common number-pad keyboards insert local digits. Normalize before truncating a paste.
export function asciiDigits(text: string) {
  return text.replace(/[٠-٩۰-۹０-９]/g, (digit) => {
    const n = digit.charCodeAt(0)
    return String(n - (n >= 0xff10 ? 0xff10 : n >= 0x6f0 ? 0x6f0 : 0x660))
  })
}

export function normalizeCode(text: string, length: number, type: CodeType = 'numeric') {
  const ascii = asciiDigits(text)
  const clean = type === 'numeric' ? ascii.replace(/[^0-9]/g, '') : ascii.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  return clean.slice(0, length)
}
