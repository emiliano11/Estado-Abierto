"""Estado Abierto: datos abiertos para descargar (la "API" de solo lectura).

Guarda cada compra que encuentra el programa semanal en un archivo histórico por mes
(datos/archivo/AAAA-MM.json), que nunca se recorta, y con eso arma en sitio/datos/:

  index.json                  catálogo: qué archivos hay, cuántas compras tiene cada uno, campos
  compras.json / compras.csv  todas las compras guardadas (CSV: una fila por compra y empresa)
  articulos.csv               una fila por artículo comprado
  intendencias/<depto>.json y .csv
  meses/<AAAA-MM>.json y .csv
  index.html                  la página que explica cómo usar todo esto

Solo usa la biblioteca estándar de Python 3.
"""
import csv
import html
import io
import json
import os
import re
import unicodedata

BASE_URL = "https://estadoabierto.uy"
LICENCIA = "CC BY 4.0 (datos de origen: Licencia de Datos Abiertos de Uruguay)"
FUENTE = "ARCE, datos abiertos Open Contracting (https://www.comprasestatales.gub.uy/ocds)"
NOTA = ("Montos = suma de cantidad x precio unitario, sin impuestos, en la moneda de cada artículo. "
        "Armado automático por una IA a partir de datos públicos: puede tener errores; la ficha oficial manda.")

CAMPOS_COMPRAS = [
    ("id_compra", "Número de la compra en ARCE"),
    ("publicada", "Fecha en que ARCE publicó la adjudicación (AAAA-MM-DD)"),
    ("departamento", "Departamento del organismo que compró"),
    ("tipo_comprador", "Intendencia o Junta Departamental"),
    ("comprador", "Nombre del organismo tal como figura en ARCE"),
    ("compra_directa", "si, no, o vacío si todavía no se pudo confirmar en la ficha oficial"),
    ("procedimiento", "Procedimiento según el título de la ficha oficial (vacío = sin confirmar)"),
    ("titulo", "Objeto de la compra"),
    ("empresa", "Empresa o empresas adjudicadas"),
    ("fecha_adjudicacion", "Fecha de la adjudicación (AAAA-MM-DD)"),
    ("monto_uyu", "Suma en pesos uruguayos, sin impuestos"),
    ("monto_usd", "Suma en dólares, sin impuestos"),
    ("otros_montos", "Montos en otras monedas, como MONEDA:monto separados por ;"),
    ("total_ficha_uyu", "Total en pesos publicado por ARCE. Suele incluir impuestos. Solo en compras leídas del buscador"),
    ("total_ficha_usd", "Total en dólares publicado por ARCE, con el mismo criterio"),
    ("articulos", "Cantidad de artículos adjudicados a esa empresa"),
    ("ficha", "Enlace a la ficha oficial de la compra en ARCE"),
    ("guid", "Identificador del aviso de ARCE"),
]
CAMPOS_ARTICULOS = [
    ("id_compra", "Número de la compra en ARCE"),
    ("publicada", "Fecha de publicación (AAAA-MM-DD)"),
    ("departamento", "Departamento"),
    ("comprador", "Organismo que compró"),
    ("compra_directa", "si, no, o vacío si no está confirmado"),
    ("empresa", "Empresa adjudicada"),
    ("descripcion", "Artículo"),
    ("cantidad", "Cantidad"),
    ("unidad", "Unidad"),
    ("precio_unitario", "Precio unitario sin impuestos"),
    ("moneda", "Moneda del precio"),
    ("subtotal", "Cantidad x precio unitario"),
    ("ficha", "Enlace a la ficha oficial"),
]


def slug(texto):
    s = "".join(c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


# ---------- privacidad ----------
UNIPERSONAL = "Proveedor unipersonal"
_EMPRESA = re.compile(r"\b(S\.? ?A\.? ?S?|S\.? ?R\.? ?L\.?|S\.? ?C\.?|S\.? ?G\.?|LTDA|LIMITADA|SOCIEDAD|COOP\w*|"
                      r"CIA|COMPA\w+|ASOC\w*|FUNDACION|INC|CONSORCIO|HNOS|HERMANOS|SUCESION|INSTITUTO|CENTRO|DIRECCION|FACULTAD|"
                      r"IGLESIA|BANCO|ADMINISTRACION|UNIVERSIDAD|CLUB|INTENDENCIA|MINISTERIO|UTE|OSE|ANTEL|ANCAP|Y OTROS|"
                      r"GROUP|GRUPO|URUGUAY|SERVICIOS|INGENIERIA|COMERCIAL)\b")


def es_persona(nombre):
    """Aproximación: 2 a 10 palabras solo con letras y sin ninguna palabra típica de empresa."""
    n = "".join(c for c in unicodedata.normalize("NFD", nombre or "") if unicodedata.category(c) != "Mn").upper()
    return bool(re.fullmatch(r"[A-Z']+( [A-Z']+){1,9}", n.strip())) and not _EMPRESA.search(n)


def para_publicar(compras):
    """Copia sin nombres de personas: quien vende como unipersonal figura como tal. La ficha oficial sigue enlazada."""
    return [dict(c, adjudicaciones=[
        dict({k: v for k, v in a.items() if k != "empresas"}, empresa=", ".join(dict.fromkeys(
            UNIPERSONAL if es_persona(n) else n or "" for n in a.get("empresas") or [a.get("empresa")])))
        for a in c.get("adjudicaciones") or []]) for c in compras]


def _guardar(ruta, texto):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8", newline="") as f:
        f.write(texto)


def _json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n"


# ---------- archivo histórico ----------
def actualizar_archivo(carpeta_datos, compras):
    """Suma las compras al archivo por mes. Una compra ya guardada se reemplaza por la versión nueva."""
    carpeta = os.path.join(carpeta_datos, "archivo")
    os.makedirs(carpeta, exist_ok=True)
    por_mes = {}
    for c in compras:
        mes = (c.get("publicada") or "")[:7]
        if not re.fullmatch(r"\d{4}-\d{2}", mes):
            mes = "sin-fecha"
        por_mes.setdefault(mes, []).append(c)
    for mes, lista in por_mes.items():
        ruta = os.path.join(carpeta, mes + ".json")
        actual = {}
        if os.path.exists(ruta):
            with open(ruta, encoding="utf-8") as f:
                actual = {c["guid"]: c for c in json.load(f)}
        for c in lista:
            actual[c["guid"]] = c
        orden = sorted(actual.values(), key=lambda c: (c.get("publicada") or "", c.get("id") or ""), reverse=True)
        _guardar(ruta, json.dumps(orden, ensure_ascii=False, indent=1, sort_keys=True) + "\n")


def leer_archivo(carpeta_datos):
    carpeta = os.path.join(carpeta_datos, "archivo")
    todas = []
    if os.path.isdir(carpeta):
        for nombre in sorted(os.listdir(carpeta)):
            if nombre.endswith(".json"):
                with open(os.path.join(carpeta, nombre), encoding="utf-8") as f:
                    todas.extend(json.load(f))
    return sorted(todas, key=lambda c: (c.get("publicada") or "", c.get("id") or ""), reverse=True)


# ---------- CSV ----------
def _celda(v):
    """Texto seguro para planillas: un texto que empieza con = + - @ se abriría como fórmula."""
    if v is None:
        return ""
    if isinstance(v, bool):
        return "si" if v else "no"
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    s = str(v)
    if isinstance(v, str) and s[:1] in ("=", "+", "-", "@", "\t", "\r"):
        s = "'" + s
    return s


def _csv(campos, filas):
    buf = io.StringIO()
    buf.write("\ufeff")  # para que Excel lea bien las tildes
    w = csv.writer(buf, lineterminator="\n")
    w.writerow([c for c, _ in campos])
    for fila in filas:
        w.writerow([_celda(fila.get(c)) for c, _ in campos])
    return buf.getvalue()


def filas_compras(compras):
    for c in compras:
        for a in c.get("adjudicaciones") or []:
            montos = a.get("montos_sin_impuestos") or {}
            otros = ";".join("%s:%s" % (m, _celda(v)) for m, v in sorted(montos.items()) if m not in ("UYU", "USD"))
            yield {
                "id_compra": c.get("id"), "publicada": c.get("publicada"), "departamento": c.get("departamento"),
                "tipo_comprador": c.get("tipo_comprador"), "comprador": c.get("comprador"),
                "compra_directa": c.get("directa"), "procedimiento": c.get("procedimiento"),
                "titulo": c.get("titulo"), "empresa": a.get("empresa"), "fecha_adjudicacion": a.get("fecha"),
                "monto_uyu": montos.get("UYU"), "monto_usd": montos.get("USD"), "otros_montos": otros,
                "total_ficha_uyu": (a.get("monto_ficha") or {}).get("UYU"),
                "total_ficha_usd": (a.get("monto_ficha") or {}).get("USD"),
                "articulos": len(a.get("articulos") or []), "ficha": c.get("ficha"), "guid": c.get("guid"),
            }


def filas_articulos(compras):
    for c in compras:
        for a in c.get("adjudicaciones") or []:
            for it in a.get("articulos") or []:
                cant, pu = it.get("cantidad"), it.get("precio_unitario")
                sub = round(cant * pu, 2) if isinstance(cant, (int, float)) and isinstance(pu, (int, float)) else None
                yield {
                    "id_compra": c.get("id"), "publicada": c.get("publicada"), "departamento": c.get("departamento"),
                    "comprador": c.get("comprador"), "compra_directa": c.get("directa"),
                    "empresa": a.get("empresa"), "descripcion": it.get("descripcion"), "cantidad": cant,
                    "unidad": it.get("unidad"), "precio_unitario": pu, "moneda": it.get("moneda"),
                    "subtotal": sub, "ficha": c.get("ficha"),
                }


def _cabecera(revisado, alcance, compras):
    return {"revisado": revisado, "alcance": alcance, "fuente": FUENTE, "licencia_datos": LICENCIA,
            "nota": NOTA, "cantidad": len(compras), "compras": compras}


def _total(compras, moneda, campo="montos_sin_impuestos"):
    t = 0
    for c in compras:
        for a in c.get("adjudicaciones") or []:
            v = (a.get(campo) or {}).get(moneda)
            if isinstance(v, (int, float)):
                t += v
    return round(t, 2)


# ---------- exportar ----------
def exportar(carpeta_datos, carpeta_sitio, plantilla, revisado, deptos):
    compras = para_publicar(leer_archivo(carpeta_datos))
    salida = os.path.join(carpeta_sitio, "datos")
    # se borran los archivos generados la vez anterior (nunca compras-intendencias.json ni otras cosas)
    for sub in ("intendencias", "meses"):
        d = os.path.join(salida, sub)
        if os.path.isdir(d):
            for n in os.listdir(d):
                if n.endswith((".json", ".csv")):
                    os.remove(os.path.join(d, n))

    archivos = []

    def escribir(ruta_rel, lista, alcance):
        _guardar(os.path.join(salida, ruta_rel + ".json"), _json(_cabecera(revisado, alcance, lista)))
        _guardar(os.path.join(salida, ruta_rel + ".csv"), _csv(CAMPOS_COMPRAS, filas_compras(lista)))
        return {"json": "/datos/%s.json" % ruta_rel, "csv": "/datos/%s.csv" % ruta_rel, "compras": len(lista)}

    todo = escribir("compras", compras, "todas las compras guardadas")
    _guardar(os.path.join(salida, "articulos.csv"), _csv(CAMPOS_ARTICULOS, filas_articulos(compras)))

    por_depto = []
    for d in deptos:
        lista = [c for c in compras if c.get("departamento") == d]
        info = escribir("intendencias/" + slug(d), lista, "compras de %s (intendencia y junta)" % d)
        info.update({"departamento": d, "monto_uyu": _total(lista, "UYU"), "total_ficha_uyu": _total(lista, "UYU", "monto_ficha"),
                     "compras_directas": sum(1 for c in lista if c.get("directa") is True),
                     "procedimiento_sin_confirmar": sum(1 for c in lista if c.get("directa") is None)})
        por_depto.append(info)

    meses = sorted({(c.get("publicada") or "")[:7] for c in compras
                    if re.fullmatch(r"\d{4}-\d{2}", (c.get("publicada") or "")[:7])}, reverse=True)
    por_mes = []
    for m in meses:
        lista = [c for c in compras if (c.get("publicada") or "").startswith(m)]
        info = escribir("meses/" + m, lista, "compras publicadas en %s" % m)
        info.update({"mes": m, "monto_uyu": _total(lista, "UYU")})
        por_mes.append(info)

    fechas = [c.get("publicada") for c in compras if c.get("publicada")]
    indice = {
        "nombre": "Estado Abierto: compras de las intendencias y juntas departamentales de Uruguay",
        "revisado": revisado,
        "desde": min(fechas) if fechas else None,
        "hasta": max(fechas) if fechas else None,
        "fuente": FUENTE,
        "licencia_datos": LICENCIA,
        "nota": NOTA,
        "base": BASE_URL,
        "todas": todo,
        "articulos_csv": "/datos/articulos.csv",
        "ultimos_120_dias": "/datos/compras-intendencias.json",
        "intendencias": por_depto,
        "meses": por_mes,
        "campos_compras_csv": dict(CAMPOS_COMPRAS),
        "campos_articulos_csv": dict(CAMPOS_ARTICULOS),
        "contacto": "estadoabiertouy@gmail.com",
    }
    _guardar(os.path.join(salida, "index.json"), _json(indice))
    _armar_pagina(salida, plantilla, indice)
    return indice


def _num(v):
    return "{:,.0f}".format(v).replace(",", ".")


def _armar_pagina(salida, plantilla, ind):
    with open(plantilla, encoding="utf-8") as f:
        t = f.read()
    e = html.escape
    filas_d = []
    for d in ind["intendencias"]:
        filas_d.append('<tr><td>%s</td><td class="n">%s</td><td class="n">%s</td><td class="n">%s</td><td class="n">%s</td><td class="n">%s</td>'
                       '<td><a href="%s">CSV</a> · <a href="%s">JSON</a></td></tr>' % (
                           e(d["departamento"]), _num(d["compras"]), _num(d["compras_directas"]), _num(d["procedimiento_sin_confirmar"]),
                           _num(d["monto_uyu"]), _num(d["total_ficha_uyu"]), e(d["csv"]), e(d["json"])))
    filas_m = []
    for m in ind["meses"]:
        filas_m.append('<tr><td>%s</td><td class="n">%s</td><td class="n">%s</td>'
                       '<td><a href="%s">CSV</a> · <a href="%s">JSON</a></td></tr>' % (
                           e(m["mes"]), _num(m["compras"]), _num(m["monto_uyu"]), e(m["csv"]), e(m["json"])))
    if not filas_m:
        filas_m.append('<tr><td colspan="4">Todavía no hay meses guardados: se llenan con la primera corrida.</td></tr>')
    campos = "".join("<li><code>%s</code>: %s</li>" % (e(k), e(v)) for k, v in CAMPOS_COMPRAS)
    def fecha(iso):
        a, m, d = iso[:10].split("-")
        return "%s/%s/%s" % (d, m, a)
    if ind["desde"]:
        revision = "Datos revisados el %s." % e(ind["revisado"])
        periodo = "Hay %s compras guardadas, publicadas entre el %s y el %s." % (
            _num(ind["todas"]["compras"]), fecha(ind["desde"]), fecha(ind["hasta"]))
    else:
        revision = "Datos revisados: pendiente."
        periodo = "Todavía no hay compras guardadas: el archivo se llena con la primera corrida semanal."
    reemplazos = {
        "__REVISION__": revision,
        "__PERIODO__": periodo,
        "__FILAS_DEPTOS__": "\n".join(filas_d),
        "__FILAS_MESES__": "\n".join(filas_m),
        "__CAMPOS__": campos,
    }
    for k, v in reemplazos.items():
        t = t.replace(k, v)
    _guardar(os.path.join(salida, "index.html"), t)
