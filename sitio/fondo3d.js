/* Estado Abierto · fondo en 3D con Three.js
   Una escena de fondo: barras de datos que suben y bajan sobre una grilla, con puntos que flotan.
   Es solo decoración: queda detrás del texto, no recibe clics y los lectores de pantalla la ignoran.
   Si el navegador no tiene WebGL o Three.js no carga, la página se ve igual que antes.
   Uso: <script src="/fondo3d.js" data-intensidad="fuerte" defer></script>
   data-intensidad: "fuerte" (portada) o "suave" (páginas con mucho texto, valor por defecto). */
(function () {
  var yo = document.currentScript;
  var intensidad = (yo && yo.dataset.intensidad) || "suave";
  var THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

  function hayWebGL() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }
  if (!hayWebGL()) return;

  function cargarThree(listo) {
    if (window.THREE) return listo();
    var s = document.createElement("script");
    s.src = THREE_URL;
    s.async = true;
    s.onload = listo;
    document.head.appendChild(s);
  }

  function arrancar() {
    var THREE = window.THREE;
    if (!THREE) return;

    var menosMovimiento = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var oscuro = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
    var fuerte = intensidad === "fuerte";

    var lienzo = document.createElement("canvas");
    lienzo.setAttribute("aria-hidden", "true");
    lienzo.className = "fondo3d";
    lienzo.style.cssText =
      "position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;" +
      "opacity:0;transition:opacity 1.2s ease;" +
      (fuerte ? "" : "-webkit-mask-image:linear-gradient(#000,transparent 75%);mask-image:linear-gradient(#000,transparent 75%);");
    document.body.insertBefore(lienzo, document.body.firstChild);

    var render;
    try {
      render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (e) { lienzo.remove(); return; }
    render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    render.setClearColor(0x000000, 0);

    var escena = new THREE.Scene();
    var camara = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    camara.position.set(0, 9, 22);
    camara.lookAt(0, 1, 0);

    var grupo = new THREE.Group();
    escena.add(grupo);

    // Colores: el rojo de la marca y un tono neutro, según modo claro u oscuro
    var mat = {
      barra: new THREE.MeshStandardMaterial({ color: 0xc8371e, roughness: 0.55, metalness: 0.1, transparent: true }),
      barraGris: new THREE.MeshStandardMaterial({ color: 0x8c857c, roughness: 0.7, metalness: 0, transparent: true }),
      punto: new THREE.PointsMaterial({ size: 0.12, color: 0xc8371e, transparent: true, depthWrite: false })
    };

    // Grilla del piso
    var grilla = new THREE.GridHelper(40, 40, 0x8c857c, 0x8c857c);
    grilla.material.transparent = true;
    grupo.add(grilla);

    // Barras de datos: una cuadrícula de 19 x 9 (19 departamentos)
    var COLS = 19, FILAS = 9, PASO = 1.15;
    var geo = new THREE.BoxGeometry(0.62, 1, 0.62);
    geo.translate(0, 0.5, 0);
    var barras = [];
    for (var i = 0; i < COLS; i++) {
      for (var j = 0; j < FILAS; j++) {
        var roja = Math.random() < 0.14;
        var b = new THREE.Mesh(geo, roja ? mat.barra : mat.barraGris);
        b.position.set((i - (COLS - 1) / 2) * PASO, 0, (j - (FILAS - 1) / 2) * PASO);
        b.userData = { fase: Math.random() * Math.PI * 2, vel: 0.25 + Math.random() * 0.45, base: 0.2 + Math.random() * (roja ? 3.6 : 1.8) };
        b.scale.y = b.userData.base;
        grupo.add(b);
        barras.push(b);
      }
    }

    // Puntos que flotan
    var N = fuerte ? 420 : 220;
    var pos = new Float32Array(N * 3);
    for (var k = 0; k < N; k++) {
      pos[k * 3] = (Math.random() - 0.5) * 40;
      pos[k * 3 + 1] = Math.random() * 12;
      pos[k * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    var gpuntos = new THREE.BufferGeometry();
    gpuntos.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var puntos = new THREE.Points(gpuntos, mat.punto);
    grupo.add(puntos);

    escena.add(new THREE.AmbientLight(0xffffff, 0.6));
    var luz = new THREE.DirectionalLight(0xffffff, 0.8);
    luz.position.set(6, 12, 8);
    escena.add(luz);

    function aplicarModo() {
      var esOscuro = oscuro && oscuro.matches;
      var tema = document.documentElement.getAttribute("data-theme");
      if (tema === "dark") esOscuro = true;
      if (tema === "light") esOscuro = false;
      var acento = esOscuro ? 0xff7a5f : 0xc8371e;
      mat.barra.color.setHex(acento);
      mat.punto.color.setHex(acento);
      mat.barraGris.color.setHex(esOscuro ? 0x5a544d : 0xb3aca2);
      grilla.material.color.setHex(esOscuro ? 0x3a3530 : 0xcfc9c1);
      // Opacidad baja para que el texto siempre se lea bien
      var a = fuerte ? 1 : 0.55;
      mat.barra.opacity = (esOscuro ? 0.55 : 0.5) * a;
      mat.barraGris.opacity = (esOscuro ? 0.45 : 0.4) * a;
      mat.punto.opacity = 0.6 * a;
      grilla.material.opacity = 0.5 * a;
    }
    aplicarModo();
    if (oscuro && oscuro.addEventListener) oscuro.addEventListener("change", aplicarModo);
    new MutationObserver(aplicarModo).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    function medir() {
      var w = window.innerWidth, h = window.innerHeight;
      render.setSize(w, h, false);
      camara.aspect = w / h;
      // En pantallas angostas, la cámara se aleja para que entre la escena
      camara.position.z = w < 640 ? 30 : 22;
      camara.updateProjectionMatrix();
    }
    medir();
    window.addEventListener("resize", medir);

    // Movimiento leve con el mouse o el scroll
    var mx = 0, my = 0;
    window.addEventListener("pointermove", function (e) {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    var reloj = new THREE.Clock();
    var activo = true, pedido = 0;
    function cuadro() {
      var t = reloj.getElapsedTime();
      for (var n = 0; n < barras.length; n++) {
        var d = barras[n].userData;
        barras[n].scale.y = d.base * (0.65 + 0.35 * Math.sin(t * d.vel + d.fase)) + 0.05;
      }
      var scroll = window.scrollY || 0;
      grupo.rotation.y = t * 0.03 + mx * 0.25;
      grupo.position.y = -Math.min(scroll / 400, 3);
      puntos.rotation.y = -t * 0.015;
      camara.position.x += (mx * 3 - camara.position.x) * 0.03;
      camara.position.y += (9 - my * 2 - camara.position.y) * 0.03;
      camara.lookAt(0, 1, 0);
      render.render(escena, camara);
      if (activo) pedido = requestAnimationFrame(cuadro);
    }

    if (menosMovimiento) {
      // Quien pide menos movimiento ve una sola imagen quieta
      activo = false;
      cuadro();
      window.addEventListener("resize", function () { cuadro(); });
    } else {
      cuadro();
      // Pausa cuando la pestaña no se ve, para no gastar batería
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) { activo = false; cancelAnimationFrame(pedido); }
        else if (!activo) { activo = true; cuadro(); }
      });
    }
    requestAnimationFrame(function () { lienzo.style.opacity = "1"; });
  }

  function cuandoListo() { cargarThree(arrancar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", cuandoListo);
  else cuandoListo();
})();
