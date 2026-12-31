# Roma

App web instalable (PWA) para llevar un plan anual: hábitos, cuadrícula de 64, tablero de visión e informes.
Todo se guarda en el dispositivo (IndexedDB). No hay servidor, cuentas ni analítica. La app publicada arranca vacía y el plan se importa desde un archivo.

## Uso
- `npm install` y `npm run dev` para trabajar en local.
- `npm run build` genera `dist/`, que se publica en la rama `gh-pages`.
- `npm run imagenes -- "carpeta"` prepara una carpeta de fotos en un archivo que se importa desde Visión sin borrar lo que haya.
- `npm run privacidad` comprueba, después de compilar, que ningún texto de `privado/plan-inicial.json` esté en `dist/` ni en git.

## Dónde está cada cosa
- `src/tema.css`: todo el diseño (colores, letra, formas y ritmo).
- `src/db.ts`: base de datos. Para cambiar el esquema se añade una versión nueva con su migración; nunca se edita una publicada.
- `src/logica.ts`: cálculos de avance, constancia, vuelta e informes.
- `src/plan.ts` y `src/copias.ts`: importación del plan y copias de seguridad.
- `src/areas.ts`, `src/acciones.ts` y `src/test.ts`: test inicial (áreas y métricas, acciones de ejemplo por nota, y cómo se monta el plan). Las pantallas están en `src/pantallas/Test.tsx`.
- `tests/test-inicial.mjs`: prueba del test inicial con una persona inventada.
- `tests/`: prueba completa en navegador (`node tests/funciona.mjs`, con `npm run preview` abierto) y capturas.

`privado/` nunca se sube.
