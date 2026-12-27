export async function hashPin(pin: string, sal: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + pin))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}
