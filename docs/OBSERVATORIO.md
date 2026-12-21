# Observatorio ciudadano: qué hay y qué falta

Rama `observatorio-ciudadano`. La versión publicada no cambia hasta unirla a `main`. `main` es la copia de respaldo.

## Terminado
- Corrección de «compra directa»: el procedimiento se lee del título de la ficha de ARCE. Sin lectura = «sin confirmar».
  Probado con títulos de ejemplo; falta la primera corrida real en GitHub Actions.
- `/pando/`: mapa por niveles, estados, zonas, línea de tiempo, casos, reclamo con aviso de duplicados y de datos
  personales, y generador de pedidos (Ley 18.381). Reclamos ficticios en `sitio/pando/demo.js`, fuera de `sitio/datos/`.
- `/proyecto/`: reglas, correcciones, IA, respuesta, privacidad y cuentas.
- `/pedidos/`: el contador que ya existía, sumado al sitio.

## Qué se tomó y qué no
| Propuesta | Decisión | Por qué |
|---|---|---|
| Piloto en Pando, línea de tiempo, respuesta distinta de solución | Sí | Es lo que diferencia al proyecto |
| Correcciones, derecho a respuesta, metodología | Sí | Da confianza y no cuesta nada |
| Cruce de gasto y necesidades | Como pedido de información | No hay gasto publicado por ciudad |
| Reclamos abiertos con fotos y cuentas | Después | Exige moderar a diario y cumplir la Ley 18.331 |
| 13 categorías | 6 | Solo lo visible en la calle. Seguridad y salud exponen a personas |
| Radar con Grok y X | No por ahora | Suma trabajo diario y datos de terceros. Primero, 10 casos reales de vecinos |
| Centro de investigación con 4 IA | No | Mostraría tres agentes sin conectar |
| Three.js en el mapa | No | El SVG carga en cualquier celular |
| Metricool | No por ahora | Alcanza con copiar y pegar |

## Antes de abrir reclamos reales
1. Confirmar con la Intendencia el canal y el número de reclamo.
2. Inscribir la base en la URCDP y revisar la Ley 18.331 con un abogado.
3. Definir quién modera y en qué plazo.
4. Base de datos: Supabase con permisos por fila. PostGIS cuando haya más de una ciudad.
5. Mapa real: MapLibre con datos de OpenStreetMap. Evaluar FixMyStreet, el programa libre que usó Por Mi Barrio en Montevideo.

## Problemas abiertos
- Canelones y Montevideo: `scripts/buscador.py` las lee del buscador de ARCE. Lee la lista y la ficha de cada compra (empresas, artículos y precios). Si los artículos no suman el total oficial, muestra solo el total. Guarda una muestra en `datos/muestras/` cuando no entiende una página.
