const LADO_MAX = 1600

/** Reduce una foto a 1600 px de lado mayor y la guarda en JPEG. Respeta el giro de la cámara. */
export async function reducirImagen(f: Blob): Promise<{ datos: ArrayBuffer; mini: ArrayBuffer; mime: string; w: number; h: number }> {
  const url = URL.createObjectURL(f)
  try {
    const img = new Image()
    // onload en vez de decode(): decode() falla a veces con fotos grandes si el móvil va justo
    await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url })
    const sacar = (lado: number, calidad: number) => {
      const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k)
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h)
      // toDataURL en vez de toBlob: toBlob espera a que el móvil esté libre y puede tardar segundos
      const u = c.toDataURL('image/jpeg', calidad)
      c.width = c.height = 0 // libera memoria en iPhone
      if (!u.startsWith('data:image/jpeg')) throw new Error()
      return { datos: Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), x => x.charCodeAt(0)).buffer as ArrayBuffer, w, h }
    }
    const g = sacar(LADO_MAX, 0.84), m = sacar(720, 0.8) // la pequeña mantiene fluido el mural
    return { ...g, mini: m.datos, mime: 'image/jpeg' }
  } catch { throw new Error('No he podido abrir la imagen') }
  finally { URL.revokeObjectURL(url) }
}
