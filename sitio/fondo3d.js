/* Estado Abierto · fondo en 3D con Three.js
   El mapa de Uruguay en 3D: cada departamento es un bloque cuya altura sigue la cantidad
   de habitantes (Censo 2023, el mismo dato que muestra la página En qué gasta el Estado).
   Una ola recorre el país de norte a sur y levanta cada departamento cuando pasa.
   Es solo decoración: queda detrás del texto, no recibe clics y los lectores de pantalla la ignoran.
   Si el navegador no tiene WebGL o Three.js no carga, la página se ve igual que antes.
   Uso: <script src="/fondo3d.js" data-intensidad="fuerte" defer></script>
   data-intensidad: "fuerte" (portada) o "suave" (páginas con mucho texto, valor por defecto). */
(function () {
  var yo = document.currentScript;
  var intensidad = (yo && yo.dataset.intensidad) || "suave";
  var THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

  // Contorno de cada departamento (simplificado del mapa SVG de la página, 800 x 895) y habitantes
  var DEPTOS=[["Río Negro",57334,[234,406,227,405,210,398,203,402,190,403,176,412,166,410,156,413,146,412,141,417,135,419,129,428,103,432,100,440,95,442,67,436,64,430,51,419,38,420,40,430,43,435,46,452,45,454,47,476,58,490,59,495,58,502,54,519,46,528,40,531,20,530,14,533,11,538,14,566,4,578,4,581,4,584,8,587,22,579,33,566,46,566,47,556,49,553,54,550,60,555,62,554,62,548,59,545,57,536,61,534,68,535,72,534,72,528,74,527,81,524,86,519,89,518,98,522,106,521,119,526,122,526,125,519,134,516,141,515,149,520,150,527,154,528,160,524,168,527,172,530,174,537,176,537,180,532,182,538,184,539,197,533,197,524,191,524,190,521,201,513,207,513,216,516,221,516,219,510,226,509,226,505,228,504,236,509,237,500,244,499,246,491,249,488,256,486,263,482,266,483,272,466,272,457,276,451,282,420,266,409,258,406,241,405]],["Paysandú",121843,[207,299,190,297,183,292,167,287,160,278,144,274,127,264,104,259,101,257,98,248,83,240,75,241,73,245,66,244,60,246,68,254,69,262,59,297,57,300,43,304,37,311,36,314,43,323,45,336,43,351,38,360,50,378,52,383,51,388,36,412,38,420,51,419,64,430,67,436,95,442,100,440,103,432,129,428,135,419,140,417,146,412,156,413,166,410,176,412,190,403,203,402,210,398,231,406,255,406,266,409,282,420,293,392,312,374,318,351,322,341,323,323,329,319,330,317,325,309,324,297,318,289,308,293,300,304,298,308,292,310,279,307,270,307,261,301,251,300,242,297,225,300,215,296]],["Flores",26271,[212,544,204,540,197,533,194,540,164,577,165,582,172,588,174,597,177,601,178,608,184,616,190,618,192,620,188,646,197,662,200,678,205,684,234,689,243,685,252,675,267,670,276,664,297,673,300,670,302,665,303,646,297,636,289,605,282,594,280,584,269,572,266,566,256,561,242,559,236,546,220,543]],["Artigas",77487,[223,0,211,3,205,2,201,4,194,15,192,25,189,30,184,33,180,34,176,31,172,34,166,30,163,30,156,35,150,30,136,31,131,28,128,19,125,15,121,15,120,17,123,28,122,35,118,40,85,73,83,79,83,86,92,103,96,121,102,114,109,115,121,124,131,133,144,135,153,142,181,155,190,164,197,168,207,171,216,166,226,165,247,168,263,165,275,156,284,154,287,150,294,147,299,139,304,138,340,147,364,170,364,146,368,132,365,122,355,114,347,100,341,95,339,90,334,84,308,66,303,57,288,45,280,36,272,33,271,26,268,22,251,11,247,5,242,1,230,2]],["San José",119714,[297,673,276,664,267,670,252,675,243,685,237,688,233,689,205,684,209,696,219,705,225,718,217,725,209,728,202,733,201,739,205,745,202,755,201,762,191,772,201,777,208,784,208,786,231,806,233,811,247,818,269,822,283,830,294,828,299,829,312,835,313,834,311,822,297,811,296,799,297,795,301,793,307,785,305,778,306,769,296,756,296,753,301,750,303,746,303,733,299,721,304,708]],["Colonia",135797,[70,666,66,665,60,655,41,651,25,661,4,668,8,680,19,688,32,707,35,718,37,720,52,723,59,734,64,737,75,750,82,759,81,766,84,771,88,772,90,775,88,776,102,777,127,768,131,768,136,773,145,769,149,769,151,771,155,769,162,769,164,771,191,772,201,762,202,755,205,745,201,739,202,733,209,728,217,725,225,718,219,705,209,696,205,684,172,681,163,674,157,672,132,679,118,680,98,673,89,666]],["Rocha",80707,[739,635,735,627,739,582,736,555,736,542,738,533,724,537,701,545,697,554,689,558,682,568,673,571,668,581,661,587,650,592,645,596,635,598,632,609,611,625,609,632,610,644,604,655,603,665,594,677,597,708,592,727,593,757,592,762,587,763,585,771,592,791,586,806,586,817,589,827,586,833,587,837,623,817,624,815,623,811,618,808,618,809,616,810,615,805,621,801,624,796,617,793,624,794,630,798,628,805,631,810,627,815,644,812,646,804,648,802,670,779,681,771,701,762,699,752,703,739,712,724,735,702,745,661,754,648,759,644,754,644,750,636,748,634]],["Montevideo",1302954,[334,830,328,827,323,821,317,821,312,824,313,831,312,836,308,837,303,841,304,844,320,856,328,856,332,850,336,852,334,856,340,857,343,862,344,858,346,857,350,854,356,855,361,852,358,841,361,832,360,831,354,831,346,822,340,824]],["Maldonado",212951,[522,868,525,867,529,863,571,845,576,841,587,837,586,833,589,827,586,817,586,806,592,791,588,784,586,767,587,763,592,762,594,746,592,727,597,708,594,677,586,685,580,698,566,702,561,705,559,709,550,726,549,737,544,744,540,762,532,767,517,772,504,784,491,785,469,802,445,804,448,809,454,816,453,824,459,831,460,837,466,840,477,854,483,855,497,852,507,852,510,854,511,858,517,858,522,862,523,864]],["Lavalleja",59175,[592,591,580,588,576,585,559,582,549,573,542,571,529,577,525,576,516,572,508,574,498,579,500,584,499,593,495,597,486,601,480,615,469,619,467,622,467,628,472,636,472,640,472,647,466,661,465,668,457,675,449,689,447,696,437,706,433,716,423,728,429,751,436,764,435,781,444,796,445,804,469,802,491,785,504,784,517,772,532,767,540,762,544,744,549,737,550,726,560,706,568,701,580,698,588,682,594,677,603,665,604,655,610,644,609,632,611,625,632,609,635,598,645,596,647,594,631,586,623,574,620,573,613,575,604,581,600,588]],["Florida",70325,[498,579,494,573,500,564,503,556,500,532,489,538,479,547,476,548,471,546,467,548,456,554,452,559,423,576,420,577,410,576,401,583,387,589,377,587,363,589,361,590,359,595,353,599,340,597,331,597,328,595,324,588,314,588,306,583,304,583,304,595,303,598,298,600,286,600,297,636,303,648,302,666,297,673,304,708,300,723,303,733,303,746,301,750,296,753,296,756,306,769,310,757,314,756,324,755,334,759,346,757,352,745,366,735,384,740,390,739,405,731,423,728,433,716,437,706,447,696,449,689,457,675,465,668,466,661,472,647,472,640,472,636,467,628,467,622,469,619,480,615,486,601,495,597,499,593,500,584]],["Canelones",608956,[445,804,444,796,435,781,436,764,429,751,423,728,405,731,390,739,384,740,366,735,352,745,347,755,344,758,333,759,326,756,321,755,312,756,309,760,305,777,307,785,301,793,296,797,297,809,297,811,308,820,312,824,321,820,324,822,331,829,335,829,340,824,346,822,354,831,360,832,358,845,361,852,383,837,397,831,403,833,412,830,419,833,426,831,440,836,460,837,459,831,453,824,454,816,448,809]],["Treinta y Tres",47706,[691,469,688,468,676,460,673,458,667,461,661,467,663,473,659,475,648,468,640,467,617,460,605,466,593,467,589,473,582,473,577,479,564,478,554,481,543,482,534,487,528,493,522,495,513,502,512,506,515,515,512,520,501,528,500,532,502,558,500,564,494,573,498,579,505,575,516,572,525,576,529,577,544,572,549,573,559,582,576,585,580,588,592,591,600,588,604,581,613,575,620,573,623,574,631,586,647,594,650,592,658,590,665,584,673,571,682,568,689,558,695,555,701,545,724,537,738,533,744,523,767,506,770,501,771,491,789,475,767,471,757,473,752,470,746,470,741,466,725,468,716,467]],["Tacuarembó",96013,[426,299,422,297,419,290,417,280,419,270,416,260,413,257,404,253,398,247,394,237,394,230,391,224,370,213,357,203,351,202,346,205,343,211,338,227,332,233,328,235,324,242,319,247,314,261,317,271,318,289,324,297,325,309,329,318,323,323,322,341,318,351,312,374,290,396,282,420,276,451,272,457,272,466,266,483,271,486,279,482,288,481,296,481,302,486,305,486,308,481,312,478,333,479,333,474,341,462,364,457,377,442,381,440,384,440,388,444,392,446,397,441,400,434,399,426,401,425,404,426,410,430,412,430,415,429,419,421,432,424,438,422,440,420,442,412,446,409,449,411,452,417,455,417,462,422,480,415,485,414,500,419,506,418,514,413,523,402,528,400,532,395,540,388,546,375,544,369,545,366,550,359,553,351,563,356,568,355,561,344,544,323,534,312,530,309,521,306,510,305,499,301,479,301,460,297,441,299,431,297]],["Rivera",109300,[503,215,498,212,488,204,480,200,472,184,466,179,463,167,461,164,440,141,432,136,427,131,421,131,419,133,418,147,416,148,406,148,402,159,388,170,365,172,358,192,340,200,338,205,343,211,348,203,357,203,370,213,390,224,394,230,394,237,398,247,404,253,413,257,416,260,419,270,417,281,419,292,425,299,431,297,441,299,460,297,479,301,499,301,510,305,521,306,530,309,534,312,544,323,561,344,568,355,578,353,580,347,579,344,585,337,585,334,578,331,583,323,591,302,588,286,596,274,594,260,590,254,582,248,576,238,543,234,539,232,531,224,525,221,521,217,512,204,510,205]],["Durazno",62011,[449,411,446,409,443,410,440,420,435,423,419,421,415,429,412,430,410,430,404,426,399,426,400,434,395,443,392,446,388,444,384,440,381,440,377,442,364,457,341,462,333,474,333,479,312,478,308,481,305,486,302,486,296,481,279,482,271,486,263,482,247,490,244,495,244,499,237,500,236,509,228,504,226,505,226,509,219,510,221,516,213,515,204,512,190,521,191,524,197,524,197,533,204,540,212,544,220,543,234,545,237,548,240,556,242,559,256,561,266,566,269,572,281,585,283,596,286,600,301,599,304,595,303,585,305,583,314,588,324,588,328,595,331,597,340,597,352,599,359,595,361,590,363,589,377,587,386,589,392,587,401,583,410,576,420,577,423,576,452,559,456,554,471,546,476,548,479,547,489,538,500,532,502,527,513,519,515,515,492,514,490,510,475,501,471,496,468,490,469,480,465,471,470,466,466,454,471,435,470,427,467,421,461,421,455,417,452,417]],["Cerro Largo",91025,[644,317,625,302,596,274,588,286,591,302,583,323,578,331,585,334,585,337,579,344,580,347,578,353,563,356,553,351,550,359,545,366,544,369,546,375,540,388,532,395,528,400,523,402,510,416,500,419,485,414,480,415,467,421,470,427,471,433,466,452,470,466,465,471,469,480,468,491,473,500,490,510,492,514,515,515,512,506,514,501,528,493,534,487,543,482,554,481,565,478,577,479,582,473,589,473,593,467,605,466,619,460,623,463,636,465,640,467,648,468,659,475,663,473,661,467,667,461,673,458,676,460,690,469,716,467,725,468,741,466,746,470,752,470,757,473,767,471,789,475,799,465,798,459,788,448,776,441,769,440,754,433,745,423,732,413,720,396,717,378,708,362,704,352,703,343,687,337,680,326,674,322,665,320,661,315,656,312,650,313]],["Soriano",83685,[152,528,150,525,149,520,138,515,125,519,122,526,119,526,105,521,98,522,91,519,86,519,81,524,72,528,72,534,68,535,61,534,57,536,59,545,62,548,60,555,54,550,49,553,47,556,46,566,33,566,22,579,8,587,10,591,9,595,1,606,1,610,2,621,0,636,1,652,4,668,25,661,41,651,60,655,67,666,77,665,90,666,98,673,118,680,132,679,157,672,163,674,172,681,205,684,200,678,197,662,188,646,192,620,190,618,184,616,178,609,171,587,165,582,164,579,166,575,194,540,197,533,184,539,182,538,180,532,176,537,174,537,172,530,168,527,159,524]],["Salto",136197,[133,134,129,132,121,124,109,115,102,114,100,115,96,121,97,132,95,141,84,143,81,145,80,148,87,159,88,168,81,179,80,187,81,199,76,208,71,212,68,227,57,235,55,241,59,245,60,246,66,244,73,245,74,242,80,240,87,242,98,248,101,257,104,259,127,264,144,274,160,278,167,287,183,292,191,297,207,299,216,296,225,300,242,297,251,300,261,301,270,307,279,307,291,310,298,308,300,304,308,293,318,289,316,269,313,263,319,247,324,242,328,235,333,232,339,225,343,211,338,205,339,201,344,197,356,193,361,185,365,172,350,158,345,151,339,146,301,138,298,139,294,147,287,150,284,154,275,156,262,166,249,168,226,165,216,166,207,171,193,166,181,155,153,142,144,135]]];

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
    // Huella del archivo: si alguien cambia Three.js en el CDN, el navegador no lo ejecuta
    s.integrity = "sha512-dLxUelApnYxpLt6K2iomGngnHO83iUvZytA3YjDUCjT0HDOHKXnVYdf3hU4JjM8uEhxf9nD1/ey98U3t2vZ0qQ==";
    s.crossOrigin = "anonymous";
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
      (fuerte ? "" : "-webkit-mask-image:linear-gradient(#000,transparent 80%);mask-image:linear-gradient(#000,transparent 80%);");
    document.body.insertBefore(lienzo, document.body.firstChild);

    var render;
    try {
      render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (e) { lienzo.remove(); return; }
    render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    render.setClearColor(0x000000, 0);

    var escena = new THREE.Scene();
    var camara = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

    var pais = new THREE.Group();
    escena.add(pais);

    var ESCALA = 18 / 800;           // el mapa mide unas 18 unidades de ancho
    var CX = 400, CY = 447;           // centro del mapa SVG
    var maxPob = 0;
    DEPTOS.forEach(function (d) { if (d[1] > maxPob) maxPob = d[1]; });

    var matBloque = new THREE.MeshStandardMaterial({ color: 0xc8371e, roughness: 0.6, metalness: 0.05, transparent: true });
    var matBorde = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true });

    var bloques = [];
    DEPTOS.forEach(function (d) {
      var p = d[2], forma = new THREE.Shape();
      var sx = 0, sy = 0, n = p.length / 2;
      for (var i = 0; i < p.length; i += 2) {
        var x = (p[i] - CX) * ESCALA, y = -(p[i + 1] - CY) * ESCALA;
        if (i === 0) forma.moveTo(x, y); else forma.lineTo(x, y);
        sx += p[i]; sy += p[i + 1];
      }
      forma.closePath();
      var geo = new THREE.ExtrudeGeometry(forma, { depth: 1, bevelEnabled: false });
      var mat = matBloque.clone();
      var malla = new THREE.Mesh(geo, mat);
      var borde = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), matBorde);
      malla.add(borde);
      // La forma está en el plano XY: se acuesta para que el norte quede al fondo y el sur cerca
      malla.rotation.x = -Math.PI / 2;
      // Altura: raíz cuadrada de los habitantes, para que Montevideo no tape al resto
      var alto = 0.35 + 3.2 * Math.sqrt(d[1] / maxPob);
      malla.userData = { alto: alto, nivel: Math.sqrt(d[1] / maxPob), norte: (sy / n) / 895 };
      malla.scale.z = alto;
      pais.add(malla);
      bloques.push(malla);
    });

    // Puntos que flotan sobre el país
    var N = fuerte ? 360 : 200;
    var pos = new Float32Array(N * 3);
    for (var k = 0; k < N; k++) {
      pos[k * 3] = (Math.random() - 0.5) * 34;
      pos[k * 3 + 1] = Math.random() * 10;
      pos[k * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    var gpuntos = new THREE.BufferGeometry();
    gpuntos.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var matPunto = new THREE.PointsMaterial({ size: 0.1, color: 0xc8371e, transparent: true, depthWrite: false });
    var puntos = new THREE.Points(gpuntos, matPunto);
    escena.add(puntos);

    escena.add(new THREE.AmbientLight(0xffffff, 0.55));
    var luz = new THREE.DirectionalLight(0xffffff, 0.9);
    luz.position.set(-6, 14, 10);
    escena.add(luz);

    // Colores según modo claro u oscuro: de un tono claro (pocos habitantes) al rojo de la marca (muchos)
    var claro = new THREE.Color(), fuerteC = new THREE.Color();
    function aplicarModo() {
      var esOscuro = oscuro && oscuro.matches;
      var tema = document.documentElement.getAttribute("data-theme");
      if (tema === "dark") esOscuro = true;
      if (tema === "light") esOscuro = false;
      claro.setHex(esOscuro ? 0x4a3f38 : 0xf2c4b8);
      fuerteC.setHex(esOscuro ? 0xff7a5f : 0xc8371e);
      var a = fuerte ? 1 : 0.5;
      bloques.forEach(function (b) {
        b.material.color.copy(claro).lerp(fuerteC, b.userData.nivel);
        b.material.opacity = (esOscuro ? 0.75 : 0.7) * a;
      });
      matBorde.color.setHex(esOscuro ? 0x141311 : 0xffffff);
      matBorde.opacity = 0.8 * a;
      matPunto.color.copy(fuerteC);
      matPunto.opacity = 0.55 * a;
    }
    aplicarModo();
    if (oscuro && oscuro.addEventListener) oscuro.addEventListener("change", aplicarModo);
    new MutationObserver(aplicarModo).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    var angosto = false, lejos = 26;
    function medir() {
      var w = window.innerWidth, h = window.innerHeight;
      render.setSize(w, h, false);
      camara.aspect = w / h;
      // Pantalla vertical (celular, tablet): la cámara se aleja para que entre todo el país
      angosto = camara.aspect < 1.25;
      lejos = Math.max(26, 26 * 1.05 / camara.aspect);
      camara.updateProjectionMatrix();
    }
    medir();
    window.addEventListener("resize", medir);

    var mx = 0, my = 0;
    window.addEventListener("pointermove", function (e) {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    // En pantallas anchas el mapa se corre a la derecha para dejar el texto libre a la izquierda
    function ubicar(t) {
      var dx = (!angosto && fuerte) ? 6 : 0;
      pais.position.x = dx;
      camara.position.x += (dx * 0.4 + mx * 3 - camara.position.x) * 0.04;
      camara.position.y += (lejos * 0.62 - my * 2 - camara.position.y) * 0.04;
      camara.position.z = lejos * 0.78;
      camara.lookAt(dx * 0.4, 0, 0);
    }
    camara.position.set(0, 16, 20);

    var reloj = new THREE.Clock();
    var activo = true, pedido = 0;
    function cuadro() {
      var t = reloj.getElapsedTime();
      // Una ola baja de norte a sur cada 9 segundos y levanta cada departamento al pasar
      var ola = (t / 9) % 1.4 - 0.2;
      for (var i = 0; i < bloques.length; i++) {
        var u = bloques[i].userData;
        var cerca = Math.max(0, 1 - Math.abs(u.norte - ola) / 0.12);
        bloques[i].scale.z = u.alto * (1 + 0.35 * cerca) + 0.02 * Math.sin(t * 1.3 + i);
      }
      pais.rotation.y = Math.sin(t * 0.12) * 0.3 + mx * 0.25;
      pais.position.y = -Math.min((window.scrollY || 0) / 300, 4);
      puntos.rotation.y = -t * 0.015;
      ubicar(t);
      render.render(escena, camara);
      if (activo) pedido = requestAnimationFrame(cuadro);
    }

    if (menosMovimiento) {
      // Quien pide menos movimiento ve una sola imagen quieta
      activo = false;
      for (var r = 0; r < 120; r++) ubicar(0);
      cuadro();
      window.addEventListener("resize", function () { cuadro(); });
    } else {
      for (var q = 0; q < 120; q++) ubicar(0);
      cuadro();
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
