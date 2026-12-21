/* Estado Abierto · Recorré Uruguay
   Una persona camina sobre un Uruguay chico en 3D. El departamento que pisa se ilumina
   y sus datos aparecen debajo del mapa. Se mueve tocando el mapa (camina hasta ahí),
   con las flechas o con WASD cuando el mapa tiene el foco, o eligiendo en la lista.
   Datos de cada departamento: copiados de la página "En qué gasta el Estado" (/gasto/):
   habitantes (INE, Censo 2023), gasto de la intendencia 2024 (OPP según Montevideo Portal),
   funcionarios cada 10.000 habitantes (2021) y gastos observados por el Tribunal de Cuentas
   (Memoria anual 2024; monto en miles de pesos). Si cambian allá, hay que cambiarlos acá.
   La cantidad de compras sale en vivo de /datos/intendencias/<departamento>.json.
   Sin WebGL, la lista y los datos funcionan igual. */
(function () {
  var yo = document.currentScript;
  var vistaPrevia = yo && yo.hasAttribute("data-vista-previa");
  var THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  var THREE_SRI = "sha512-dLxUelApnYxpLt6K2iomGngnHO83iUvZytA3YjDUCjT0HDOHKXnVYdf3hU4JjM8uEhxf9nD1/ey98U3t2vZ0qQ==";

  var DEPTOS=[{"n":"Río Negro","p":57334,"g":2067.5,"ga":null,"f":291,"o":null,"c":[152,472],"s":[234,406,227,405,210,398,203,402,190,403,176,412,166,410,156,413,146,412,141,417,135,419,129,428,103,432,100,440,95,442,67,436,64,430,51,419,38,420,40,430,43,435,46,452,45,454,47,476,58,490,59,495,58,502,54,519,46,528,40,531,20,530,14,533,11,538,14,566,4,578,4,581,4,584,8,587,22,579,33,566,46,566,47,556,49,553,54,550,60,555,62,554,62,548,59,545,57,536,61,534,68,535,72,534,72,528,74,527,81,524,86,519,89,518,98,522,106,521,119,526,122,526,125,519,134,516,141,515,149,520,150,527,154,528,160,524,168,527,172,530,174,537,176,537,180,532,182,538,184,539,197,533,197,524,191,524,190,521,201,513,207,513,216,516,221,516,219,510,226,509,226,505,228,504,236,509,237,500,244,499,246,491,249,488,256,486,263,482,266,483,272,466,272,457,276,451,282,420,266,409,258,406,241,405]},{"n":"Paysandú","p":121843,"g":null,"ga":null,"f":null,"o":null,"c":[165,348],"s":[207,299,190,297,183,292,167,287,160,278,144,274,127,264,104,259,101,257,98,248,83,240,75,241,73,245,66,244,60,246,68,254,69,262,59,297,57,300,43,304,37,311,36,314,43,323,45,336,43,351,38,360,50,378,52,383,51,388,36,412,38,420,51,419,64,430,67,436,95,442,100,440,103,432,129,428,135,419,140,417,146,412,156,413,166,410,176,412,190,403,203,402,210,398,231,406,255,406,266,409,282,420,293,392,312,374,318,351,322,341,323,323,329,319,330,317,325,309,324,297,318,289,308,293,300,304,298,308,292,310,279,307,270,307,261,301,251,300,242,297,225,300,215,296]},{"n":"Flores","p":26271,"g":1410.1,"ga":null,"f":335,"o":[3,115231],"c":[233,615],"s":[212,544,204,540,197,533,194,540,164,577,165,582,172,588,174,597,177,601,178,608,184,616,190,618,192,620,188,646,197,662,200,678,205,684,234,689,243,685,252,675,267,670,276,664,297,673,300,670,302,665,303,646,297,636,289,605,282,594,280,584,269,572,266,566,256,561,242,559,236,546,220,543]},{"n":"Artigas","p":77487,"g":2140,"ga":1,"f":213,"o":[2684,118763],"c":[221,91],"s":[223,0,211,3,205,2,201,4,194,15,192,25,189,30,184,33,180,34,176,31,172,34,166,30,163,30,156,35,150,30,136,31,131,28,128,19,125,15,121,15,120,17,123,28,122,35,118,40,85,73,83,79,83,86,92,103,96,121,102,114,109,115,121,124,131,133,144,135,153,142,181,155,190,164,197,168,207,171,216,166,226,165,247,168,263,165,275,156,284,154,287,150,294,147,299,139,304,138,340,147,364,170,364,146,368,132,365,122,355,114,347,100,341,95,339,90,334,84,308,66,303,57,288,45,280,36,272,33,271,26,268,22,251,11,247,5,242,1,230,2]},{"n":"San José","p":119714,"g":null,"ga":null,"f":null,"o":null,"c":[259,749],"s":[297,673,276,664,267,670,252,675,243,685,237,688,233,689,205,684,209,696,219,705,225,718,217,725,209,728,202,733,201,739,205,745,202,755,201,762,191,772,201,777,208,784,208,786,231,806,233,811,247,818,269,822,283,830,294,828,299,829,312,835,313,834,311,822,297,811,296,799,297,795,301,793,307,785,305,778,306,769,296,756,296,753,301,750,303,746,303,733,299,721,304,708]},{"n":"Colonia","p":135797,"g":null,"ga":null,"f":null,"o":[1,13325],"c":[119,715],"s":[70,666,66,665,60,655,41,651,25,661,4,668,8,680,19,688,32,707,35,718,37,720,52,723,59,734,64,737,75,750,82,759,81,766,84,771,88,772,90,775,88,776,102,777,127,768,131,768,136,773,145,769,149,769,151,771,155,769,162,769,164,771,191,772,201,762,202,755,205,745,201,739,202,733,209,728,217,725,225,718,219,705,209,696,205,684,172,681,163,674,157,672,132,679,118,680,98,673,89,666]},{"n":"Rocha","p":80707,"g":null,"ga":null,"f":235,"o":[2792,351087],"c":[666,682],"s":[739,635,735,627,739,582,736,555,736,542,738,533,724,537,701,545,697,554,689,558,682,568,673,571,668,581,661,587,650,592,645,596,635,598,632,609,611,625,609,632,610,644,604,655,603,665,594,677,597,708,592,727,593,757,592,762,587,763,585,771,592,791,586,806,586,817,589,827,586,833,587,837,623,817,624,815,623,811,618,808,618,809,616,810,615,805,621,801,624,796,617,793,624,794,630,798,628,805,631,810,627,815,644,812,646,804,648,802,670,779,681,771,701,762,699,752,703,739,712,724,735,702,745,661,754,648,759,644,754,644,750,636,748,634]},{"n":"Montevideo","p":1302954,"g":34751.6,"ga":null,"f":61,"o":[440,1909445],"c":[334,841],"s":[334,830,328,827,323,821,317,821,312,824,313,831,312,836,308,837,303,841,304,844,320,856,328,856,332,850,336,852,334,856,340,857,343,862,344,858,346,857,350,854,356,855,361,852,358,841,361,832,360,831,354,831,346,822,340,824]},{"n":"Maldonado","p":212951,"g":14370.6,"ga":null,"f":null,"o":[21,1175416],"c":[538,794],"s":[522,868,525,867,529,863,571,845,576,841,587,837,586,833,589,827,586,817,586,806,592,791,588,784,586,767,587,763,592,762,594,746,592,727,597,708,594,677,586,685,580,698,566,702,561,705,559,709,550,726,549,737,544,744,540,762,532,767,517,772,504,784,491,785,469,802,445,804,448,809,454,816,453,824,459,831,460,837,466,840,477,854,483,855,497,852,507,852,510,854,511,858,517,858,522,862,523,864]},{"n":"Lavalleja","p":59175,"g":2200,"ga":1,"f":237,"o":[3449,39394],"c":[520,678],"s":[592,591,580,588,576,585,559,582,549,573,542,571,529,577,525,576,516,572,508,574,498,579,500,584,499,593,495,597,486,601,480,615,469,619,467,622,467,628,472,636,472,640,472,647,466,661,465,668,457,675,449,689,447,696,437,706,433,716,423,728,429,751,436,764,435,781,444,796,445,804,469,802,491,785,504,784,517,772,532,767,540,762,544,744,549,737,550,726,560,706,568,701,580,698,588,682,594,677,603,665,604,655,610,644,609,632,611,625,632,609,635,598,645,596,647,594,631,586,623,574,620,573,613,575,604,581,600,588]},{"n":"Florida","p":70325,"g":null,"ga":null,"f":null,"o":[1292,587498],"c":[388,651],"s":[498,579,494,573,500,564,503,556,500,532,489,538,479,547,476,548,471,546,467,548,456,554,452,559,423,576,420,577,410,576,401,583,387,589,377,587,363,589,361,590,359,595,353,599,340,597,331,597,328,595,324,588,314,588,306,583,304,583,304,595,303,598,298,600,286,600,297,636,303,648,302,666,297,673,304,708,300,723,303,733,303,746,301,750,296,753,296,756,306,769,310,757,314,756,324,755,334,759,346,757,352,745,366,735,384,740,390,739,405,731,423,728,433,716,437,706,447,696,449,689,457,675,465,668,466,661,472,647,472,640,472,636,467,628,467,622,469,619,480,615,486,601,495,597,499,593,500,584]},{"n":"Canelones","p":608956,"g":13583.5,"ga":null,"f":72,"o":[75,580864],"c":[378,790],"s":[445,804,444,796,435,781,436,764,429,751,423,728,405,731,390,739,384,740,366,735,352,745,347,755,344,758,333,759,326,756,321,755,312,756,309,760,305,777,307,785,301,793,296,797,297,809,297,811,308,820,312,824,321,820,324,822,331,829,335,829,340,824,346,822,354,831,360,832,358,845,361,852,383,837,397,831,403,833,412,830,419,833,426,831,440,836,460,837,459,831,453,824,454,816,448,809]},{"n":"Treinta y Tres","p":47706,"g":1923.9,"ga":null,"f":263,"o":[2203,167515],"c":[629,512],"s":[691,469,688,468,676,460,673,458,667,461,661,467,663,473,659,475,648,468,640,467,617,460,605,466,593,467,589,473,582,473,577,479,564,478,554,481,543,482,534,487,528,493,522,495,513,502,512,506,515,515,512,520,501,528,500,532,502,558,500,564,494,573,498,579,505,575,516,572,525,576,529,577,544,572,549,573,559,582,576,585,580,588,592,591,600,588,604,581,613,575,620,573,623,574,631,586,647,594,650,592,658,590,665,584,673,571,682,568,689,558,695,555,701,545,724,537,738,533,744,523,767,506,770,501,771,491,789,475,767,471,757,473,752,470,746,470,741,466,725,468,716,467]},{"n":"Tacuarembó","p":96013,"g":null,"ga":null,"f":null,"o":[78,865607],"c":[400,355],"s":[426,299,422,297,419,290,417,280,419,270,416,260,413,257,404,253,398,247,394,237,394,230,391,224,370,213,357,203,351,202,346,205,343,211,338,227,332,233,328,235,324,242,319,247,314,261,317,271,318,289,324,297,325,309,329,318,323,323,322,341,318,351,312,374,290,396,282,420,276,451,272,457,272,466,266,483,271,486,279,482,288,481,296,481,302,486,305,486,308,481,312,478,333,479,333,474,341,462,364,457,377,442,381,440,384,440,388,444,392,446,397,441,400,434,399,426,401,425,404,426,410,430,412,430,415,429,419,421,432,424,438,422,440,420,442,412,446,409,449,411,452,417,455,417,462,422,480,415,485,414,500,419,506,418,514,413,523,402,528,400,532,395,540,388,546,375,544,369,545,366,550,359,553,351,563,356,568,355,561,344,544,323,534,312,530,309,521,306,510,305,499,301,479,301,460,297,441,299,431,297]},{"n":"Rivera","p":109300,"g":null,"ga":null,"f":98,"o":[1,129690],"c":[477,242],"s":[503,215,498,212,488,204,480,200,472,184,466,179,463,167,461,164,440,141,432,136,427,131,421,131,419,133,418,147,416,148,406,148,402,159,388,170,365,172,358,192,340,200,338,205,343,211,348,203,357,203,370,213,390,224,394,230,394,237,398,247,404,253,413,257,416,260,419,270,417,281,419,292,425,299,431,297,441,299,460,297,479,301,499,301,510,305,521,306,530,309,534,312,544,323,561,344,568,355,578,353,580,347,579,344,585,337,585,334,578,331,583,323,591,302,588,286,596,274,594,260,590,254,582,248,576,238,543,234,539,232,531,224,525,221,521,217,512,204,510,205]},{"n":"Durazno","p":62011,"g":null,"ga":null,"f":null,"o":null,"c":[364,517],"s":[449,411,446,409,443,410,440,420,435,423,419,421,415,429,412,430,410,430,404,426,399,426,400,434,395,443,392,446,388,444,384,440,381,440,377,442,364,457,341,462,333,474,333,479,312,478,308,481,305,486,302,486,296,481,279,482,271,486,263,482,247,490,244,495,244,499,237,500,236,509,228,504,226,505,226,509,219,510,221,516,213,515,204,512,190,521,191,524,197,524,197,533,204,540,212,544,220,543,234,545,237,548,240,556,242,559,256,561,266,566,269,572,281,585,283,596,286,600,301,599,304,595,303,585,305,583,314,588,324,588,328,595,331,597,340,597,352,599,359,595,361,590,363,589,377,587,386,589,392,587,401,583,410,576,420,577,423,576,452,559,456,554,471,546,476,548,479,547,489,538,500,532,502,527,513,519,515,515,492,514,490,510,475,501,471,496,468,490,469,480,465,471,470,466,466,454,471,435,470,427,467,421,461,421,455,417,452,417]},{"n":"Cerro Largo","p":91025,"g":null,"ga":null,"f":null,"o":[1441,157993],"c":[616,412],"s":[644,317,625,302,596,274,588,286,591,302,583,323,578,331,585,334,585,337,579,344,580,347,578,353,563,356,553,351,550,359,545,366,544,369,546,375,540,388,532,395,528,400,523,402,510,416,500,419,485,414,480,415,467,421,470,427,471,433,466,452,470,466,465,471,469,480,468,491,473,500,490,510,492,514,515,515,512,506,514,501,528,493,534,487,543,482,554,481,565,478,577,479,582,473,589,473,593,467,605,466,619,460,623,463,636,465,640,467,648,468,659,475,663,473,661,467,667,461,673,458,676,460,690,469,716,467,725,468,741,466,746,470,752,470,757,473,767,471,789,475,799,465,798,459,788,448,776,441,769,440,754,433,745,423,732,413,720,396,717,378,708,362,704,352,703,343,687,337,680,326,674,322,665,320,661,315,656,312,650,313]},{"n":"Soriano","p":83685,"g":null,"ga":null,"f":null,"o":[2997,631341],"c":[104,604],"s":[152,528,150,525,149,520,138,515,125,519,122,526,119,526,105,521,98,522,91,519,86,519,81,524,72,528,72,534,68,535,61,534,57,536,59,545,62,548,60,555,54,550,49,553,47,556,46,566,33,566,22,579,8,587,10,591,9,595,1,606,1,610,2,621,0,636,1,652,4,668,25,661,41,651,60,655,67,666,77,665,90,666,98,673,118,680,132,679,157,672,163,674,172,681,205,684,200,678,197,662,188,646,192,620,190,618,184,616,178,609,171,587,165,582,164,579,166,575,194,540,197,533,184,539,182,538,180,532,176,537,174,537,172,530,168,527,159,524]},{"n":"Salto","p":136197,"g":null,"ga":null,"f":null,"o":null,"c":[212,216],"s":[133,134,129,132,121,124,109,115,102,114,100,115,96,121,97,132,95,141,84,143,81,145,80,148,87,159,88,168,81,179,80,187,81,199,76,208,71,212,68,227,57,235,55,241,59,245,60,246,66,244,73,245,74,242,80,240,87,242,98,248,101,257,104,259,127,264,144,274,160,278,167,287,183,292,191,297,207,299,216,296,225,300,242,297,251,300,261,301,270,307,279,307,291,310,298,308,300,304,308,293,318,289,316,269,313,263,319,247,324,242,328,235,333,232,339,225,343,211,338,205,339,201,344,197,356,193,361,185,365,172,350,158,345,151,339,146,301,138,298,139,294,147,287,150,284,154,275,156,262,166,249,168,226,165,216,166,207,171,193,166,181,155,153,142,144,135]}];

  var caja = document.getElementById("rec-escena");
  var datos = document.getElementById("rec-datos");
  var sel = document.getElementById("rec-sel");
  var chip = document.getElementById("rec-chip");
  var ayuda = document.getElementById("rec-ayuda");
  if (!datos || !sel) return;

  var POB_TOTAL = 3499451; // Censo 2023, igual que en /gasto/
  function fmt(n, dec) { return Number(n).toLocaleString("es-UY", { maximumFractionDigits: dec || 0, minimumFractionDigits: 0 }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(n) { return n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "-"); }
  function enlace(ruta) { return vistaPrevia ? ruta.replace(/\/(#|$)/, "/index.html$1") : "/" + ruta; }

  // ---------- panel de datos ----------
  var compras = {};
  var actual = null;
  function fila(etiqueta, valor, nota) {
    return '<div class="rec-fila"><span>' + esc(etiqueta) + (nota ? "<small>" + esc(nota) + "</small>" : "") +
      "</span><b>" + (valor == null ? '<span class="rec-nd">Sin dato publicado</span>' : esc(valor)) + "</b></div>";
  }
  function mostrar(d) {
    if (actual === d) return;
    actual = d;
    sel.value = d.n;
    if (chip) chip.textContent = d.n;
    var h = "<h3>" + esc(d.n) + "</h3>";
    h += fila("Habitantes", fmt(d.p), "Censo 2023, " + fmt(d.p / POB_TOTAL * 100, 1) + "% del país");
    h += fila("Gasto de la intendencia", d.g ? (d.ga ? "Unos " : "") + "$ " + fmt(d.g) + " millones" : null, "2024");
    h += fila("Gasto por habitante", d.g ? "$ " + fmt(d.g * 1e6 / d.p) : null, "por año, cálculo de Estado Abierto");
    h += fila("Funcionarios cada 10.000 habitantes", d.f ? fmt(d.f) : null, "diciembre de 2021");
    h += fila("Gastos observados por el Tribunal de Cuentas", d.o ? fmt(d.o[0]) + (d.o[0] === 1 ? " gasto" : " gastos") + " por $ " + fmt(d.o[1] / 1000, d.o[1] < 100000 ? 1 : 0) + " millones" : null, "2024");
    h += '<div class="rec-fila" id="rec-compras"><span>Compras en nuestros datos abiertos<small>buscando…</small></span><b>…</b></div>';
    var s = slug(d.n);
    h += '<p class="rec-links"><a href="' + enlace("gasto/#intendencias") + '">Ver todo sobre ' + esc(d.n) + " en el mapa del gasto</a>" +
      '<a href="' + (vistaPrevia ? "" : "/") + "datos/intendencias/" + s + '.csv">Descargar sus compras (CSV)</a></p>';
    datos.innerHTML = h;
    cargarCompras(d.n, s);
  }
  function pintarCompras(n, j) {
    if (!actual || actual.n !== n) return;
    var el = document.getElementById("rec-compras");
    if (!el) return;
    if (!j) { el.innerHTML = "<span>Compras en nuestros datos abiertos</span><b><span class=\"rec-nd\">No se pudo leer ahora</span></b>"; return; }
    el.innerHTML = "<span>Compras en nuestros datos abiertos<small>revisado " + esc(j.revisado || "") + "</small></span><b>" + esc(fmt(j.cantidad || 0)) + "</b>";
  }
  function cargarCompras(n, s) {
    if (compras[n] !== undefined) return pintarCompras(n, compras[n]);
    fetch((vistaPrevia ? "" : "/") + "datos/intendencias/" + s + ".json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (j) { compras[n] = j; pintarCompras(n, j); });
  }

  DEPTOS.slice().sort(function (a, b) { return a.n.localeCompare(b.n, "es"); }).forEach(function (d) {
    var o = document.createElement("option"); o.value = d.n; o.textContent = d.n; sel.appendChild(o);
  });
  var porNombre = {};
  DEPTOS.forEach(function (d) { porNombre[d.n] = d; });
  var inicio = porNombre["Durazno"];
  mostrar(inicio);

  // Punto dentro de un polígono (coordenadas del mapa SVG)
  function dentro(x, y, p) {
    var ins = false, n = p.length / 2;
    for (var a = 0, b = n - 1; a < n; b = a++) {
      var xa = p[2 * a], ya = p[2 * a + 1], xb = p[2 * b], yb = p[2 * b + 1];
      if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) ins = !ins;
    }
    return ins;
  }
  function deptoEn(sx, sy) {
    for (var i = 0; i < DEPTOS.length; i++) if (dentro(sx, sy, DEPTOS[i].s)) return DEPTOS[i];
    return null;
  }

  // ---------- escena 3D ----------
  function sinEscena() {
    if (caja) caja.hidden = true;
    if (ayuda) ayuda.textContent = "Elegí un departamento en la lista para ver sus datos.";
    sel.addEventListener("change", function () { mostrar(porNombre[sel.value]); });
  }
  function hayWebGL() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); }
    catch (e) { return false; }
  }
  if (!caja || !hayWebGL()) return sinEscena();

  var s3 = document.createElement("script");
  s3.src = THREE_URL; s3.integrity = THREE_SRI; s3.crossOrigin = "anonymous"; s3.async = true;
  s3.onload = function () { try { arrancar(); } catch (e) { sinEscena(); } };
  s3.onerror = sinEscena;
  if (window.THREE) arrancar(); else document.head.appendChild(s3);

  function arrancar() {
    var THREE = window.THREE;
    var menosMovimiento = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var oscuroMQ = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");

    var lienzo = document.createElement("canvas");
    lienzo.tabIndex = 0;
    lienzo.setAttribute("aria-label", "Mapa 3D de Uruguay con una persona. Con el foco acá, las flechas o WASD la hacen caminar. Los datos del departamento que pisa aparecen debajo.");
    caja.appendChild(lienzo);

    var render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "low-power" });
    render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    render.setClearColor(0x000000, 0);

    var escena = new THREE.Scene();
    var camara = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

    var S = 18 / 800, CX = 400, CY = 447, ALTO = 0.35;
    function aMundo(sx, sy) { return { x: (sx - CX) * S, z: (sy - CY) * S }; }
    function aMapa(x, z) { return { x: x / S + CX, y: z / S + CY }; }

    // Agua alrededor
    var matAgua = new THREE.MeshStandardMaterial({ color: 0xbcd3dd, roughness: 1, transparent: true, opacity: 0.7 });
    var agua = new THREE.Mesh(new THREE.CircleGeometry(30, 48), matAgua);
    agua.rotation.x = -Math.PI / 2; agua.position.y = -0.02;
    escena.add(agua);

    // Fondo del mapa: el Sol de Mayo de la bandera uruguaya, grande, sobre todo el país.
    // Cada departamento muestra su parte del sol.
    var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    DEPTOS.forEach(function (d) {
      for (var i = 0; i < d.s.length; i += 2) {
        var w = aMundo(d.s[i], d.s[i + 1]);
        if (w.x < minX) minX = w.x; if (w.x > maxX) maxX = w.x;
        if (w.z < minZ) minZ = w.z; if (w.z > maxZ) maxZ = w.z;
      }
    });
    // Sol de Mayo como en la bandera: 16 rayos que alternan rectos y ondulados, y la cara.
    // g: contexto 2D; (cx, cy): centro; R: largo de los rayos.
    function dibujarSol(g, cx, cy, R) {
      var r = R * 0.4, ORO = "#fcd116", CAFE = "#7b3f00";
      g.save();
      g.translate(cx, cy);
      g.lineJoin = "round"; g.lineCap = "round";
      g.lineWidth = Math.max(2, R * 0.008);
      g.fillStyle = ORO; g.strokeStyle = CAFE;
      for (var n = 0; n < 16; n++) {
        var a = n / 16 * Math.PI * 2 - Math.PI / 2;
        var ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
        g.beginPath();
        if (n % 2 === 0) {
          // Rayo recto
          var ab = Math.PI / 16 * 0.62;
          g.moveTo(Math.cos(a - ab) * r * 0.96, Math.sin(a - ab) * r * 0.96);
          g.lineTo(ux * R, uy * R);
          g.lineTo(Math.cos(a + ab) * r * 0.96, Math.sin(a + ab) * r * 0.96);
        } else {
          // Rayo ondulado (flamígero)
          var L = R * 0.9, base = r * 0.17, izq = [], der = [];
          for (var k = 0; k <= 24; k++) {
            var t = k / 24, rho = r * 0.94 + t * (L - r * 0.94);
            var off = Math.sin(t * Math.PI * 3) * base * 0.7 * (1 - t * 0.6);
            var hw = base * (1 - t) + 0.5;
            izq.push([ux * rho + vx * (off - hw), uy * rho + vy * (off - hw)]);
            der.push([ux * rho + vx * (off + hw), uy * rho + vy * (off + hw)]);
          }
          g.moveTo(izq[0][0], izq[0][1]);
          for (var p = 1; p < izq.length; p++) g.lineTo(izq[p][0], izq[p][1]);
          for (var q = der.length - 1; q >= 0; q--) g.lineTo(der[q][0], der[q][1]);
        }
        g.closePath(); g.fill(); g.stroke();
      }
      // Disco
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.lineWidth = Math.max(2, R * 0.012); g.stroke();
      // Cara
      g.lineWidth = Math.max(2, R * 0.009);
      function arco(x, y, rx, ry, a0, a1) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, a0, a1); g.stroke(); }
      [-1, 1].forEach(function (s) {
        arco(s * r * 0.33, -r * 0.2, r * 0.17, r * 0.09, Math.PI * 1.08, Math.PI * 1.92); // ceja
        g.beginPath(); g.ellipse(s * r * 0.33, -r * 0.06, r * 0.13, r * 0.055, 0, 0, Math.PI * 2); g.stroke(); // ojo
        g.beginPath(); g.arc(s * r * 0.33, -r * 0.06, r * 0.04, 0, Math.PI * 2); g.fillStyle = CAFE; g.fill(); g.fillStyle = ORO; // pupila
        arco(s * r * 0.44, r * 0.28, r * 0.1, r * 0.08, 0, Math.PI * 2); // mejilla
      });
      // Nariz
      g.beginPath();
      g.moveTo(0, -r * 0.08);
      g.quadraticCurveTo(r * 0.04, r * 0.1, r * 0.09, r * 0.2);
      g.quadraticCurveTo(0, r * 0.26, -r * 0.09, r * 0.2);
      g.stroke();
      // Boca
      g.beginPath();
      g.moveTo(-r * 0.17, r * 0.46);
      g.quadraticCurveTo(-r * 0.06, r * 0.4, 0, r * 0.43);
      g.quadraticCurveTo(r * 0.06, r * 0.4, r * 0.17, r * 0.46);
      g.quadraticCurveTo(0, r * 0.58, -r * 0.17, r * 0.46);
      g.stroke();
      g.restore();
    }
    function dibujarBandera() {
      var H = 1024, W = Math.round(H * (maxX - minX) / (maxZ - minZ));
      var c = document.createElement("canvas"); c.width = W; c.height = H;
      var g = c.getContext("2d");
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
      dibujarSol(g, W / 2, H / 2, Math.min(W, H) * 0.6);
      return c;
    }
    var textura;
    try { textura = new THREE.CanvasTexture(dibujarBandera()); } catch (e) { textura = null; }
    if (textura) {
      // Las coordenadas de la tapa de cada losa son las del plano del mapa: se llevan al rango 0..1 de la bandera
      textura.repeat.set(1 / (maxX - minX), 1 / (maxZ - minZ));
      textura.offset.set(-minX / (maxX - minX), maxZ / (maxZ - minZ));
      if (render.capabilities && render.capabilities.getMaxAnisotropy) textura.anisotropy = Math.min(4, render.capabilities.getMaxAnisotropy());
    }

    // Departamentos
    var losas = [];
    var matBorde = new THREE.LineBasicMaterial({ color: 0x7b3f00, transparent: true, opacity: 0.55 });
    var matCostado = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.8 });
    DEPTOS.forEach(function (d) {
      var p = d.s, forma = new THREE.Shape();
      for (var i = 0; i < p.length; i += 2) {
        var x = (p[i] - CX) * S, y = -(p[i + 1] - CY) * S;
        if (i === 0) forma.moveTo(x, y); else forma.lineTo(x, y);
      }
      forma.closePath();
      var geo = new THREE.ExtrudeGeometry(forma, { depth: ALTO, bevelEnabled: false });
      var tapa = new THREE.MeshStandardMaterial({ roughness: 0.75, map: textura, color: textura ? 0xffffff : 0xe9e3da });
      var m = new THREE.Mesh(geo, [tapa, matCostado]);
      m.rotation.x = -Math.PI / 2;
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), matBorde));
      m.userData = { d: d, y: 0, tapa: tapa };
      d.losa = m;
      escena.add(m);
      losas.push(m);
    });

    // La persona (diseño propio y simple: cuerpo, cabeza, brazos y piernas)
    var persona = new THREE.Group();
    var matRopa = new THREE.MeshStandardMaterial({ color: 0xc8371e, roughness: 0.6 });
    var matPantalon = new THREE.MeshStandardMaterial({ color: 0x2b2724, roughness: 0.8 });
    var matPiel = new THREE.MeshStandardMaterial({ color: 0xd9a27a, roughness: 0.7 });
    var E = 1.26; // escala de la persona (3 veces el tamaño anterior)
    function pieza(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x * E, y * E, z * E); return m; }
    var torso = pieza(new THREE.BoxGeometry(0.5 * E, 0.62 * E, 0.3 * E), matRopa, 0, 1.12, 0);
    var cabeza = pieza(new THREE.SphereGeometry(0.2 * E, 16, 12), matPiel, 0, 1.62, 0);
    persona.add(torso, cabeza);
    function extremidad(mat, ancho, largo, x, y) {
      var piv = new THREE.Group(); piv.position.set(x * E, y * E, 0);
      var g = new THREE.BoxGeometry(ancho * E, largo * E, ancho * E); g.translate(0, -largo * E / 2, 0);
      piv.add(new THREE.Mesh(g, mat)); persona.add(piv); return piv;
    }
    var piernaI = extremidad(matPantalon, 0.18, 0.8, -0.13, 0.8), piernaD = extremidad(matPantalon, 0.18, 0.8, 0.13, 0.8);
    var brazoI = extremidad(matRopa, 0.14, 0.6, -0.34, 1.4), brazoD = extremidad(matRopa, 0.14, 0.6, 0.34, 1.4);
    var sombra = new THREE.Mesh(new THREE.CircleGeometry(0.22 * E * 1.6, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }));
    sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.01;
    persona.add(sombra);
    escena.add(persona);

    escena.add(new THREE.AmbientLight(0xffffff, 0.6));
    var luz = new THREE.DirectionalLight(0xffffff, 0.85);
    luz.position.set(-5, 12, 6);
    escena.add(luz);

    // Colores según el modo (el sol no cambia; el departamento pisado brilla en rojo)
    var esOscuro = false;
    var cAcento = new THREE.Color(), negro = new THREE.Color(0x000000);
    function aplicarModo() {
      esOscuro = oscuroMQ && oscuroMQ.matches;
      var tema = document.documentElement.getAttribute("data-theme");
      if (tema === "dark") esOscuro = true; if (tema === "light") esOscuro = false;
      matAgua.color.setHex(esOscuro ? 0x1c2a30 : 0xbcd3dd);
      cAcento.setHex(esOscuro ? 0xff7a5f : 0xc8371e);
      pintarSeleccion(true);
    }

    // Posición inicial
    var pos = aMundo(inicio.c[0], inicio.c[1]);
    persona.position.set(pos.x, ALTO, pos.z);
    var pisando = inicio, destino = null, teclas = {};

    function pintarSeleccion(todo) {
      losas.forEach(function (m) {
        var on = m.userData.d === pisando;
        m.userData.tapa.emissive.copy(on ? cAcento : negro);
        m.userData.tapa.emissiveIntensity = on ? 0.45 : 0;
        m.userData.objetivo = on ? 0.12 : 0;
        if (todo || menosMovimiento) m.position.y = m.userData.objetivo;
      });
    }
    aplicarModo();
    if (oscuroMQ && oscuroMQ.addEventListener) oscuroMQ.addEventListener("change", aplicarModo);

    function pisar(d) {
      if (!d || d === pisando) return;
      pisando = d;
      pintarSeleccion(false);
      mostrar(d);
    }

    // Tamaño
    function medir() {
      var w = caja.clientWidth, h = caja.clientHeight;
      if (!w || !h) return;
      render.setSize(w, h, false);
      camara.aspect = w / h;
      camara.updateProjectionMatrix();
      if (typeof encuadrar === "function" && esquinas) encuadrar();
    }
    if (window.ResizeObserver) new ResizeObserver(medir).observe(caja); else window.addEventListener("resize", medir);

    // Cámara fija que muestra siempre el país entero (el norte queda al fondo).
    // Se aleja lo justo para que entre todo, también en pantallas angostas.
    var cxm = (minX + maxX) / 2, czm = (minZ + maxZ) / 2;
    var esquinas = [];
    [minX, maxX].forEach(function (x) { [minZ, maxZ].forEach(function (z) { esquinas.push(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, ALTO + 2.4, z)); }); });
    [minZ, maxZ].forEach(function (z) { esquinas.push(new THREE.Vector3(cxm, ALTO + 2.4, z)); });
    var vtmp = new THREE.Vector3();
    function ponerCamara(f) {
      camara.position.set(cxm, 15 * f, czm + 13 * f);
      camara.lookAt(cxm, 0, czm + 0.4);
      camara.updateMatrixWorld();
    }
    function encuadrar() {
      var f = 0.5;
      for (var n = 0; n < 80; n++, f += 0.04) {
        ponerCamara(f);
        var entra = esquinas.every(function (p) { vtmp.copy(p).project(camara); return Math.abs(vtmp.x) < 0.95 && Math.abs(vtmp.y) < 0.93; });
        if (entra) break;
      }
    }
    function ubicarCamara() {}
    medir();

    // Moverse
    var VEL = 3.6;
    function intentarPaso(dx, dz) {
      var nx = persona.position.x + dx, nz = persona.position.z + dz;
      var m = aMapa(nx, nz), d = deptoEn(m.x, m.y);
      if (!d) return false; // no se sale de Uruguay
      persona.position.x = nx; persona.position.z = nz;
      persona.rotation.y = Math.atan2(dx, dz);
      pisar(d);
      return true;
    }

    // Tocar el mapa: caminar hasta ahí
    var ray = new THREE.Raycaster(), puntero = new THREE.Vector2(), piso = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ALTO);
    var abajo = null;
    lienzo.addEventListener("pointerdown", function (e) { abajo = { x: e.clientX, y: e.clientY }; });
    lienzo.addEventListener("pointerup", function (e) {
      if (!abajo || Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) > 10) { abajo = null; return; }
      abajo = null;
      var r = lienzo.getBoundingClientRect();
      puntero.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(puntero, camara);
      var p = new THREE.Vector3();
      if (ray.ray.intersectPlane(piso, p)) {
        var m = aMapa(p.x, p.z);
        if (deptoEn(m.x, m.y)) { destino = p; despertar(); }
      }
    });
    lienzo.addEventListener("keydown", function (e) {
      var k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].indexOf(k) < 0) return;
      e.preventDefault(); teclas[k] = true; destino = null; despertar();
    });
    lienzo.addEventListener("keyup", function (e) { teclas[e.key.toLowerCase()] = false; });
    lienzo.addEventListener("blur", function () { teclas = {}; });

    // Elegir en la lista: la persona aparece en ese departamento
    sel.addEventListener("change", function () {
      var d = porNombre[sel.value]; if (!d) return;
      var w = aMundo(d.c[0], d.c[1]);
      persona.position.x = w.x; persona.position.z = w.z; destino = null;
      pisar(d); mostrar(d);
      despertar();
    });

    // Bucle: corre solo cuando el mapa se ve y la pestaña está abierta
    var reloj = new THREE.Clock(), corriendo = false, visible = true, paso = 0;
    function cuadro() {
      var dt = Math.min(reloj.getDelta(), 0.05);
      var dx = 0, dz = 0;
      if (teclas.arrowup || teclas.w) dz -= 1;
      if (teclas.arrowdown || teclas.s) dz += 1;
      if (teclas.arrowleft || teclas.a) dx -= 1;
      if (teclas.arrowright || teclas.d) dx += 1;
      if (!dx && !dz && destino) {
        dx = destino.x - persona.position.x; dz = destino.z - persona.position.z;
        if (Math.hypot(dx, dz) < 0.05) { destino = null; dx = dz = 0; }
      }
      var camina = false;
      if (dx || dz) {
        var L = Math.hypot(dx, dz), v = VEL * dt;
        if (destino) v = Math.min(v, L);
        camina = intentarPaso(dx / L * v, dz / L * v);
        if (!camina) destino = null;
      }
      // Piernas y brazos
      if (camina && !menosMovimiento) paso += dt * 9; else paso *= 0.8;
      var a = Math.sin(paso) * 0.6 * (camina ? 1 : Math.min(1, Math.abs(paso)));
      piernaI.rotation.x = a; piernaD.rotation.x = -a; brazoI.rotation.x = -a * 0.8; brazoD.rotation.x = a * 0.8;
      // El departamento pisado se levanta un poco
      var altoPersona = ALTO;
      losas.forEach(function (m) {
        m.position.y += (m.userData.objetivo - m.position.y) * (menosMovimiento ? 1 : 0.15);
        if (m.userData.d === pisando) altoPersona = ALTO + m.position.y;
      });
      persona.position.y = altoPersona + (camina && !menosMovimiento ? Math.abs(Math.sin(paso)) * 0.02 : 0);
      ubicarCamara(false);
      render.render(escena, camara);
      var quieto = !camina && !destino;
      if (visible && !document.hidden && !(quieto && Math.abs(paso) < 0.001)) requestAnimationFrame(cuadro);
      else corriendo = false;
    }
    function despertar() {
      if (corriendo) return;
      corriendo = true; reloj.getDelta(); requestAnimationFrame(cuadro);
    }
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) despertar(); }).observe(caja);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) despertar(); });
    new MutationObserver(function () { aplicarModo(); despertar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (window.ResizeObserver) new ResizeObserver(function () { despertar(); }).observe(caja);
    caja.classList.add("rec-lista");
    despertar();
  }
})();
