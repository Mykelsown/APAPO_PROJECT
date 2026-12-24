export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\s+/g, '')
  if (!digits) return ''
  if (digits.startsWith('+') || digits.startsWith('0')) return digits
  if (/^\d{10}$/.test(digits)) return `+234${digits}`
  return digits
}

export function maskPhoneDisplay(raw: string): string {
  const d = raw.replace(/\D/g, '')
  const tail = d.slice(-4) || '••••'
  return `+234 ••• ••• ${tail}`
}

export function formatLockedUntil(details: unknown): string | null {
  if (!details || typeof details !== 'object') return null
  const lockedUntil = (details as { locked_until?: unknown }).locked_until
  if (typeof lockedUntil !== 'string') return null
  const dt = new Date(lockedUntil)
  if (Number.isNaN(dt.getTime())) return null
  return dt.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })
}
