// tirón (ia.cristi) · buscador de la portada, filtros y orden del ranking, y aviso del formulario. Sin librerías ni cookies.
(function () {
  "use strict";
  var raiz = (document.querySelector('link[rel="stylesheet"][href*="estilo.css"]') || {}).getAttribute
    ? document.querySelector('link[rel="stylesheet"][href*="estilo.css"]').getAttribute("href").split("assets/")[0]
    : "";
  function sinAcentos(t) { return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  // Buscador de la portada
  var busca = document.getElementById("busca");
  var res = document.getElementById("resultados");
  if (busca && res) {
    var lista = null;
    var cargar = function () {
      if (lista) return Promise.resolve(lista);
      return fetch(raiz + "datos/buscador.json").then(function (r) { return r.json(); }).then(function (d) { lista = d; return d; });
    };
    busca.addEventListener("focus", cargar, { once: true });
    busca.addEventListener("input", function () {
      var q = sinAcentos(busca.value.trim().replace(/^@/, ""));
      cargar().then(function (d) {
        res.innerHTML = "";
        if (q.length < 2) return;
        var hechos = d.filter(function (x) { return sinAcentos(x.n + " " + x.h + " " + x.s + " " + x.c).indexOf(q) >= 0; }).slice(0, 8);
        if (!hechos.length) {
          var li = document.createElement("li");
          li.innerHTML = '<a href="' + raiz + 'para-creadores/#pedir"><span>Todavía no lo tengo. <b>Pídeme que lo analice</b></span><span>→</span></a>';
          res.appendChild(li);
          return;
        }
        hechos.forEach(function (x) {
          var li = document.createElement("li");
          var a = document.createElement("a");
          a.href = raiz + (x.u || ("n/" + encodeURIComponent(x.h) + "/"));
          var izq = document.createElement("span");
          izq.textContent = x.n + " · @" + x.h;
          var der = document.createElement("span");
          der.textContent = (x.u && x.u.indexOf("ig/") === 0 ? "Instagram" : "TikTok") + " · #" + x.p + " · " + x.t;
          a.appendChild(izq); a.appendChild(der); li.appendChild(a); res.appendChild(li);
        });
      });
    });
  }

  // Ranking: filtros, orden y filas que llevan a la ficha
  var tabla = document.getElementById("tabla-ranking");
  if (tabla) {
    var cuerpo = tabla.tBodies[0];
    var filas = Array.prototype.slice.call(cuerpo.rows);
    var fTexto = document.getElementById("f-texto"), fSector = document.getElementById("f-sector"), fCiudad = document.getElementById("f-ciudad");
    var aplicar = function () {
      var q = sinAcentos((fTexto.value || "").replace(/^@/, "")), s = fSector.value, c = fCiudad.value;
      filas.forEach(function (tr) {
        var ok = (!q || sinAcentos(tr.dataset.texto).indexOf(q) >= 0) && (!s || tr.dataset.sector === s) && (!c || tr.dataset.ciudad === c);
        tr.hidden = !ok;
      });
    };
    [fTexto, fSector, fCiudad].forEach(function (el) { el.addEventListener("input", aplicar); el.addEventListener("change", aplicar); });
    var orden = {};
    tabla.querySelectorAll("th button[data-orden]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.dataset.orden;
        orden[i] = !orden[i];
        filas.sort(function (a, z) {
          var va = parseFloat(a.cells[i].dataset.v || "0"), vz = parseFloat(z.cells[i].dataset.v || "0");
          return orden[i] ? vz - va : va - vz;
        });
        filas.forEach(function (tr) { cuerpo.appendChild(tr); });
      });
    });
    cuerpo.addEventListener("click", function (e) {
      var tr = e.target.closest("tr.clic");
      if (tr && !e.target.closest("a")) location.href = tr.dataset.href;
    });
  }

  // Ranking mundial: filtros (país, nicho, tamaño, tipo, texto), orden y páginas, leyendo datos/cuentas.json
  var mundo = document.getElementById("tabla-mundo");
  if (mundo) {
    var cuerpoM = mundo.tBodies[0], todas = [], orden = { clave: "no", desc: true }, pagina = 0, POR_PAGINA = 50;
    var f = {
      red: document.getElementById("f-red"),
      q: document.getElementById("f-texto"), pais: document.getElementById("f-pais"), nicho: document.getElementById("f-nicho"),
      tamano: document.getElementById("f-tamano"), tipo: document.getElementById("f-tipo")
    };
    // Cabeceras según la red: TikTok mide visitas; Instagram, me gusta (no enseña visitas sin sesión)
    var CABECERAS = {
      tt: { nv: "Visitas normales", er: "Engagement", mx: "Mejor vídeo", te: "Tendencia" },
      ig: { nv: "Me gusta normales", er: "Engagement por seguidor", mx: "Mejor publicación", te: "Tendencia" }
    };
    var params = new URLSearchParams(location.search);
    Object.keys(f).forEach(function (k) { if (params.get(k)) f[k].value = params.get(k); });
    var miles = function (n) {
      if (n >= 1e6) return (n / 1e6).toFixed(1).replace(".", ",") + " M";
      if (n >= 1e4) return (n / 1e3).toFixed(1).replace(".", ",").replace(",0", "") + " mil";
      return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    };
    var dec = function (x) { return (Math.round(x * 10) / 10).toString().replace(".", ","); };
    var celda = function (tr, texto, clase) { var td = document.createElement("td"); if (clase) td.className = clase; td.textContent = texto; tr.appendChild(td); return td; };
    var pintar = function () {
      var q = sinAcentos((f.q.value || "").replace(/^@/, ""));
      var red = f.red && f.red.value === "ig" ? "ig" : "tt";
      Object.keys(CABECERAS[red]).forEach(function (k) { var h = document.getElementById("h-" + k); if (h) h.textContent = CABECERAS[red][k]; });
      var lista = todas.filter(function (x) {
        return (x.r || "tt") === red && (!q || sinAcentos(x.n + " " + x.h + " " + x.ci).indexOf(q) >= 0) && (!f.pais.value || x.p === f.pais.value) &&
          (!f.nicho.value || x.ni === f.nicho.value) && (!f.tamano.value || x.ta === f.tamano.value) && (!f.tipo.value || x.ti === f.tipo.value);
      });
      lista.sort(function (a, z) { return orden.desc ? (z[orden.clave] - a[orden.clave]) : (a[orden.clave] - z[orden.clave]); });
      var paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
      pagina = Math.min(pagina, paginas - 1);
      cuerpoM.innerHTML = "";
      lista.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).forEach(function (x, i) {
        var tr = document.createElement("tr"); tr.className = "clic";
        tr.dataset.href = "../" + (x.r === "ig" ? "ig/" : "n/") + encodeURIComponent(x.h) + "/";
        celda(tr, String(pagina * POR_PAGINA + i + 1), "num");
        var td = document.createElement("td"), a = document.createElement("a");
        a.className = "nombre"; a.href = tr.dataset.href; a.textContent = x.n; td.appendChild(a);
        td.appendChild(document.createElement("br"));
        var s = document.createElement("span"); s.className = "pequeno"; s.textContent = "@" + x.h + " · " + x.ta + (x.ti === "negocio" ? " · negocio" : "");
        td.appendChild(s); tr.appendChild(td);
        celda(tr, x.pn, "col-opcional"); celda(tr, x.ni, "col-opcional");
        var nota = celda(tr, String(x.no), "num"); nota.style.fontWeight = "700"; nota.style.fontSize = "18px";
        celda(tr, miles(x.s), "num col-opcional"); celda(tr, miles(x.nv), "num");
        celda(tr, dec(x.er) + " %", "num col-opcional"); celda(tr, "×" + dec(x.mx), "num col-opcional");
        var te = celda(tr, x.te ? "×" + dec(x.te) : "—", "num col-opcional");
        if (x.te >= 1.1) te.className += " sube"; else if (x.te && x.te <= 0.9) te.className += " baja";
        cuerpoM.appendChild(tr);
      });
      // Sin resultados: si está en la otra red, se ofrece verla; si no está, se ofrece pedirla (cada «no sale» es un cliente)
      if (!lista.length) {
        var tr0 = document.createElement("tr"), td0 = document.createElement("td"), txt = document.createElement("span");
        td0.colSpan = 10; td0.className = "vacio";
        var otra = red === "ig" ? "tt" : "ig", nombreRed = { tt: "TikTok", ig: "Instagram" };
        var enOtra = q ? todas.filter(function (x) { return (x.r || "tt") === otra && sinAcentos(x.n + " " + x.h + " " + x.ci).indexOf(q) >= 0; }).length : 0;
        td0.appendChild(txt);
        if (enOtra) {
          txt.textContent = "En " + nombreRed[red] + " no la tengo, pero en " + nombreRed[otra] + " sí. ";
          var bt = document.createElement("button"); bt.type = "button"; bt.className = "pildora naranja";
          bt.textContent = "Verla en " + nombreRed[otra];
          bt.addEventListener("click", function () { if (f.red) f.red.value = otra; pagina = 0; pintar(); });
          td0.appendChild(bt);
        } else if (q) {
          txt.textContent = "Todavía no tengo esa cuenta. ";
          var pide = document.createElement("a"); pide.className = "pildora naranja"; pide.href = "../para-creadores/#pedir";
          pide.textContent = "Pídeme que la analice →";
          td0.appendChild(pide);
        } else {
          txt.textContent = "Ninguna cuenta con esos filtros. Prueba a quitar alguno.";
        }
        tr0.appendChild(td0); cuerpoM.appendChild(tr0);
      }
      document.getElementById("cuenta-resultados").textContent = lista.length + (lista.length === 1 ? " cuenta" : " cuentas");
      var pag = document.getElementById("paginas"); pag.innerHTML = "";
      if (paginas > 1) {
        for (var p = 0; p < paginas && p < 40; p++) {
          var b = document.createElement("button"); b.className = "pildora" + (p === pagina ? " naranja" : " linea"); b.textContent = p + 1;
          b.dataset.p = p; pag.appendChild(b);
        }
      }
      var u = new URLSearchParams();
      Object.keys(f).forEach(function (k) { if (f[k].value) u.set(k, f[k].value); });
      history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u.toString() : ""));
    };
    document.getElementById("paginas").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-p]"); if (!b) return; pagina = +b.dataset.p; pintar(); mundo.scrollIntoView({ behavior: "smooth" });
    });
    // El buscador solo repinta al escribir («input»): su «change» salta al perder el foco y, si repintara, se comería el clic
    // en el botón que el usuario acaba de pulsar («Verla en TikTok»). Los desplegables sí repintan con «change».
    Object.keys(f).forEach(function (k) {
      if (!f[k]) return;
      f[k].addEventListener("input", function () { pagina = 0; pintar(); });
      if (f[k].tagName === "SELECT") f[k].addEventListener("change", function () { pagina = 0; pintar(); });
    });
    mundo.querySelectorAll("th button[data-orden]").forEach(function (b) {
      b.addEventListener("click", function () { var k = b.dataset.orden; orden = { clave: k, desc: orden.clave === k ? !orden.desc : true }; pintar(); });
    });
    cuerpoM.addEventListener("click", function (e) { var tr = e.target.closest("tr.clic"); if (tr && !e.target.closest("a")) location.href = tr.dataset.href; });
    fetch(raiz + "datos/cuentas.json").then(function (r) { return r.json(); }).then(function (d) { todas = d; pintar(); });
  }

  // Formulario sin servicio de envío configurado: avisa en vez de perder la petición
  document.querySelectorAll("form.pedir[data-sin-envio]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = f.querySelector(".aviso-envio");
      p.hidden = false;
      p.textContent = "El formulario aún no está conectado. Escríbeme por correo y te contesto hoy.";
    });
  });
})();
