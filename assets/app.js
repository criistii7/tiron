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
          li.innerHTML = '<a href="' + raiz + 'negocios/#pedir"><span>Todavía no lo tengo. <b>Pídeme que lo analice</b></span><span>→</span></a>';
          res.appendChild(li);
          return;
        }
        hechos.forEach(function (x) {
          var li = document.createElement("li");
          var a = document.createElement("a");
          a.href = raiz + "n/" + encodeURIComponent(x.h) + "/";
          var izq = document.createElement("span");
          izq.textContent = x.n + " · @" + x.h;
          var der = document.createElement("span");
          der.textContent = "#" + x.p + " · " + x.t;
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
