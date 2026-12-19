import "@fontsource-variable/archivo";
import "./style.css";
import { initContact, initScrollSpy, mount } from "./client";
import { renderPage } from "./render";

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

/** Al pasar el mouse por una letra del título, gira como un cartel de aeropuerto y vuelve a caer en sí misma. */
function initFlapHover(): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (const flap of Array.from(document.querySelectorAll<HTMLElement>("#site-title .flap"))) {
    const face = flap.firstElementChild as HTMLElement | null;
    if (!face) continue;
    const letter = face.textContent ?? "";
    let spinning = false;
    flap.addEventListener("pointerenter", () => {
      if (spinning || flap.getAnimations().some((a) => a.playState === "running")) return; // ya gira o aún entra
      spinning = true;
      const steps = 6;
      let step = 0;
      const next = (): void => {
        step += 1;
        const last = step >= steps;
        face.textContent = last ? letter : glyphs[Math.floor(Math.random() * glyphs.length)];
        const duration = last ? 240 : 70;
        face.animate(
          [{ transform: "rotateX(90deg)" }, { transform: "rotateX(-12deg)", offset: 0.7 }, { transform: "none" }],
          { duration, easing: "ease-out" },
        );
        setTimeout(() => (last ? (spinning = false) : next()), duration);
      };
      next();
    });
  }
}

async function init(): Promise<void> {
  if (!(await mount(".net", renderPage))) return;
  initClock();
  initFlapHover();
  initContact();
  initContactDialog();
  initScrollSpy(".legend", "-30% 0px -55% 0px");
}

init();
