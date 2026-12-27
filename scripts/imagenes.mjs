// Convierte una carpeta de fotos en un archivo que la app importa SIN borrar lo que ya hay.
// Uso: npm run imagenes -- "ruta/de/la/carpeta" [salida.zip]
import { readdirSync, writeFileSync } from 'node:fs'
import { join, parse } from 'node:path'
import sharp from 'sharp'
import { zipSync, strToU8 } from 'fflate'

const [carpeta, salida = 'imagenes-vision.zip'] = process.argv.slice(2)
if (!carpeta) { console.error('Falta la carpeta. Ejemplo: npm run imagenes -- "C:/Fotos/vision"'); process.exit(1) }
const fotos = readdirSync(carpeta).filter(f => /\.(jpe?g|png|webp|avif|gif|tiff?)$/i.test(f)).sort()
if (!fotos.length) { console.error('No hay fotos (JPG, PNG, WEBP) en esa carpeta.'); process.exit(1) }
const zip = {}, imagenes = []
for (const [i, f] of fotos.entries()) {
  try {
    const datos = await sharp(join(carpeta, f)).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fff' }).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
    const archivo = `imagenes/${i}.jpg`
    zip[archivo] = new Uint8Array(datos)
    imagenes.push({ archivo, titulo: parse(f).name.replace(/[_-]+/g, ' ') })
    console.log('✓', f)
  } catch (e) { console.log('✗', f, '(no se pudo leer)') }
}
zip['imagenes.json'] = strToU8(JSON.stringify({ app: 'app-objetivos', version: 1, imagenes }))
writeFileSync(salida, zipSync(zip, { level: 0 }))
console.log(`\n${imagenes.length} fotos en ${salida}. Pásalo al móvil e impórtalo desde Visión.`)
