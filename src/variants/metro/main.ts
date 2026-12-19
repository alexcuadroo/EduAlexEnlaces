import "@fontsource-variable/archivo";
import "./style.css";
import { initContact, initScrollSpy, initStyleSwitcher, mount } from "../../shared/client";
import { renderMetro } from "./render";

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

/** Contacto en un modal: lo abren el botón del cartel y el del final (o entrar con #contacto). */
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

async function init(): Promise<void> {
  if (!(await mount(".net", renderMetro))) return;
  initClock();
  initContact();
  initContactDialog();
  initScrollSpy(".legend", "-30% 0px -55% 0px");
  initStyleSwitcher();
}

init();
