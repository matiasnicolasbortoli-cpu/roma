import sharp from 'sharp'
const [sal, ...f] = process.argv.slice(2), W = 390
const ims = await Promise.all(f.map(async x => { const b = await sharp(`/tmp/roma-pruebas/${x}.png`).resize(W).toBuffer(); const h = Math.min((await sharp(b).metadata()).height, 1700); return { b: await sharp(b).extract({ left: 0, top: 0, width: W, height: h }).toBuffer(), h } }))
await sharp({ create: { width: ims.length * (W + 12), height: Math.max(...ims.map(i => i.h)), channels: 3, background: '#888' } }).composite(ims.map((i, k) => ({ input: i.b, left: k * (W + 12), top: 0 }))).png().toFile(`/tmp/roma-pruebas/${sal}.png`)
