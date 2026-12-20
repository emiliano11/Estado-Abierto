# Estado Abierto

Datos públicos del Estado uruguayo, explicados con la fuente al lado. Un proyecto de Centra Labs.
Sitio: https://estadoabierto.uy

## Qué hay acá

- `sitio/`: las páginas que se publican (inicio, gasto, intendencias, compras de la semana).
- `sitio/datos/`: los datos abiertos para descargar (CSV y JSON), que arma el programa cada lunes.
  La página `sitio/datos/index.html` explica cómo usarlos.
- `scripts/actualizar.py`: el programa que corre cada lunes. Baja de los datos abiertos de ARCE
  las adjudicaciones nuevas de intendencias y juntas departamentales y rearma `sitio/semana/`.
  También revisa si salió una Memoria anual nueva del Tribunal de Cuentas o si la OPP actualizó
  sus datos de egresos departamentales, y abre un aviso (issue) si es así.
- `scripts/api.py`: guarda cada compra en el archivo histórico y arma los datos abiertos.
- `plantillas/semana.html` y `plantillas/datos.html`: el diseño de esas dos páginas.
- `datos/`: lo que el programa guarda entre una semana y otra. `datos/archivo/` es el historial
  por mes y nunca se recorta.
- `sitio/_headers`: deja que cualquier sitio web lea los datos abiertos.
- `.github/workflows/actualizar.yml`: la tarea programada de GitHub que lo corre.

## Qué se actualiza solo y qué no

- Solo, cada lunes: la página "Compras de la semana" (qué compró cada intendencia, a qué empresa,
  por cuánto, si fue compra directa) y los datos abiertos de `/datos/`.
- A mano, con ayuda de Claude: los nombres de quién firmó cada gasto (salen de actas escaneadas),
  los gastos observados del Tribunal de Cuentas (una vez por año) y las cifras del presupuesto
  nacional. El programa avisa cuando hay una fuente nueva para cargar.

## Datos abiertos (la "API")

Son archivos fijos en estadoabierto.uy, sin clave ni registro:

- `/datos/index.json`: catálogo con todos los archivos, cuántas compras tiene cada uno y qué es cada columna.
- `/datos/compras.csv` y `/datos/compras.json`: todas las compras guardadas.
- `/datos/articulos.csv`: una fila por artículo comprado.
- `/datos/intendencias/<departamento>.csv|json` (por ejemplo `treinta-y-tres.csv`).
- `/datos/meses/<AAAA-MM>.csv|json`.
- `/datos/compras-intendencias.json`: solo los últimos 120 días (lo que usa la página de la semana).

El historial empieza con la primera corrida. Para rearmar los archivos sin internet:
`python3 scripts/actualizar.py --solo-exportar`.

## Fuentes

- ARCE, datos abiertos en el estándar Open Contracting: https://www.comprasestatales.gub.uy/ocds/rss
- Tribunal de Cuentas, memorias anuales: https://www.tcr.gub.uy
- OPP, ingresos y egresos de los gobiernos departamentales (catálogo de datos abiertos).

## Licencias

Código: MIT (ver `LICENSE`). Datos armados por Estado Abierto: CC BY 4.0. Los datos de origen
siguen la Licencia de Datos Abiertos de Uruguay. Lo arma una IA (Claude, de Anthropic) y puede
tener errores: cada dato tiene su fuente para comprobarlo.

## Probar sin internet

    python3 scripts/actualizar.py --prueba carpeta-con-archivos-de-prueba
