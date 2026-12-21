// DATOS FICTICIOS, solo para la demostración de /pando/. No mezclar con sitio/datos/, que es información oficial.
// "pasos" sigue el orden: aviso, evidencia, reclamo presentado, respuesta, arreglo comprobado.
window.DEMO_PANDO={
TEMAS:{
 calles:{n:"Calles y veredas",p:"El gasto en mantenimiento de calles y veredas, y la lista de tramos intervenidos."},
 luz:{n:"Alumbrado público",p:"El gasto en alumbrado público, la cantidad de luminarias y cuántas se repararon o cambiaron."},
 agua:{n:"Pluviales e inundaciones",p:"El gasto en limpieza y obras de desagües pluviales, y los lugares intervenidos."},
 residuos:{n:"Residuos y limpieza",p:"El gasto en recolección y limpieza, la frecuencia prevista por zona y los días en que no se cumplió."},
 plazas:{n:"Plazas y espacios públicos",p:"El gasto en plazas y espacios públicos, y las obras hechas en cada uno."},
 obras:{n:"Obras sin terminar",p:"La lista de obras empezadas, con fecha de inicio, plazo, avance, monto previsto y monto pagado."}},
ZONAS:[
 {id:"a",nombre:"Zona A",tx:60,ty:60,d:"M20 40Q120 10 215 30L200 190Q110 205 25 180Z"},
 {id:"b",nombre:"Zona B",tx:250,ty:60,d:"M215 30Q310 15 400 34L385 185Q290 170 200 190Z"},
 {id:"c",nombre:"Zona C",tx:440,ty:70,d:"M400 34Q500 30 580 70L570 210Q480 180 385 185Z"},
 {id:"d",nombre:"Zona D",tx:55,ty:235,d:"M25 180Q110 205 200 190L215 385Q120 400 40 350Z"},
 {id:"e",nombre:"Zona E",tx:245,ty:235,d:"M200 190Q290 170 385 185L395 390Q300 405 215 385Z"},
 {id:"f",nombre:"Zona F",tx:440,ty:245,d:"M385 185Q480 180 570 210L545 365Q470 400 395 390Z"}],
CASOS:[
 {id:"d1",titulo:"Tres focos apagados en una cuadra",texto:"La cuadra queda a oscuras desde el anochecer.",tema:"luz",zona:"b",x:315,y:120,estado:"resp",afecta:38,pasos:[["2026-10-05","Primer aviso, con foto."],["2026-10-07","Dos avisos más del mismo lugar."],["2026-10-09","Por teléfono, con número de reclamo."],["2026-10-28","Contestan que está en la lista de reparaciones, sin fecha."]]},
 {id:"d2",titulo:"Boca de tormenta tapada",texto:"Con lluvia fuerte el agua llega a la vereda.",tema:"agua",zona:"e",x:290,y:310,estado:"pend",afecta:52,pasos:[["2026-11-18","Primer aviso."],["2026-11-20","Fotos con lluvia y sin lluvia."]]},
 {id:"d3",titulo:"Vereda rota frente a una parada",texto:"Una silla de ruedas tiene que bajar a la calle.",tema:"calles",zona:"a",x:120,y:130,estado:"gest",afecta:27,pasos:[["2026-11-02","Primer aviso."],["2026-11-04","Foto con fecha."],["2026-11-06","Presentado en el municipio."]]},
 {id:"d4",titulo:"Basural en la esquina",texto:"Se junta basura fuera del contenedor.",tema:"residuos",zona:"d",x:120,y:300,estado:"sol",afecta:19,pasos:[["2026-09-08","Primer aviso."],["2026-09-09","Foto con fecha."],["2026-09-10","Por teléfono."],["2026-09-16","Avisan que va una cuadrilla."],["2026-09-25","Dos vecinos confirman con foto."]]},
 {id:"d5",titulo:"Juegos rotos en una plaza",texto:"Dos hamacas sin cadena.",tema:"plazas",zona:"c",x:490,y:130,estado:"sol",afecta:14,pasos:[["2026-08-12","Primer aviso."],["2026-08-13","Foto con fecha."],["2026-08-17","Presentado en el municipio."],["2026-09-01","Informan que compraron repuestos."],["2026-09-30","Una vecina confirma con foto."]]},
 {id:"d6",titulo:"Cordón cuneta sin terminar",texto:"La obra se frenó y quedó material en la calle.",tema:"obras",zona:"f",x:490,y:310,estado:"gest",afecta:33,pasos:[["2026-10-20","Primer aviso."],["2026-10-22","Fotos de tres fechas distintas."],["2026-10-30","Reclamo y pedido de información por el contrato."]]},
 {id:"d7",titulo:"Pozo en una calle de mucho tránsito",texto:"Los autos lo esquivan por la mano contraria.",tema:"calles",zona:"e",x:350,y:255,estado:"pend",afecta:41,pasos:[["2026-12-10","Primer aviso."]]},
 {id:"d8",titulo:"Foco intermitente en un cruce",texto:"Se prende y se apaga toda la noche.",tema:"luz",zona:"d",x:75,y:330,estado:"sol",afecta:9,pasos:[["2026-07-14","Primer aviso."],["2026-07-15","Video corto."],["2026-07-16","Por teléfono."],["2026-07-20","Confirman la visita."],["2026-08-03","Comprobado en el lugar."]]}
]};
