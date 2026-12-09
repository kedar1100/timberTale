const STORAGE_KEY = 'timber-tale-device-id'

function fingerprint() {
  const nav = window.navigator
  const screen = window.screen
  const parts = [
    nav.mimeTypes?.length ?? 0,
    nav.userAgent.replace(/\D+/g, ''),
    nav.plugins?.length ?? 0,
    screen.height,
    screen.width,
    screen.pixelDepth,
  ]
  return parts.join('')
}

export function getDeviceId() {
  const cached = localStorage.getItem(STORAGE_KEY)
  if (cached) return cached

  const id = fingerprint() || crypto.randomUUID()
  localStorage.setItem(STORAGE_KEY, id)
  return id
}
