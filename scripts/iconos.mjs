// Genera los PNG del icono a partir de public/icono.svg
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
const svg = readFileSync('public/icono.svg', 'utf8')
const lleno = svg.replace(' rx="112"', '')
const maskable = lleno.replace(`<g id="coliseo">`, `<g transform="translate(51 51) scale(.8)">`)
await sharp(Buffer.from(svg)).resize(192).png().toFile('public/icono-192.png')
await sharp(Buffer.from(svg)).resize(512).png().toFile('public/icono-512.png')
await sharp(Buffer.from(lleno)).resize(180).png().toFile('public/icono-180.png')
await sharp(Buffer.from(maskable)).resize(512).png().toFile('public/icono-maskable.png')
