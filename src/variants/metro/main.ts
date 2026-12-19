import "@fontsource-variable/archivo";
import "./style.css";
import { initContact, initScrollSpy, initSearch, initStyleSwitcher, mount } from "../../shared/client";
import { renderMetro } from "./render";

async function init(): Promise<void> {
  if (!(await mount(".net", renderMetro))) return;
  const today = document.querySelector<HTMLElement>("[data-today]");
  if (today) today.textContent = new Date().toLocaleDateString("es-UY", { day: "numeric", month: "long", year: "numeric" });
  initSearch();
  initContact();
  initScrollSpy(".legend", "-30% 0px -55% 0px");
  initStyleSwitcher();
}

init();
