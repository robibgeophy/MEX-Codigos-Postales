// 1) Pega aquí la dirección HTTPS de tu Funnel, sin "/" al final.
const API_URL = "https://servidor-mapas.tailc586b0.ts.net";

const ZOOM_MINIMO = 11;      // más lejos que esto no se piden datos
const ESPERA_MS = 350;       // pausa tras mover el mapa antes de pedir datos
const REINTENTO_MS = 30000;  // cada cuánto reintentar si el servicio está en pausa

const mapa = L.map("mapa", { center: [25.6866, -100.3161], zoom: 12, minZoom: 5 });
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; colaboradores de OpenStreetMap",
}).addTo(mapa);
mapa.attributionControl.addAttribution("Códigos postales: SEPOMEX vía datos.gob.mx");

const estado = document.getElementById("estado");
const pausa = document.getElementById("pausa");

function colorDe(cp) {
  const tono = (parseInt(cp, 10) * 47) % 360;
  return { relleno: `hsl(${tono} 55% 50%)`, borde: `hsl(${tono} 60% 30%)` };
}
function estilo(feature) {
  const c = colorDe(feature.properties.cp);
  return { color: c.borde, weight: 1, fillColor: c.relleno, fillOpacity: 0.35, smoothFactor: 0, noClip: true };
}
const capa = L.geoJSON(null, {
  style: estilo,
  onEachFeature(feature, layer) {
    const { cp, estado: edo } = feature.properties;
    layer.bindTooltip(cp, { sticky: true });
    layer.bindPopup(`<div class="popup-cp">${cp}</div><div class="popup-estado">${edo}</div>`);
    layer.on("mouseover", () => layer.setStyle({ weight: 3, fillOpacity: 0.55 }));
    layer.on("mouseout", () => capa.resetStyle(layer));
  },
}).addTo(mapa);

function mostrarPausa(titulo, texto) {
  document.getElementById("pausa-titulo").textContent = titulo;
  document.getElementById("pausa-texto").textContent = texto;
  pausa.hidden = false;
}

let controlador = null;
let temporizador = null;
let reintento = null;

async function cargar() {
  if (controlador) controlador.abort();
  if (mapa.getZoom() < ZOOM_MINIMO) {
    capa.clearLayers();
    estado.textContent = "Acércate para ver los códigos postales";
    return;
  }
  const b = mapa.getBounds();
  const url = `${API_URL}/cp?minx=${b.getWest()}&miny=${b.getSouth()}&maxx=${b.getEast()}&maxy=${b.getNorth()}`;
  controlador = new AbortController();
  estado.textContent = "Cargando códigos postales…";
  try {
    const r = await fetch(url, { signal: controlador.signal });
    if (r.status === 503) throw new Error("pausa");
    if (r.status === 400) {
      estado.textContent = "Acércate más para ver los códigos postales";
      return;
    }
    if (!r.ok) throw new Error("fallo");
    const datos = await r.json();
    capa.clearLayers();
    capa.addData(datos);
    pausa.hidden = true;
    clearTimeout(reintento);
    const n = datos.features.length;
    estado.textContent = n >= 1500
      ? "Mostrando 1,500 códigos postales; acércate para ver el resto"
      : `${n} códigos postales en esta vista`;
  } catch (e) {
    if (e.name === "AbortError") return;
    capa.clearLayers();
    estado.textContent = "Sin conexión con el servidor";
    if (e.message === "pausa") {
      mostrarPausa("Mapa en pausa", "El servicio está desactivado por ahora. Vuelve a intentarlo más tarde.");
    } else {
      mostrarPausa("Servidor fuera de línea", "No se pudo conectar con el servidor de datos. Estamos reintentando.");
    }
    clearTimeout(reintento);
    reintento = setTimeout(cargar, REINTENTO_MS);
  }
}

mapa.on("moveend", () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(cargar, ESPERA_MS);
});
cargar();
