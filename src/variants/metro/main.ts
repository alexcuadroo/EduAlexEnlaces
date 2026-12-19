import "@fontsource-variable/archivo";
import "./style.css";
import { initContact, initScrollSpy, initSearch, initStyleSwitcher, mount } from "../../shared/client";
import { renderMetro } from "./render";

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
  const today = document.querySelector<HTMLElement>("[data-today]");
  if (today) today.textContent = new Date().toLocaleDateString("es-UY", { day: "numeric", month: "long", year: "numeric" });
  initSearch();
  initContact();
  initContactDialog();
  initScrollSpy(".legend", "-30% 0px -55% 0px");
  initStyleSwitcher();
}

init();
