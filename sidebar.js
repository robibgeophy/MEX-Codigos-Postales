// Barra lateral: colapsar y cambiar de ancho
const panel = document.getElementById("panel");
const cuerpo = document.getElementById("panel-cuerpo");
const boton = document.getElementById("panel-boton");
const asa = document.getElementById("panel-asa");
const ANCHO_MIN = 220;
const ANCHO_MAX = 520;

function ponerAncho(px) {
  const tope = Math.min(ANCHO_MAX, window.innerWidth - 48);
  const ancho = Math.round(Math.max(ANCHO_MIN, Math.min(px, tope)));
  panel.style.setProperty("--ancho", `${ancho}px`);
  asa.setAttribute("aria-valuenow", ancho);
}

boton.addEventListener("click", () => {
  const cerrado = panel.classList.toggle("cerrado");
  cuerpo.inert = cerrado;   // cerrada: nada dentro recibe el foco
  boton.textContent = cerrado ? "›" : "‹";
  boton.setAttribute("aria-expanded", !cerrado);
  boton.setAttribute("aria-label", cerrado ? "Abrir panel" : "Cerrar panel");
});

// Arrastre con ratón o dedo
asa.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  asa.setPointerCapture(e.pointerId);
});
asa.addEventListener("pointermove", (e) => {
  if (asa.hasPointerCapture(e.pointerId)) {
    ponerAncho(e.clientX - panel.getBoundingClientRect().left);
  }
});

// Flechas del teclado
asa.addEventListener("keydown", (e) => {
  const paso = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
  if (paso) ponerAncho(panel.offsetWidth + paso);
});
