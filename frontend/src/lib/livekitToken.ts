/**
 * Génère un JWT LiveKit (HS256) — utilisé UNIQUEMENT en mode mocks.
 * En production, c'est le backend Laravel qui signe le jeton
 * (POST /missions/{id}/call-token) ; le front ne détient jamais de secret.
 * Clé de dev alignée sur `livekit-server --keys` lancé en local.
 */
const API_KEY = 'relaisdev'
const API_SECRET = '0123456789abcdef0123456789abcdef01234567'

const b64u = (data: string | ArrayBuffer): string => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function livekitToken(opts: { identity: string; name: string; room: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = b64u(JSON.stringify({
    iss: API_KEY,
    sub: opts.identity,
    name: opts.name,
    nbf: now - 10,
    exp: now + 600, // 10 min — suffisant pour un appel
    video: { roomJoin: true, room: opts.room },
  }))
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(API_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${header}.${payload}`))
  return `${header}.${payload}.${b64u(sig)}`
}
