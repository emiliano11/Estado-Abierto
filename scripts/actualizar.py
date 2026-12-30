#!/usr/bin/env python3
"""Estado Abierto: actualización semanal.

Baja de los datos abiertos de ARCE (estándar Open Contracting) las adjudicaciones
nuevas de las intendencias y juntas departamentales, las guarda en datos/ y rearma
la página sitio/semana/index.html. Además guarda cada compra en un archivo histórico
(datos/archivo/) y arma los datos abiertos para descargar en sitio/datos/ (ver api.py).
También revisa si salió una Memoria anual nueva
del Tribunal de Cuentas o si cambió el dataset de egresos de la OPP, y lo avisa.

Solo usa la biblioteca estándar de Python 3 (no hay nada que instalar).
Uso:  python3 scripts/actualizar.py            (corrida normal)
      python3 scripts/actualizar.py --prueba DIR  (usa archivos locales, sin internet)
      python3 scripts/actualizar.py --solo-exportar (rearma sitio/datos/ con lo guardado, sin internet)
"""
import concurrent.futures as cf
import datetime as dt
import html
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import api  # noqa: E402  (datos abiertos para descargar)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATOS = os.path.join(RAIZ, "datos")
SITIO = os.path.join(RAIZ, "sitio")
PLANTILLA = os.path.join(RAIZ, "plantillas", "semana.html")
PLANTILLA_DATOS = os.path.join(RAIZ, "plantillas", "datos.html")

ARCE = "https://www.comprasestatales.gub.uy"
RSS_MES = ARCE + "/ocds/rss/{a}/{m:02d}"
FICHA = ARCE + "/consultas/detalle/id/{id}"
TCR_MEMORIA = "https://www.tcr.gub.uy/documentos/memoria_anual_{a}.pdf"
OPP_CKAN = "https://catalogodatos.gub.uy/api/3/action/package_show?id=cb7214da-0262-471f-9b73-f8177599d30d"

DIAS_A_MOSTRAR = 120      # compras que quedan en la página
DIAS_RSS = 35             # cuánto hacia atrás mira en los avisos de ARCE
MAX_NUEVOS = 9000         # tope de releases a bajar por corrida
HILOS = 4                 # pedidos en paralelo (moderado, para no cargar el servidor)
AGENTE = "EstadoAbierto/1.0 (actualizacion semanal de datos abiertos)"

DEPTOS = ["Artigas", "Canelones", "Cerro Largo", "Colonia", "Durazno", "Flores", "Florida",
          "Lavalleja", "Maldonado", "Montevideo", "Paysandú", "Río Negro", "Rivera", "Rocha",
          "Salto", "San José", "Soriano", "Tacuarembó", "Treinta y Tres"]


def sin_tildes(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


DEPTOS_N = sorted(((sin_tildes(d), d) for d in DEPTOS), key=lambda x: -len(x[0]))


def departamento(nombre_comprador):
    """Devuelve (departamento, 'Intendencia'|'Junta') o None si no es un gobierno departamental."""
    n = sin_tildes(nombre_comprador or "")
    if "intendencia" in n or "gobierno departamental" in n or re.search(r"\bgobierno de\b", n):
        tipo = "Intendencia"
    elif "junta departamental" in n:
        tipo = "Junta Departamental"
    else:
        return None
    for clave, depto in DEPTOS_N:
        if re.search(r"\b" + re.escape(clave) + r"\b", n):
            return depto, tipo
    return None


PALABRAS_LOCALES = ["intend", "gobierno", "junta", "municip", "departamental"]


def parece_local(nombre):
    """True si el nombre suena a gobierno departamental o local (para el control de descartados)."""
    n = sin_tildes(nombre)
    return any(p in n for p in PALABRAS_LOCALES) or any(re.search(r"\b" + re.escape(c) + r"\b", n) for c, _ in DEPTOS_N)


# ---------- red ----------
MODO_PRUEBA = None


def bajar(url, intentos=3, timeout=60):
    if MODO_PRUEBA:
        nombre = re.sub(r"[^A-Za-z0-9]+", "_", url.split("://", 1)[-1]).strip("_")
        ruta = os.path.join(MODO_PRUEBA, nombre)
        if not os.path.exists(ruta):
            raise urllib.error.URLError("no existe en la prueba: " + nombre)
        with open(ruta, "rb") as f:
            return f.read()
    ultimo = None
    for i in range(intentos):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": AGENTE})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            ultimo = e
            if isinstance(e, urllib.error.HTTPError) and e.code == 404:
                raise
            time.sleep(3 * (i + 1))
    raise ultimo


def existe(url):
    if MODO_PRUEBA:
        try:
            bajar(url)
            return True
        except Exception:
            return False
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": AGENTE})
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status == 200
    except Exception:
        return False


# ---------- datos guardados ----------
def leer_json(nombre, defecto):
    ruta = os.path.join(DATOS, nombre)
    if os.path.exists(ruta):
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    return defecto


def guardar_json(nombre, obj, carpeta=DATOS):
    os.makedirs(carpeta, exist_ok=True)
    with open(os.path.join(carpeta, nombre), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")


# ---------- ARCE ----------
PROCEDIMIENTOS = ("Licitación Pública", "Licitación Abreviada", "Concurso de Precios", "Compra Directa",
                  "Compra por Excepción", "Procedimiento Especial", "Convenio Marco", "Pregón", "Remate")
MAX_FICHAS = 600          # tope de fichas a leer por corrida para completar el procedimiento


def procedimiento_de_ficha(texto):
    """Lee el procedimiento del título de la ficha oficial ("ARCE | Licitación Abreviada 41/2026").

    Devuelve (procedimiento, directa). Si no lo reconoce devuelve ("", None): nunca adivina.
    """
    m = re.search(r"<title[^>]*>(.*?)</title>", texto, re.S | re.I)
    titulo = re.sub(r"\s+", " ", html.unescape(m.group(1))).strip() if m else ""
    titulo = titulo.split("|", 1)[-1].strip()
    for p in PROCEDIMIENTOS:
        if sin_tildes(titulo).startswith(sin_tildes(p)):
            # una compra directa por excepción también es directa
            return titulo[:120], sin_tildes(p) in ("compra directa", "compra por excepcion")
    return "", None


def completar_procedimientos(compras):
    """Completa el procedimiento de las compras que todavía no lo tienen, leyendo su ficha."""
    faltan = [c for c in compras if not c.get("procedimiento")][:MAX_FICHAS]

    def uno(c):
        texto = bajar(c["ficha"]).decode("utf-8", "replace")
        return procedimiento_de_ficha(texto)

    listas = 0
    with cf.ThreadPoolExecutor(max_workers=HILOS) as ex:
        futuros = {ex.submit(uno, c): c for c in faltan}
        for fu in cf.as_completed(futuros):
            try:
                proc, directa = fu.result()
            except Exception as e:
                print("No pude leer la ficha", futuros[fu]["ficha"], "->", e)
                continue
            if proc:
                futuros[fu].update(procedimiento=proc, directa=directa)
                listas += 1
    print("Procedimientos completados desde la ficha:", listas, "de", len(faltan))


def avisos_del_mes(anio, mes):
    """Lista de (release_id, id_compra, fecha_pub) de adjudicaciones en el RSS mensual."""
    xml = bajar(RSS_MES.format(a=anio, m=mes), timeout=180)
    raiz = ET.fromstring(xml)
    salida = []
    for it in raiz.iter("item"):
        cat = (it.findtext("category") or "").strip()
        guid = (it.findtext("guid") or "").strip()
        link = (it.findtext("link") or "").strip()
        if cat != "award" or not guid.startswith("adjudicacion-"):
            continue
        m = re.search(r"id_compra:(\d+)", it.findtext("title") or "")
        fecha = None
        pub = (it.findtext("pubDate") or "").strip()
        for fmt in ("%a, %d %b %Y %H:%M:%S", "%a, %d %b %Y %H:%M:%S %z", "%a, %d %b %Y %H:%M:%S %Z"):
            try:
                fecha = dt.datetime.strptime(pub, fmt).replace(tzinfo=None)
                break
            except ValueError:
                pass
        if link.startswith("http://"):
            link = "https://" + link[len("http://"):]
        if not link.startswith(ARCE + "/ocds/release/"):
            continue  # solo seguimos enlaces del propio sitio de ARCE
        salida.append({"guid": guid, "id": m.group(1) if m else guid.split("-", 1)[1],
                       "link": link, "pub": fecha.isoformat() if fecha else None})
    return salida


def leer_release(aviso):
    datos = json.loads(bajar(aviso["link"]))
    rels = datos.get("releases") or []
    if not rels:
        return None
    r = rels[0]
    comprador = (r.get("buyer") or {}).get("name") or ""
    if not comprador:
        for p in r.get("parties") or []:
            if "procuringEntity" in (p.get("roles") or []) or "buyer" in (p.get("roles") or []):
                comprador = p.get("name") or ""
                break
    dep = departamento(comprador)
    if not dep:
        return {"guid": aviso["guid"], "fuera": True, "comprador": comprador}
    tender = r.get("tender")
    compra = {
        "guid": aviso["guid"],
        "id": aviso["id"],
        "ficha": FICHA.format(id=aviso["id"]),
        "comprador": comprador,
        "departamento": dep[0],
        "tipo_comprador": dep[1],
        "publicada": (aviso.get("pub") or r.get("date") or "")[:10],
        # Las adjudicaciones de ARCE no traen el bloque "tender" en NINGÚN procedimiento, así que su
        # falta no dice nada. El procedimiento se lee después en la ficha oficial. None = sin confirmar.
        "directa": None,
        "procedimiento": "",
        "titulo": (tender or {}).get("title") or "",
        "adjudicaciones": [],
    }
    for a in r.get("awards") or []:
        if (a.get("status") or "active") not in ("active", "pending"):
            continue
        prov = ", ".join((s.get("name") or "") if isinstance(s, dict) else str(s) for s in a.get("suppliers") or [])
        montos = {}
        arts = []
        for item in a.get("items") or []:
            cant = item.get("quantity") or 0
            uv = ((item.get("unit") or {}).get("value") or {})
            pu, mon = uv.get("amount"), uv.get("currency") or "UYU"
            if isinstance(pu, (int, float)) and isinstance(cant, (int, float)):
                montos[mon] = round(montos.get(mon, 0) + cant * pu, 2)
            arts.append({
                "descripcion": (item.get("description") or (item.get("classification") or {}).get("description") or "").strip(),
                "cantidad": cant,
                "unidad": (item.get("unit") or {}).get("name") or "",
                "precio_unitario": pu,
                "moneda": mon,
            })
        val = a.get("value") or {}
        if not montos and isinstance(val.get("amount"), (int, float)):
            montos[val.get("currency") or "UYU"] = val["amount"]
        compra["adjudicaciones"].append({
            "empresa": prov,
            "fecha": (a.get("date") or "")[:10],
            "montos_sin_impuestos": montos,
            "articulos": arts,
        })
    if not compra["adjudicaciones"]:
        return {"guid": aviso["guid"], "fuera": True, "comprador": comprador, "sin_adjudicacion": True}
    return compra


# ---------- otras fuentes ----------
def revisar_fuentes(fuentes, hoy):
    avisos = []
    # Memoria anual del Tribunal de Cuentas: sale una por año (la del año anterior)
    for anio in (hoy.year - 1, hoy.year):
        clave = "tcr_memoria_%d" % anio
        if fuentes.get(clave):
            continue
        if existe(TCR_MEMORIA.format(a=anio)):
            fuentes[clave] = hoy.date().isoformat()
            avisos.append("Salió la Memoria anual %d del Tribunal de Cuentas: %s . Hay que cargar sus "
                          "gastos observados en las páginas (pedíselo a Claude)." % (anio, TCR_MEMORIA.format(a=anio)))
    # Egresos de los gobiernos departamentales (OPP, catálogo de datos abiertos)
    try:
        meta = json.loads(bajar(OPP_CKAN))
        mod = (meta.get("result") or {}).get("metadata_modified")
        if mod and mod != fuentes.get("opp_egresos_modificado"):
            if fuentes.get("opp_egresos_modificado"):
                avisos.append("La OPP actualizó el dataset de ingresos y egresos de los gobiernos "
                              "departamentales (%s). Conviene revisar los montos por intendencia." % mod[:10])
            fuentes["opp_egresos_modificado"] = mod
    except Exception as e:
        print("Aviso: no pude revisar el dataset de la OPP:", e)
    return avisos


# ---------- página ----------
def armar_pagina(compras, revisado, avisos_activos):
    with open(PLANTILLA, encoding="utf-8") as f:
        t = f.read()
    datos = json.dumps(compras, ensure_ascii=False, separators=(",", ":"))
    datos = datos.replace("</", "<\\/")  # que ningún texto cierre la etiqueta <script>
    t = t.replace("__DATOS__", datos)
    t = t.replace("__REVISADO__", html.escape(revisado))
    t = t.replace("__DIAS__", str(DIAS_A_MOSTRAR))
    carpeta = os.path.join(SITIO, "semana")
    os.makedirs(carpeta, exist_ok=True)
    with open(os.path.join(carpeta, "index.html"), "w", encoding="utf-8") as f:
        f.write(t)
    guardar_json("compras-intendencias.json", {
        "revisado": revisado,
        "fuente": "ARCE, datos abiertos Open Contracting (comprasestatales.gub.uy/ocds)",
        "licencia_datos": "CC BY 4.0 (datos de origen: Licencia de Datos Abiertos de Uruguay)",
        "nota": "Montos = suma de cantidad x precio unitario, sin impuestos. Armado automático, puede tener errores.",
        "compras": compras,
    }, carpeta=os.path.join(SITIO, "datos"))


def main():
    global MODO_PRUEBA
    if "--prueba" in sys.argv:
        MODO_PRUEBA = sys.argv[sys.argv.index("--prueba") + 1]
    ahora = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
    if os.environ.get("FECHA_PRUEBA"):
        ahora = dt.datetime.fromisoformat(os.environ["FECHA_PRUEBA"])
    os.makedirs(DATOS, exist_ok=True)
    if "--solo-exportar" in sys.argv:
        ind = api.exportar(DATOS, SITIO, PLANTILLA_DATOS, ahora.strftime("%d/%m/%Y"), DEPTOS)
        print("Datos abiertos rearmados. Compras guardadas:", ind["todas"]["compras"])
        return
    vistos = leer_json("vistos.json", {})        # guid -> fecha en que se vio
    if os.environ.get("REVISAR_TODO") == "1":
        print("REVISAR_TODO=1: vuelvo a leer todos los avisos de los últimos %d días." % DIAS_RSS)
        vistos = {}
    compras = leer_json("compras.json", [])
    fuentes = leer_json("fuentes.json", {})

    # 1) avisos de este mes y del anterior
    meses = [(ahora.year, ahora.month)]
    ant = ahora.replace(day=1) - dt.timedelta(days=1)
    meses.append((ant.year, ant.month))
    limite = ahora - dt.timedelta(days=DIAS_RSS)
    pendientes, fallas_rss = [], 0
    for a, m in meses:
        try:
            for av in avisos_del_mes(a, m):
                if av["guid"] in vistos:
                    continue
                if av["pub"] and dt.datetime.fromisoformat(av["pub"]) < limite:
                    continue
                pendientes.append(av)
        except Exception as e:
            fallas_rss += 1
            print("Error al leer el RSS de ARCE %d/%02d: %s" % (a, m, e))
    if fallas_rss == len(meses):
        print("No pude leer ningún aviso de ARCE. No cambio nada.")
        sys.exit(1)
    pendientes = list({p["guid"]: p for p in pendientes}.values())[:MAX_NUEVOS]
    print("Adjudicaciones nuevas para revisar:", len(pendientes))

    # 2) bajar cada adjudicación y quedarse con las de gobiernos departamentales
    nuevas, errores = [], 0
    hoy_txt = ahora.date().isoformat()
    descartados = {}   # compradores que parecen locales pero no entraron (para revisar a mano)
    sin_adj = 0
    with cf.ThreadPoolExecutor(max_workers=HILOS) as ex:
        futuros = {ex.submit(leer_release, p): p for p in pendientes}
        for fu in cf.as_completed(futuros):
            p = futuros[fu]
            try:
                res = fu.result()
            except Exception as e:
                errores += 1
                print("No pude leer", p["link"], "->", e)
                if isinstance(e, urllib.error.HTTPError) and e.code == 404:
                    vistos[p["guid"]] = hoy_txt  # ARCE lo borró: no tiene sentido reintentarlo cada semana
                continue  # otros errores no los marco como vistos: se reintentan la semana que viene
            vistos[p["guid"]] = hoy_txt
            if res and not res.get("fuera"):
                nuevas.append(res)
            elif res:
                if res.get("sin_adjudicacion") and departamento(res.get("comprador") or ""):
                    sin_adj += 1
                nom = res.get("comprador") or "(sin nombre)"
                if parece_local(nom):
                    descartados[nom] = descartados.get(nom, 0) + 1
    print("De gobiernos departamentales:", len(nuevas), "| errores:", errores,
          "| de gobiernos departamentales sin adjudicación activa:", sin_adj)
    if descartados:
        print("Compradores con nombre local que NO entraron (revisar):")
        for nom, k in sorted(descartados.items(), key=lambda x: -x[1])[:40]:
            print("  %5d  %s" % (k, nom))
    guardar_json("compradores-no-incluidos.json",
                 {"revisado": hoy_txt, "compradores": dict(sorted(descartados.items(), key=lambda x: -x[1]))})

    # 3) juntar, ordenar y recortar
    por_guid = {c["guid"]: c for c in compras}
    for c in nuevas:
        por_guid[c["guid"]] = c
    completar_procedimientos(list(por_guid.values()))
    # el archivo histórico guarda todo, sin el recorte de 120 días de la página
    api.actualizar_archivo(DATOS, list(por_guid.values()))
    corte = (ahora - dt.timedelta(days=DIAS_A_MOSTRAR)).date().isoformat()
    compras = sorted((c for c in por_guid.values() if (c.get("publicada") or "9999") >= corte),
                     key=lambda c: (c.get("publicada") or "", c["id"]), reverse=True)
    corte_vistos = (ahora - dt.timedelta(days=DIAS_RSS + 40)).date().isoformat()
    vistos = {g: f for g, f in vistos.items() if f >= corte_vistos}

    # 4) otras fuentes
    nuevos_avisos = revisar_fuentes(fuentes, ahora)
    avisos = leer_json("avisos.json", [])
    for txt in nuevos_avisos:
        avisos.append({"fecha": hoy_txt, "texto": txt})
    avisos = avisos[-20:]
    with open(os.path.join(DATOS, "avisos-nuevos.txt"), "w", encoding="utf-8") as f:
        f.write("\n\n".join(nuevos_avisos))

    guardar_json("vistos.json", vistos)
    guardar_json("compras.json", compras)
    guardar_json("fuentes.json", fuentes)
    guardar_json("avisos.json", avisos)
    revisado = ahora.strftime("%d/%m/%Y")
    armar_pagina(compras, revisado, avisos)
    ind = api.exportar(DATOS, SITIO, PLANTILLA_DATOS, revisado, DEPTOS)
    print("Listo. Compras en la página:", len(compras), "| guardadas en total:", ind["todas"]["compras"])


if __name__ == "__main__":
    main()
