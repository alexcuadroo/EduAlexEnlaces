import "@fontsource-variable/archivo";
import "./style.css";
import { initBalls } from "./balls";
import { initContact, mount } from "./client";
import { flipTo } from "./flap";
import { renderPage } from "./render";
import { initTrain } from "./train";

/** Reloj del tablero de salidas: se actualiza al cambiar el minuto. */
function initClock(): void {
  const clock = document.querySelector<HTMLElement>("[data-clock]");
  if (!clock) return;
  const tick = (): void => {
    clock.textContent = new Date().toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit", hour12: false });
  };
  tick();
  setTimeout(() => {
    tick();
    setInterval(tick, 60_000);
  }, (60 - new Date().getSeconds()) * 1000);
}

/** Contacto en un modal: lo abre el botón de la barra (o entrar con #contacto). */
function initContactDialog(): void {
  const dialog = document.getElementById("contact-dialog") as HTMLDialogElement | null;
  if (!dialog) return;
  const open = (): void => {
    if (!dialog.open) dialog.showModal();
  };
  for (const trigger of Array.from(document.querySelectorAll("[data-open-contact]"))) {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      open();
    });
  }
  dialog.querySelector("[data-close-contact]")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close(); // click en el fondo
  });
  if (location.hash === "#contacto") open();
}

/** Al pasar el mouse por una letra del título, gira y vuelve a caer en sí misma. */
function initFlapHover(): void {
  for (const flap of Array.from(document.querySelectorAll<HTMLElement>("#site-title .flap"))) {
    const letter = flap.textContent ?? "";
    flap.addEventListener("pointerenter", () => {
      if (flap.getAnimations().some((a) => a.playState === "running")) return; // todavía está entrando
      flipTo(flap, letter);
    });
  }
}

/** El cartel chico muestra el nombre de la estación donde está el tren. */
function initBoard(): (name: string) => void {
  const cells = Array.from(document.querySelectorAll<HTMLElement>("[data-board] .flap"));
  return (name) => {
    const padded = name.padEnd(cells.length);
    cells.forEach((cell, i) => flipTo(cell, padded[i], i * 25));
  };
}

async function init(): Promise<void> {
  if (!(await mount(".net", renderPage))) return;
  initClock();
  initFlapHover();
  initTrain(initBoard());
  initBalls();
  initContact();
  initContactDialog();
}

init();
