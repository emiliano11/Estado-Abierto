"""Estado Abierto: compras que ARCE muestra en su buscador y no en los datos abiertos.

Canelones, Montevideo y otras intendencias publican con números que empiezan con "i"
(por ejemplo i483180). Esas compras no salen en el RSS de Open Contracting, así que se leen
de la lista de adjudicaciones de https://www.comprasestatales.gub.uy/consultas/.

Regla: ante la duda, se descarta. Una compra entra solo si su enlace dice el procedimiento y el
número, si el comprador es la intendencia pedida y si tiene fecha de publicación. Además se
comparan algunas con el título de su ficha: si una no coincide, no se usa nada de esa corrida.
"""
import datetime as dt
import html
import os
import re
import time
import urllib.parse

BASE = "https://www.comprasestatales.gub.uy/consultas/"
INCISOS = {n: 80 + i for i, n in enumerate([
    "Artigas", "Canelones", "Cerro Largo", "Colonia", "Durazno", "Flores", "Florida", "Lavalleja",
    "Maldonado", "Paysandú", "Río Negro", "Rivera", "Rocha", "Salto", "San José", "Soriano",
    "Tacuarembó", "Treinta y Tres", "Montevideo"])}
POR_PAGINA = 10
MAX_PAGINAS = 400
PAUSA = 0.4
PROC = re.compile(r"((?:Licitaci[oó]n|Compra|Concurso|Convenio|Procedimiento|Preg[oó]n|Remate)[A-Za-zÁÉÍÓÚáéíóúñ ]{0,40}?"
                  r"\s[A-Z]{0,3}\d+/\d{4})", re.I)


class NoCoincide(Exception):
    pass


def direccion(inciso, desde, hasta, pagina=1):
    rango = urllib.parse.quote("%s 00:00:00_%s 23:59:59" % (desde, hasta))
    q = "tipo-pub/ADJ/inciso/%d/tipo-fecha/PUB/orden/ORD_PUB/tipo-orden/DESC/rango-fecha/%s" % (inciso, rango)
    return BASE + ("buscar/" if pagina == 1 else "index/page/%d/" % pagina) + q


def textos(h):
    """Textos visibles, uno por nodo."""
    h = re.sub(r"<(script|style)\b.*?</\1>", " ", h, flags=re.S | re.I)
    partes = (re.sub(r"\s+", " ", html.unescape(p)).strip() for p in re.split(r"<[^>]+>", h))
    return [p for p in partes if p]


def total(h):
    t = " ".join(textos(h))
    if "no produjo ning" in t:
        return 0
    m = re.search(r"Se encontraron\s+([\d.]+)\s+resultado", t)
    return int(m.group(1).replace(".", "")) if m else None


def leer_lista(h, depto, departamento):
    """Devuelve (compras, descartadas). `departamento` es la función que reconoce al comprador."""
    enlace = re.compile(r'<a\b[^>]*href="[^"]*/consultas/detalle/(?:mostrar-llamado/\d+/)?id/(i?\d+)[^"]*"[^>]*>(.*?)</a>', re.S | re.I)
    inicio = {}
    for m in enlace.finditer(h):
        inicio.setdefault(m.group(1), m.start())
    ids = sorted(inicio, key=inicio.get)
    buenas, malas = [], 0
    for n, i in enumerate(ids):
        bloque = h[inicio[i]:inicio[ids[n + 1]] if n + 1 < len(ids) else len(h)]
        titulo = next((p for m in enlace.finditer(bloque) if m.group(1) == i
                       for p in [PROC.search(" ".join(textos(m.group(2))))] if p), None)
        tx = textos(bloque)
        junto = " ".join(tx)
        pub = re.findall(r"Publicado:?\s*(\d\d)/(\d\d)/(\d{4})", junto)
        comprador = next((d for d in map(departamento, tx) if d), None)
        if not titulo or len(pub) != 1 or not comprador or comprador[0] != depto:
            malas += 1
            continue
        montos = {}
        m = re.search(r"Monto adjudicado:?\s*((?:(?:U\$S|\$)\s*[\d.]+(?:,\d+)?[\s,y+]*)+)", junto)
        for mon, v in re.findall(r"(U\$S|\$)\s*([\d.]+(?:,\d+)?)", m.group(1) if m else ""):
            montos["USD" if mon == "U$S" else "UYU"] = float(v.replace(".", "").replace(",", "."))
        # el objeto es el primer texto largo que no es un dato rotulado ni el comprador
        objeto = next((t for t in tx if len(t) > 5 and ":" not in t and not PROC.search(t) and not departamento(t)
                       and not re.match(r"(Adjudicada|[\d$U])", t)), "")
        proc = titulo.group(1).strip()
        d, me, a = pub[0]
        buenas.append({
            "guid": "buscador-" + i, "id": i, "ficha": BASE + "detalle/id/" + i, "origen": "buscador",
            "comprador": "Intendencia de " + depto, "departamento": depto, "tipo_comprador": comprador[1],
            "publicada": "%s-%s-%s" % (a, me, d), "procedimiento": proc,
            "directa": proc.lower().startswith(("compra directa", "compra por excepci")), "titulo": objeto[:240],
            "adjudicaciones": [{"empresa": "", "fecha": "", "montos_sin_impuestos": {}, "monto_ficha": montos, "articulos": []}],
        })
    return buenas, malas


def _muestra(carpeta, nombre, texto):
    """Guarda una página real para poder ajustar la lectura si el sitio cambia."""
    os.makedirs(carpeta, exist_ok=True)
    with open(os.path.join(carpeta, nombre), "w", encoding="utf-8") as f:
        f.write(texto[:400000])


def bajar_todas(bajar, departamento, procedimiento_de_ficha, compras, ahora, carpeta_muestras, dias=35):
    """Recorre las 19 intendencias. Devuelve la lista de compras leídas; una falla no frena a las demás."""
    con_datos = {c["departamento"] for c in compras if c.get("origen") == "buscador"}
    hasta, salida = ahora.date(), []
    for depto, inciso in INCISOS.items():
        desde = hasta - dt.timedelta(days=14 if depto in con_datos else dias)
        try:
            h = bajar(direccion(inciso, desde, hasta)).decode("utf-8", "replace")
            hay = total(h)
            if hay == 0:
                print("Buscador %s: 0 compras" % depto)
                continue
            leidas, malas = leer_lista(h, depto, departamento)
            if depto == "Canelones" or not leidas:
                _muestra(carpeta_muestras, "lista-%d.html" % inciso, h)
            if hay is None or not leidas:
                print("Buscador %s: no entendí la página (dice %s). Muestra guardada." % (depto, hay))
                continue
            for c in leidas[:2]:  # control contra la ficha oficial
                f = bajar(c["ficha"]).decode("utf-8", "replace")
                if depto == "Canelones":
                    _muestra(carpeta_muestras, "ficha.html", f)
                oficial = procedimiento_de_ficha(f)[0].lower()
                if not oficial.startswith(c["procedimiento"].lower()):
                    raise NoCoincide("%s dice %r y la lista %r" % (c["ficha"], oficial, c["procedimiento"]))
            for p in range(2, min(MAX_PAGINAS, -(-hay // POR_PAGINA)) + 1):
                time.sleep(PAUSA)
                b, m = leer_lista(bajar(direccion(inciso, desde, hasta, p)).decode("utf-8", "replace"), depto, departamento)
                leidas += b
                malas += m
            unicas = {c["id"]: c for c in leidas}
            salida += unicas.values()
            print("Buscador %s: %d de %d leídas, %d descartadas" % (depto, len(unicas), hay, malas))
        except NoCoincide as e:
            print("Buscador: control fallido, no uso nada de esta lectura.", e)
            return []
        except Exception as e:
            print("Buscador %s: falló (%s). Sigo con la próxima." % (depto, e))
    return salida


def unir(por_guid, leidas):
    """Suma las compras nuevas y completa las que ya venían de los datos abiertos (mismo número)."""
    por_id = {c["id"]: c for c in por_guid.values() if c.get("origen") != "buscador"}
    for c in leidas:
        ya = por_id.get(c["id"])
        if ya:
            ya.update(procedimiento=c["procedimiento"], directa=c["directa"], titulo=ya.get("titulo") or c["titulo"])
        else:
            por_guid[c["guid"]] = c
