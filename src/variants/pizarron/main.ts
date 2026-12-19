import "@fontsource-variable/archivo";
import "@fontsource-variable/caveat";
import "./style.css";
import { initContact, initScrollSpy, initSearch, initStyleSwitcher, mount } from "../../shared/client";
import { renderPizarron } from "./render";

async function init(): Promise<void> {
  if (!(await mount(".board", renderPizarron))) return;
  const today = document.querySelector<HTMLElement>("[data-today]");
  if (today) today.textContent = new Date().toLocaleDateString("es-UY", { day: "numeric", month: "long", year: "numeric" });

  const input = initSearch();
  // El borrador de la repisa limpia la búsqueda.
  document.querySelector("[data-erase]")?.addEventListener("click", () => {
    if (!input) return;
    input.value = "";
    input.dispatchEvent(new Event("input"));
  });
  initContact();
  initScrollSpy(".tray");
  initStyleSwitcher();
}

init();
