const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const STEPS = 6;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
/** Giro vigente de cada ficha, con la letra a la que va: uno nuevo reemplaza al anterior. */
const flips = new WeakMap<HTMLElement, { letter: string }>();

/** Gira una ficha del cartel (split-flap) hasta que cae en `letter`. */
export function flipTo(flap: HTMLElement, letter: string, delay = 0): void {
  const face = flap.firstElementChild as HTMLElement | null;
  if (!face) return;
  const current = flips.get(flap);
  if (current?.letter === letter) return;
  if (!current && letter === " " && face.textContent === " ") return;
  if (reduced.matches) {
    face.textContent = letter;
    return;
  }

  const flip = { letter };
  flips.set(flap, flip);
  let step = 0;
  const next = (): void => {
    if (flips.get(flap) !== flip) return;
    step += 1;
    const last = step >= STEPS;
    face.textContent = last ? letter : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    const duration = last ? 240 : 60;
    face.animate(
      [{ transform: "rotateX(90deg)" }, { transform: "rotateX(-12deg)", offset: 0.7 }, { transform: "none" }],
      { duration, easing: "ease-out" },
    );
    setTimeout(() => {
      if (!last) next();
      else if (flips.get(flap) === flip) flips.delete(flap);
    }, duration);
  };
  setTimeout(next, delay);
}
