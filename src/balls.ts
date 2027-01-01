/**
 * Pelotitas con gravedad: un clic en un lugar vacío suelta una, que rebota contra las
 * estaciones, los bordes y las demás. Un clic sobre una la patea.
 */
import { renderIcon } from "./icons";

const KINDS: [icon: string, color: string][] = [
  ["apple", "#d93636"],
  ["pencil", "#a66f00"],
  ["ruler", "#0e7490"],
  ["rocket", "#a21caf"],
  ["star", "#4d7c0f"],
  ["backpack", "#047857"],
  ["calculator", "#6d28d9"],
  ["lightbulb", "#b45309"],
  ["cookie", "#be185d"],
  ["book-open", "#1d4ed8"],
];
const GRAVITY = 1900; // px/s²
const BOUNCE = 0.62;
const LIFE = 14; // segundos antes de irse
const FADE = 0.35;
const TICK = 1 / 120;

interface Ball {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  age: number;
}

/** Separa la pelota de un punto de contacto y le hace rebotar la velocidad. */
function bounceOff(ball: Ball, px: number, py: number, reach: number): void {
  const dx = ball.x - px;
  const dy = ball.y - py;
  const dist = Math.hypot(dx, dy);
  if (dist >= reach || dist === 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = px + nx * reach;
  ball.y = py + ny * reach;
  const into = ball.vx * nx + ball.vy * ny;
  if (into >= 0) return;
  const push = (1 + (into < -60 ? BOUNCE : 0)) * into;
  ball.vx -= push * nx;
  ball.vy -= push * ny;
}

function collide(a: Ball, b: Ball): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.01;
  const overlap = a.r + b.r - dist;
  if (overlap <= 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const shareA = b.r ** 2 / (a.r ** 2 + b.r ** 2);
  const shareB = 1 - shareA;
  a.x -= nx * overlap * shareA;
  a.y -= ny * overlap * shareA;
  b.x += nx * overlap * shareB;
  b.y += ny * overlap * shareB;
  const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (closing >= 0) return;
  const push = (1 + (closing < -60 ? BOUNCE : 0)) * closing;
  a.vx += push * shareA * nx;
  a.vy += push * shareA * ny;
  b.vx -= push * shareB * nx;
  b.vy -= push * shareB * ny;
}

export function initBalls(): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "balls";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);

  const stops = Array.from(document.querySelectorAll<HTMLElement>(".stop"));
  let balls: Ball[] = [];
  let count = 0;
  let frame = 0;
  let last = 0;
  let pending = 0;

  const add = (x: number, y: number): void => {
    const [icon, color] = KINDS[count++ % KINDS.length];
    const r = 18 + Math.random() * 10;
    const el = document.createElement("span");
    el.className = "ball";
    el.style.cssText = `width:${r * 2}px;height:${r * 2}px;color:${color}`;
    el.innerHTML = renderIcon(icon);
    layer.append(el);
    balls.push({ el, x, y, r, vx: (Math.random() - 0.5) * 420, vy: -380 - Math.random() * 220, angle: 0, age: 0 });
    const max = innerWidth < 700 ? 14 : 40;
    if (balls.length > max) balls.slice(0, balls.length - max).forEach((b) => (b.age = Math.max(b.age, LIFE)));
  };

  const step = (now: number): void => {
    pending += Math.min((now - last) / 1000, 1 / 20);
    last = now;
    const width = document.documentElement.clientWidth;
    const floor = innerHeight;
    const pegs = stops.map((el) => {
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 };
    });

    for (; pending >= TICK; pending -= TICK) {
      for (const b of balls) {
        b.age += TICK;
        b.vy += GRAVITY * TICK;
        b.x += b.vx * TICK;
        b.y += b.vy * TICK;
        for (const peg of pegs) bounceOff(b, peg.x, peg.y, peg.r + b.r);
      }
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) collide(balls[i], balls[j]);
      for (const b of balls) {
        if (b.x < b.r || b.x > width - b.r) {
          b.x = Math.min(Math.max(b.x, b.r), width - b.r);
          b.vx = (b.x === b.r ? 1 : -1) * Math.abs(b.vx) * BOUNCE;
        }
        if (b.y > floor - b.r) {
          b.y = floor - b.r;
          b.vy = b.vy > 60 ? -b.vy * BOUNCE : Math.min(b.vy, 0);
          b.vx *= 1 - 1.4 * TICK; // rozamiento
        }
        b.angle += (b.vx / b.r) * TICK;
      }
    }

    balls = balls.filter((b) => {
      const scale = Math.min(1, 1 - (b.age - LIFE) / FADE);
      if (scale <= 0) {
        b.el.remove();
        return false;
      }
      b.el.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px) rotate(${b.angle}rad) scale(${scale})`;
      return true;
    });
    frame = balls.length ? requestAnimationFrame(step) : 0;
  };

  document.addEventListener("click", (event) => {
    const target = event.target as Element;
    if (target.closest("a, button, input, textarea, label, dialog") || document.querySelector("dialog[open]")) return;
    if (getSelection()?.isCollapsed === false) return; // estaba seleccionando texto
    const { clientX: x, clientY: y } = event;
    const hit = balls.find((b) => Math.hypot(b.x - x, b.y - y) <= b.r);
    if (hit) {
      hit.vy = -900;
      hit.vx += (hit.x - x) * 18;
    } else {
      add(x, y);
    }
    if (!frame) {
      last = performance.now();
      pending = 0;
      frame = requestAnimationFrame(step);
    }
  });
}
