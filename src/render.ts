import { renderIcon } from "./icons.ts";

export const AUTH_URL = "https://auth.edualex.uy/";

export interface LinkItem {
  title: string;
  url: string;
  icon: string;
  desc?: string;
  /** Enlace a la página de estado de los servicios: va como indicador en la barra, no como estación. */
  status?: boolean;
}

export interface LinksData {
  avatar?: string;
  name: string;
  links: LinkItem[];
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

/** Medidas del plano de escritorio, en unidades del viewBox. */
const MAP = { width: 1180, height: 450, high: 190, low: 290, bend: 16 };

/**
 * Plano de la línea: las estaciones van de a pares, un par arriba y otro abajo,
 * unidos por tramos a 45°. La vía entra desde fuera de la pantalla y termina en la última estación.
 */
function planLine(count: number): { path: string; stops: { x: number; y: number; high: boolean }[] } {
  const gap = MAP.width / count;
  const stops = Array.from({ length: count }, (_, i) => {
    const high = Math.floor(i / 2) % 2 === 0;
    return { x: (i + 0.5) * gap, y: high ? MAP.high : MAP.low, high };
  });
  const { bend } = MAP;
  const diag = bend * Math.SQRT1_2;
  let path = `M-2000 ${stops[0].y}`;
  stops.forEach((stop, i) => {
    const prev = stops[i - 1];
    if (prev && prev.y !== stop.y) {
      const drop = stop.y - prev.y;
      const dir = Math.sign(drop);
      const from = (prev.x + stop.x - Math.abs(drop)) / 2;
      const to = from + Math.abs(drop);
      path +=
        `H${from - bend}Q${from} ${prev.y} ${from + diag} ${prev.y + dir * diag}` +
        `L${to - diag} ${stop.y - dir * diag}Q${to} ${stop.y} ${to + bend} ${stop.y}`;
    }
  });
  return { path: `${path}H${stops[count - 1].x}`, stops };
}

/** Sección "Cartas" al final del índice. El form postea a contact.php (Resend en Hostinger). */
export function renderContact(): string {
  return `
    <section class="letters" id="contacto" aria-labelledby="contact-title">
      <h2 id="contact-title"><span>${renderIcon("mail")}</span>Cartas</h2>
      <p class="letters-deck">¿Una idea, un error o una propuesta? Escribime y te respondo a la brevedad.</p>
      <form class="contact-form" id="contact-form" novalidate>
        <label class="field">
          <span>Nombre</span>
          <input type="text" name="name" autocomplete="name" required minlength="2" maxlength="100" />
        </label>
        <label class="field">
          <span>Email</span>
          <input type="email" name="email" autocomplete="email" inputmode="email" required />
        </label>
        <label class="field field-wide">
          <span>Mensaje</span>
          <textarea name="message" rows="4" required minlength="10" maxlength="2000"></textarea>
        </label>
        <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />
        <div class="contact-foot">
          <p class="contact-status" id="contact-status" role="status" aria-live="polite"></p>
          <button type="submit" class="contact-submit" id="contact-submit">Enviar carta ${renderIcon("arrow-up-right")}</button>
        </div>
      </form>
    </section>
  `;
}

/** Letras sobre fichas oscuras, como un cartel de salidas (split-flap). */
function flapLetters(word: string, offset: number): string {
  return [...word]
    .map((ch, i) => `<span class="flap" aria-hidden="true" style="--i: ${i + offset}"><span>${escapeHtml(ch)}</span></span>`)
    .join("");
}

/**
 * Markup completo de la página (diseño "Metro"). Lo usa el navegador en dev y el
 * plugin de pre-render en build, así ambos quedan iguales.
 *
 * Hay una sola línea y cada enlace es una estación. En escritorio la línea es un
 * plano con quiebres a 45°; en el móvil baja vertical junto al pulgar.
 * El tren lo dibuja y lo mueve train.ts.
 */
export function renderPage(data: LinksData): string {
  const status = data.links.find((l) => l.status);
  const stations = data.links.filter((l) => !l.status);
  if (stations.length === 0) throw new Error("links.json no contiene enlaces");
  const { path, stops } = planLine(stations.length);
  const cells = Math.max(...stations.map((l) => l.title.length));

  return `
    <nav class="sign-row" aria-label="Cuenta">
        <span class="sign-actions">
          <a href="#contacto" data-open-contact aria-label="Contacto">${renderIcon("mail")}<span>Contacto</span></a>
          <a href="${AUTH_URL}" class="is-strong" aria-label="Ingresar">${renderIcon("log-in")}<span>Ingresar</span></a>
        </span>
        ${
          status
            ? `<a class="sign-status" href="${escapeHtml(status.url)}" target="_blank" rel="noopener noreferrer"${status.desc ? ` title="${escapeHtml(status.desc)}"` : ""}><i aria-hidden="true"></i>${escapeHtml(status.title)}</a>`
            : ""
        }
    </nav>

    <header class="sign">
      <h1 id="site-title" aria-label="EduAlex"><span class="word">${flapLetters("Edu", 0)}</span><em class="word">${flapLetters("Alex", 3)}</em></h1>
      <div class="board" aria-hidden="true">
        <time data-clock>--:--</time>
        <span class="board-name" data-board>${flapLetters(stations[0].title.padEnd(cells), 3)}</span>
      </div>
    </header>

    <main class="net" id="enlaces" aria-labelledby="site-title">
      <div class="map" style="--n: ${stations.length}; --ratio: ${MAP.width} / ${MAP.height}">
        <svg class="track" viewBox="0 0 ${MAP.width} ${MAP.height}" aria-hidden="true"><path d="${path}" /></svg>
        <svg class="train" aria-hidden="true"></svg>
        <ol>
          ${stations
            .map((l, i) => {
              const { x, y, high } = stops[i];
              const left = ((x / MAP.width) * 100).toFixed(3);
              const top = ((y / MAP.height) * 100).toFixed(3);
              return `
          <li class="${high ? "is-high" : "is-low"}" style="--x: ${left}%; --y: ${top}%">
            <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" data-station="${escapeHtml(l.title)}"${i === 0 ? ' class="is-here"' : ""}>
              <span class="stop">${renderIcon(l.icon)}</span>
              <span class="label"><b>${escapeHtml(l.title)}</b>${l.desc ? `<small>${escapeHtml(l.desc)}</small>` : ""}</span>
            </a>
          </li>`;
            })
            .join("")}
        </ol>
      </div>
    </main>

    <dialog class="contact-dialog" id="contact-dialog" aria-labelledby="contact-title">
      <button type="button" class="contact-close" data-close-contact aria-label="Cerrar">${renderIcon("x")}</button>
      ${renderContact()}
    </dialog>
  `;
}
