import { abrir, importar, fotos, plan, tmp } from './comun.mjs'
const oscuro = process.argv[2] === 'oscuro', s = oscuro ? 'o' : 'c'
const { nav, p, errores } = await abrir({ hora: '2027-03-17T10:00:00', oscuro }), foto = (n, full) => p.screenshot({ path: `${tmp}/${s}-${n}.png`, fullPage: !!full })
await foto('0-inicio'); await importar(p, false); await foto('0-faltan'); await p.getByRole('button', { name: 'Ahora no' }).click(); await foto('1-hoy-vacio')
await p.evaluate(() => { location.hash = '/vision' }); await p.waitForTimeout(300); await foto('4-vision-vacia')
await p.locator('input[accept="image/*"]').setInputFiles(await fotos()); try { await p.locator('.pieza').nth(3).waitFor() } catch { console.log('FALLO FOTOS', await p.locator('.pieza').count(), await p.locator('.avisos').innerText(), await p.locator('.progreso').allInnerTexts(), errores, await p.evaluate(() => location.href + document.body.innerText.slice(0, 200))); process.exit(1) }
// Datos inventados solo en este navegador de prueba, para ver las gráficas llenas
await p.evaluate(async ({ plan, oscuro }) => { const db = await new Promise(r => { const q = indexedDB.open('app-objetivos'); q.onsuccess = () => r(q.result) }), tx = db.transaction(['marcas', 'registros', 'ajustes', 'vision'], 'readwrite')
  let n = 7; const az = () => (n = n * 16807 % 2147483647) / 2147483647, iso = d => d.toLocaleDateString('sv')
  const hab = plan.areas.flatMap(a => a.acciones).filter(a => a.tipo === 'habito' && ['F0', 'F1'].includes(a.desde))
  for (let i = 0; i < 60; i++) { const f = iso(new Date(2027, 2, 17 - i, 12)); if (az() < .2) continue
    for (const h of hab) if (az() < (/día/.test(h.frecuencia) ? .75 : .4)) tx.objectStore('marcas').put({ id: h.id + '|' + f, refId: h.id, clase: 'accion', fecha: f, valor: az() < .3 ? 'minimo' : 'hecho' })
    const r = (tipo, datos) => tx.objectStore('registros').put({ id: tipo + i, tipo, fecha: f, creado: i, datos }); r('peso', { valor: +(82 + i * .05 + az()).toFixed(1) }); r('sueno', { valor: 6 + Math.round(az() * 4) / 2 }); r('movil', { valor: +(4 + i / 30 + az()).toFixed(1) }); if (i % 2) r('negocio', { min: 105 }); if (i % 3 === 0) r('conversacion', { quien: 'x', resultado: 'Interesado' }); if (i % 4 === 0) r('ingles', { min: 25 }) }
  tx.objectStore('ajustes').put({ k: 'inicio', v: '2026-12-28' }); if (oscuro) tx.objectStore('ajustes').put({ k: 'tema', v: 'oscuro' })
  const q = tx.objectStore('vision').getAll(); q.onsuccess = () => q.result.forEach((v, i) => { v.titulo = ['Mi casa', 'Viajar juntos', '', 'Correr 5 km'][i]; v.frase = i ? '' : 'Con vistas al mar'; v.plazo = ['10 años', '2027', '3 años', '2027'][i]; tx.objectStore('vision').put(v) }); await new Promise(r => { tx.oncomplete = r }); db.close() }, { plan, oscuro })
await p.reload(); await p.waitForTimeout(600)
const ver = async (h, n, full = true) => { await p.evaluate(h => { location.hash = '/' + h }, h); await p.waitForTimeout(450); await foto(n, full); const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 390) console.log('✗ desborde', n, w) }
await ver('', '1-hoy', false); await foto('1-hoy-largo', true); await ver('plan', '2-plan'); await ver('plan/area/cuerpo', '2-area'); await ver('plan/accion/cuerpo-2', '2-accion'); await ver('plan/camino', '2-camino'); await ver('plan/base', '2-base'); await ver('registrar', '3-registrar')
await p.getByRole('button', { name: 'Carrera', exact: true }).click(); await p.waitForTimeout(400); await foto('3-carrera'); await p.keyboard.press('Escape'); await p.waitForTimeout(200)
await ver('vision', '4-vision'); await p.locator('.pieza').first().click(); await p.waitForTimeout(500); await foto('4-carrete'); await p.getByRole('button', { name: 'Editar', exact: true }).click(); await p.waitForTimeout(400); await foto('4-editar'); await p.reload()
await ver('informe', '5-informe'); await ver('informe/area/cuerpo', '5-area'); await ver('informe/semanal', '5-semanal'); await ver('informe/mensual', '5-mensual'); await ver('ajustes', '6-ajustes')
console.log(errores.length ? errores : 'capturas ' + s); await nav.close()
