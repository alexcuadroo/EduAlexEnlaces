import "@fontsource-variable/archivo";
import "@fontsource-variable/caveat";
import "./style.css";
import { initContact, initScrollSpy, initSearch, initStyleSwitcher, mount } from "../../shared/client";
import { renderCuaderno } from "./render";

async function init(): Promise<void> {
  if (!(await mount(".nb", renderCuaderno))) return;
  const today = document.querySelector<HTMLElement>("[data-today]");
  if (today) today.textContent = new Date().toLocaleDateString("es-UY", { day: "numeric", month: "long", year: "numeric" });
  initSearch();
  initContact();
  initScrollSpy(".nb-tabs");
  initStyleSwitcher();
}

init();
