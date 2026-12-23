/**
 * Mock account service: replace savePassword with a call to your own API.
 * Latency is fixed so the loader beat always lasts the same time.
 */
export const SAVE_LATENCY_MS = 600

export interface SaveResult {
  ok: boolean
  savedAt: Date
}

export function savePassword(_password: string): Promise<SaveResult> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve({ ok: true, savedAt: new Date() }), SAVE_LATENCY_MS)
  })
}
