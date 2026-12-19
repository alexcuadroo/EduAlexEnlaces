import "@fontsource-variable/archivo";
import "./style.css";
import { initContact, initSearch, initStyleSwitcher, mount } from "../../shared/client";
import { renderInicio } from "./render";

function initClock(): void {
  const big = document.querySelector<HTMLElement>("[data-clock]");
  const small = document.querySelector<HTMLElement>("[data-clock-short]");
  const date = document.querySelector<HTMLElement>("[data-today]");
  const tick = (): void => {
    const now = new Date();
    const time = now.toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit", hour12: false });
    if (big) big.textContent = time;
    if (small) small.textContent = time;
    if (date) date.textContent = now.toLocaleDateString("es-UY", { weekday: "long", day: "numeric", month: "long" });
  };
  tick();
  // Se sincroniza con el cambio de minuto; no hace falta más.
  setTimeout(() => {
    tick();
    setInterval(tick, 60_000);
  }, (60 - new Date().getSeconds()) * 1000);
}

/** Puntitos ↔ pantalla visible del carrusel. */
function initPager(): void {
  const pages = document.querySelector<HTMLElement>(".pages");
  const dots = Array.from(document.querySelectorAll<HTMLAnchorElement>(".dots a"));
  if (!pages || dots.length === 0) return;

  const sync = (): void => {
    const i = Math.round(pages.scrollLeft / Math.max(1, pages.clientWidth));
    dots.forEach((d, k) => (k === i ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")));
  };
  let raf = 0;
  pages.addEventListener("scroll", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(sync);
  }, { passive: true });

  dots.forEach((dot) =>
    dot.addEventListener("click", (event) => {
      const target = document.getElementById(dot.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      pages.scrollTo({ left: target.offsetLeft - pages.offsetLeft, behavior: "smooth" });
    }),
  );
}

function initLetters(): void {
  const sheet = document.getElementById("letters-sheet") as HTMLDialogElement | null;
  if (!sheet) return;
  document.querySelector("[data-open-letters]")?.addEventListener("click", () => sheet.showModal());
  sheet.querySelector("[data-close-letters]")?.addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) sheet.close(); // click en el fondo
  });
  if (location.hash === "#contacto") sheet.showModal();
}

async function init(): Promise<void> {
  if (!(await mount(".os", renderInicio))) return;
  const os = document.querySelector<HTMLElement>(".os");
  initClock();
  initPager();
  initLetters();
  initSearch((q) => os?.classList.toggle("is-searching", q.length > 0));
  initContact();
  initStyleSwitcher();
}

init();
