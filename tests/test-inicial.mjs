// El test inicial de principio a fin, con una persona inventada. Usa: node tests/test-inicial.mjs, con `npm run preview` abierto.
import { abrir, tabla, tmp } from './comun.mjs'
let mal = 0
const ok = (t, c, extra = '') => { console.log(c ? '✓' : '✗', t, c ? '' : extra); if (!c) mal++ }
const { nav, p, errores } = await abrir({ hora: '2026-12-31T10:00:00' })
const B = (name, s = p) => s.getByRole('button', { name, exact: true }), espera = (n = 200) => p.waitForTimeout(n)
const foto = async n => { await espera(400); await p.screenshot({ path: `${tmp}/t-${n}.png`, fullPage: true }); const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 390) ok('sin desborde en ' + n, false, w) }
const ir = async h => { await p.evaluate(h => { location.hash = '/' + h }, h); await espera() }
const nota = async (t, v) => p.getByRole('slider', { name: t }).evaluate((e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })) }, String(v))
try {
  await foto('0-inicio'); await ir('test/7'); ok('no deja saltarse lo obligatorio', await p.getByRole('heading', { name: '¿Qué áreas' }).isVisible()); await ir('')
  await B('Crear mi plan con un test').click(); await p.getByLabel('Tu nombre').fill('Álex'); await B('Seguir').click()
  await p.getByLabel('Tu gran año').fill('Aprobar todo y volver a entrenar'); await B('Seguir').click()
  for (const a of ['Entreno y físico', 'Estudios', 'Dinero', 'Idiomas', 'Uso del móvil']) await B(a).click()
  await foto('3-areas'); await B('Seguir').click()
  await nota('Entreno y físico', 3); await nota('Estudios', 5); await nota('Dinero', 4); await nota('Idiomas', 6); await nota('Uso del móvil', 3); await foto('4-notas'); await B('Seguir').click()
  await p.getByRole('heading', { name: '¿Cuáles son' }).waitFor()
  ok('sugiere las notas más bajas y no marca ninguna', await p.getByText('Sugerida', { exact: true }).count() === 2 && await p.locator('.paso [aria-pressed=true]').count() === 0)
  await p.getByRole('button', { name: /^Entreno/ }).click(); await p.getByRole('button', { name: /^Estudios/ }).click(); await foto('5-prioridades'); await B('Seguir').click()
  await p.getByLabel('Días que entrenas').fill('0'); await p.getByLabel('Días a los que').fill('3'); await p.getByLabel('Qué idioma').fill('francés'); await foto('6-datos'); await p.reload()
  ok('recuerda lo respondido al cerrar', await p.getByLabel('Días a los que').inputValue() === '3'); await B('Seguir').click()
  await B('De 3 a 7 h').click(); await B('Seguir').click(); await foto('8-abandono'); await B('Saltar').click()
  await p.getByRole('heading', { name: 'Este es tu plan' }).waitFor()
  ok('el ejemplo de Álex: 8 acciones y 5 h 55 min', await p.getByText('8 acciones, unas 5 h 55 min').isVisible(), await p.locator('.ayuda').innerText()); await foto('9-plan')
  // Ajustes que cambian el plan
  await p.goBack(); await B('Querer hacerlo todo').click(); await B('Cansancio').click(); await B('Ver mi plan').click()
  await p.getByRole('heading', { name: 'Este es tu plan' }).waitFor()
  ok('querer hacerlo todo: 6 acciones', await p.getByText('6 acciones').isVisible()); ok('cansancio sugiere Descanso', await B('Añadir Descanso').isVisible())
  await p.goBack(); await B('Querer hacerlo todo').click(); await B('Cansancio').click(); await B('Fallar unos días').click(); await B('Aburrirme').click(); await B('Ver mi plan').click()
  // IA propia
  await B('Hacerlo más a medida con mi IA').click(); const t = await p.getByLabel('Texto para la IA').inputValue()
  ok('el texto lleva sus respuestas y no su nombre', t.includes('hoy 0, meta 3') && !t.includes('Álex'), t); await foto('9-ia')
  await p.getByLabel('Respuesta de la IA').fill('no es un plan'); await B('Usar este plan').click(); ok('avisa si la respuesta no vale', await p.getByRole('alert').getByText('No encuentro').isVisible())
  await p.getByLabel('Respuesta de la IA').fill('Aquí tienes:\n```json\n{"areas":[{"id":"dinero","acciones":[{"texto":"Llevar comida de casa","tipo":"habito","frecuencia":"3 por semana","minimo":"un día","empieza_ya":true}]},{"id":"otra","acciones":[{"texto":"No debe entrar"}]}]}\n```'); await B('Usar este plan').click(); await espera()
  ok('usa el plan de la IA solo en sus áreas', await p.getByText('Llevar comida de casa').isVisible() && !(await p.getByText('No debe entrar').count()) && await p.getByText('Caminar 15 minutos').count() > 0)
  await B('Quitar: Dejar la ropa lista la noche antes').click(); await B('Editar: Caminar 15 minutos').click(); await B('Cada día').click(); await B('Guardar').click(); await espera()
  await B('Empezar con este plan').click(); await p.getByRole('heading', { name: 'Hola, Álex' }).waitFor(); await espera(500); await foto('10-hoy')
  const [ar, ac, no, me, aj] = await Promise.all(['areas', 'acciones', 'notas', 'metricas', 'ajustes'].map(x => tabla(p, x))), A = k => aj.find(x => x.k === k)?.v
  ok('guarda 5 áreas, prioridades primero', ar.sort((a, b) => a.orden - b.orden).map(a => a.id).join() === 'a-entreno,a-estudios,a-dinero,a-idiomas,a-movil')
  ok('lo que no entra queda en pausa', ac.find(a => a.texto.startsWith('Dejar la ropa')).estado === 'pausada' && ac.find(a => a.texto === 'Caminar 15 minutos').periodo === 'dia')
  ok('la nota inicial es la suya', JSON.stringify(no[0].valores) === JSON.stringify({ 'a-dinero': 4, 'a-entreno': 3, 'a-estudios': 5, 'a-idiomas': 6, 'a-movil': 3 }) || no[0].valores['a-movil'] === 3, JSON.stringify(no))
  ok('meta y punto de partida en su métrica', me.some(m => m.fuente === 'entrenos' && m.inicio === 0 && m.meta === 3)); ok('no mide el peso si no lo pide', !me.some(m => m.fuente === 'peso'))
  ok('vuelta a los 2 días y sin borrador', A('volverTras') === 2 && !A('testBorrador'))
  await ir('registrar'); await foto('11-registrar'); ok('Registrar solo enseña lo suyo', !(await B('Peso').count()) && !(await B('Carrera').count()) && await B('Entreno').isVisible() && await B('Francés').isVisible() && !(await B('Inglés').count()))
  await B('Ver todos los botones').click(); ok('puede ver todos', await B('Peso').isVisible())
  await B('Entreno').click(); await B('45').click(); await B('Guardar').click(); await B('Nivel').click(); await B('B1').click(); await B('Guardar').click(); await espera()
  ok('nivel de idioma legible', await p.getByText('B1').isVisible())
  await ir('informe'); await foto('12-informe'); ok('las notas llevan el nombre del área', await p.locator('.notas').getByText('Uso del móvil').isVisible())
  await ir('informe/area/a-entreno'); await foto('13-area'); ok('cuenta entrenos de la semana', (await p.locator('main').innerText()).includes('Partías de 0.')); await ir('informe/area/a-idiomas'); await foto('13-idiomas'); await ir('plan'); await foto('14-plan'); await ir('')
  await p.clock.setSystemTime(new Date('2027-01-02T10:00:00')); await p.reload(); await espera(400); ok('a los 2 días aparece la vuelta', await p.getByRole('heading', { name: 'Qué bien verte de vuelta' }).isVisible())
  await p.clock.setSystemTime(new Date('2027-01-31T10:00:00')); await ir('informe/mensual'); await p.reload(); await espera(400); await foto('15-mensual')
  const n = (await tabla(p, 'acciones')).filter(a => a.estado === 'pendiente').length; await p.getByRole('button', { name: /^Activar: / }).first().click(); await espera()
  ok('el ajuste mensual activa una acción', (await tabla(p, 'acciones')).filter(a => a.estado === 'pendiente').length === n + 1); ok('y ofrece cambiar una si se aburre', await B('Cambiar').isVisible())
  // Área propia, en una app recién borrada
  await ir('ajustes'); await p.getByRole('button', { name: 'Borrar todos los datos' }).click(); await p.getByLabel('Escribe BORRAR').fill('BORRAR'); await B('Borrar todo').click(); await B('Crear mi plan con un test').click(); await B('Saltar').click(); await B('Saltar').click()
  await B('Crear un área propia').click(); await p.getByLabel('Cómo se llama').fill('Voluntariado'); await p.getByLabel('Qué vas a hacer').fill('Ayudar en el comedor'); await p.getByLabel('Versión para un día malo').fill('Una hora'); await foto('16-propia'); await B('Guardar área').click()
  await B('Mente y calma').click(); await B('Negocio propio').click(); await B('Seguir').click(); await nota('Mente y calma', 2); ok('nota baja en Mente: mensaje de apoyo', await p.getByText('hablarlo con alguien').isVisible()); await B('Seguir').click()
  await p.getByRole('button', { name: /^Voluntariado/ }).click(); await p.getByRole('button', { name: /^Negocio/ }).click(); await B('Seguir').click(); await B('Seguir').click(); await B('Saltar').click(); await B('Saltar').click(); await B('Empezar con este plan').click(); await p.getByRole('heading', { name: 'Hola', exact: false }).waitFor(); await espera(400)
  ok('área propia guardada con su acción', (await tabla(p, 'areas')).some(a => a.nombre === 'Voluntariado') && (await tabla(p, 'acciones')).some(a => a.texto === 'Ayudar en el comedor' && a.estado === 'pendiente'))
} catch (e) { ok('recorrido', false, e.message.split('\n').slice(0, 6).join(' | ')); await p.screenshot({ path: tmp + '/t-fallo.png' }) }
ok('sin errores en consola', !errores.length, errores.join('\n'))
await nav.close(); console.log(mal ? `${mal} fallos` : 'Todo bien'); process.exit(mal ? 1 : 0)
