"""Estado Abierto: compras que ARCE muestra en su buscador y no en los datos abiertos.

Canelones, Montevideo y otras intendencias publican con números que empiezan con "i"
(por ejemplo i483180). Esas compras no salen en el RSS de Open Contracting, así que se leen
de la lista de adjudicaciones de https://www.comprasestatales.gub.uy/consultas/.

Regla: ante la duda, se descarta. Una compra entra solo si tiene procedimiento, comprador del
departamento pedido y fecha de publicación. Después se lee su ficha para sacar empresas, artículos
y precios: si los artículos no suman el total publicado, se muestra solo el total.
"""
import concurrent.futures as cf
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
MAX_FICHAS = 3500
MONEDAS = {"$": "UYU", "U$S": "USD", "UI": "UYI", "€": "EUR"}


def direccion(inciso, desde, hasta, pagina=1):
    rango = urllib.parse.quote("%s 00:00:00_%s 23:59:59" % (desde, hasta))
    q = "tipo-pub/ADJ/inciso/%d/tipo-fecha/PUB/orden/ORD_PUB/tipo-orden/DESC/rango-fecha/%s" % (inciso, rango)
    # "index/page/N" ignora los filtros y devuelve otra lista: hay que usar "buscar/page/N"
    return BASE + "buscar/" + ("" if pagina == 1 else "page/%d/" % pagina) + q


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


def numero(s):
    return float(s.replace(".", "").replace(",", "."))


def plata(s):
    """'U$S 22.900,00' -> ('USD', 22900.0). None si no se entiende."""
    m = re.fullmatch(r"(\S+)(?: B)?\s*([\d.]+(?:,\d+)?)", s.strip())  # "U$S B" es dólar billete
    return (MONEDAS[m.group(1)], numero(m.group(2))) if m and m.group(1) in MONEDAS else None


def _objeto(s):
    """Objeto de la compra. Algunas ponen ahí el texto de la resolución o un mail: eso no describe nada."""
    return "" if re.search(r"VISTO:|@|^\W*(consultas|se adjuntan)\b", s, re.I) else s.strip(" .")[:240]


def leer_lista(h, depto, departamento):
    """Devuelve (compras, descartadas). `departamento` es la función que reconoce al comprador."""
    buenas, malas = [], 0
    for b in re.split(r'<div class="row item">', h)[1:]:
        a = re.search(r'<h3>\s*<a href="/consultas/detalle/id/(i?\d+)">(.*?)<span[^>]*>(.*?)</span>\s*</a>', b, re.S)
        junto = " ".join(textos(b))
        pub = re.search(r"Publicado:\s*(\d\d)/(\d\d)/(\d{4})", junto)
        proc = " ".join(textos(a.group(2))) if a else ""
        comprador = " ".join(textos(a.group(3))).split("|")[-1].strip() if a else ""
        comprador = re.sub(r"\bde(?=[A-ZÁÉÍÓÚ])", "de ", comprador)  # ARCE escribe "deSoriano"
        quien = departamento(comprador)
        if not (a and pub and re.search(r"\d+/\d{4}$", proc) and quien and quien[0] == depto):
            malas += 1
            continue
        # las declaradas desiertas o sin efecto no son compras
        if not re.search(r"\bAdjudicada (totalmente|parcialmente)", junto):
            continue
        objeto = re.search(r'<p class="buy-object">(.*?)</p>', b, re.S)
        montos = {}
        m = re.search(r"Monto adjudicado:(.*?)</p>", b, re.S)
        for s in re.findall(r"<strong>(.*?)</strong>", m.group(1) if m else "", re.S):
            v = plata(" ".join(textos(s)))
            if v and v[1]:
                montos[v[0]] = montos.get(v[0], 0) + v[1]
        d, me, an = pub.groups()
        buenas.append({
            "guid": "buscador-" + a.group(1), "id": a.group(1), "ficha": BASE + "detalle/id/" + a.group(1),
            "origen": "buscador", "comprador": comprador, "departamento": depto, "tipo_comprador": quien[1],
            "publicada": "%s-%s-%s" % (an, me, d), "procedimiento": proc,
            "directa": proc.lower().startswith(("compra directa", "compra por excepci")),
            "titulo": _objeto(" ".join(textos(objeto.group(1)))) if objeto else "",
            "adjudicaciones": [{"empresa": "", "fecha": "", "montos_sin_impuestos": {}, "monto_ficha": montos, "articulos": []}],
        })
    return buenas, malas


def leer_ficha(h):
    """Empresas y artículos de una ficha: (adjudicaciones, cierra). `cierra` dice si suman el total publicado."""
    h = re.sub(r'<div class="modal fade".*?modal-footer.*?</div>', " ", h, flags=re.S)
    dato = lambda b, rotulo: next((" ".join(textos(x)) for x in re.findall(
        re.escape(rotulo) + r":\s*</li>\s*<li[^>]*>\s*<strong>(.*?)</strong>", b, re.S)), "")
    total = plata(dato(h, "Monto Total de la Compra"))
    por_empresa, suma, completo = {}, {}, True
    for b in re.split(r'<div class="desc-item">', h)[1:]:
        nombre = re.search(r'buy-item-title-small">.*?</span>(.*?)(?:<span|</h3>)', b, re.S)
        # un ítem puede estar repartido entre varias empresas
        for q in re.split(r'<h4 class="provider-name">', b)[1:]:
            emp = re.search(r"Proveedor:.*?<strong>(.*?)</strong>", q, re.S)
            cant = re.fullmatch(r"([\d.]+(?:,\d+)?)\s*(.*)", dato(q, "Cantidad"))
            precio = plata(dato(q, "Precio unitario sin impuestos"))
            con = plata(dato(q, "Monto total con impuestos"))
            if not (emp and cant and precio):
                completo = False
                continue
            e = por_empresa.setdefault(" ".join(textos(emp.group(1))), {"montos_sin_impuestos": {}, "articulos": []})
            n = numero(cant.group(1))
            e["montos_sin_impuestos"][precio[0]] = round(e["montos_sin_impuestos"].get(precio[0], 0) + n * precio[1], 2)
            e["articulos"].append({"descripcion": " ".join(textos(nombre.group(1))) if nombre else "", "cantidad": n,
                                   "unidad": cant.group(2), "precio_unitario": precio[1], "moneda": precio[0]})
            if con:
                suma[con[0]] = suma.get(con[0], 0) + con[1]
            else:
                completo = False
    cierra = bool(completo and total and set(suma) == {total[0]} and abs(suma[total[0]] - total[1]) <= max(2, total[1] * .005))
    return [dict(v, empresa=k, fecha="") for k, v in por_empresa.items()], cierra


def completar_fichas(bajar, compras, hilos=4):
    """Agrega empresas y artículos a las compras leídas de la lista que todavía no los tienen."""
    faltan = [c for c in compras if c.get("origen") == "buscador" and not c.get("detalle")][:MAX_FICHAS]
    cuenta = {"completa": 0, "solo empresas": 0, "sin leer": 0}

    def uno(c):
        time.sleep(PAUSA / 2)
        return leer_ficha(bajar(c["ficha"]).decode("utf-8", "replace"))

    with cf.ThreadPoolExecutor(max_workers=hilos) as ex:
        futuros = {ex.submit(uno, c): c for c in faltan}
        for fu in cf.as_completed(futuros):
            c = futuros[fu]
            try:
                adj, cierra = fu.result()
            except Exception as e:
                print("No pude leer la ficha", c["ficha"], "->", e)
                adj, cierra = [], False
            if adj and cierra:
                c.update(adjudicaciones=adj, detalle="completa")
            elif adj:  # no cierra: quedan los nombres y el total oficial, sin artículos dudosos
                a = c["adjudicaciones"][0]
                c.update(adjudicaciones=[dict(a, empresa=", ".join(x["empresa"] for x in adj), empresas=[x["empresa"] for x in adj])],
                         detalle="solo empresas")
            cuenta[c.get("detalle") or "sin leer"] += 1
    print("Fichas:", cuenta)


def _muestra(carpeta, nombre, texto):
    """Guarda una página real para poder ajustar la lectura si el sitio cambia."""
    os.makedirs(carpeta, exist_ok=True)
    with open(os.path.join(carpeta, nombre), "w", encoding="utf-8") as f:
        f.write(texto[:400000])


def bajar_todas(bajar, departamento, compras, ahora, carpeta_muestras, dias=35):
    """Recorre las 19 intendencias. Devuelve la lista de compras leídas; una falla no frena a las demás."""
    con_datos = {c["departamento"] for c in compras if c.get("origen") == "buscador"}
    hasta, salida = ahora.date(), []
    for depto, inciso in INCISOS.items():
        desde = hasta - dt.timedelta(days=14 if depto in con_datos else dias)
        try:
            h = bajar(direccion(inciso, desde, hasta)).decode("utf-8", "replace")
            hay, descartar = total(h), 0
            if hay == 0:
                print("Buscador %s: 0 compras" % depto)
                continue
            leidas, malas = leer_lista(h, depto, departamento)
            if not leidas and malas:
                _muestra(carpeta_muestras, "lista-%d.html" % inciso, h)
            if hay is None or (not leidas and malas):
                print("Buscador %s: no entendí la página (dice %s). Muestra guardada." % (depto, hay))
                continue
            for c in leidas[:2]:  # control contra la ficha oficial
                f = bajar(c["ficha"]).decode("utf-8", "replace")
                oficial = " ".join(textos((re.search(r"<title[^>]*>(.*?)</title>", f, re.S | re.I) or [0, ""])[1])).split("|", 1)[-1].strip().lower()
                if not oficial.startswith(c["procedimiento"].lower()):
                    raise NoCoincide("%s dice %r y la lista %r" % (c["ficha"], oficial, c["procedimiento"]))
            for p in range(2, min(MAX_PAGINAS, -(-hay // POR_PAGINA)) + 1):
                time.sleep(PAUSA)
                b, m = leer_lista(bajar(direccion(inciso, desde, hasta, p)).decode("utf-8", "replace"), depto, departamento)
                leidas += b
                if m == POR_PAGINA:  # una página entera sin entender: algo cambió, mejor frenar
                    descartar += 1
                    if descartar == 3:
                        print("Buscador %s: tres páginas ilegibles, corto acá" % depto)
                        break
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
        elif not (por_guid.get(c["guid"]) or {}).get("detalle"):  # si ya tiene la ficha leída, queda como está
            por_guid[c["guid"]] = c
