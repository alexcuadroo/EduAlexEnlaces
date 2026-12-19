import { renderIcon } from "../../icons";
import { AUTH_URL, escapeHtml, groupLinks, renderContact, type LinksData } from "../../render";

/** Letras sobre fichas oscuras, como un cartel de salidas (split-flap). */
function flapLetters(word: string, offset: number): string {
  return [...word]
    .map((ch, i) => `<span class="flap" aria-hidden="true" style="--i: ${i + offset}"><span>${escapeHtml(ch)}</span></span>`)
    .join("");
}

/**
 * "Metro": cada categoría es una línea de color y cada enlace una estación.
 * En el móvil las líneas bajan verticales junto al pulgar; en escritorio corren
 * horizontales con los nombres inclinados, como un mapa de red de transporte.
 * Los enlaces anclados que también tienen categoría se marcan como combinación.
 */
export function renderMetro(data: LinksData): string {
  // La página de estado no es una estación: va como indicador en el cartel.
  const status = data.links.find((l) => l.status);
  const groups = groupLinks({ ...data, links: data.links.filter((l) => !l.status) });
  if (groups.length === 0) throw new Error("links.json no contiene enlaces");
  const pinned = data.links.filter((l) => l.nav);

  return `
    <nav class="sign-row" aria-label="Cuenta">
        <span class="sign-actions">
          <a href="#contacto" data-open-contact>${renderIcon("mail")}<span>Contacto</span></a>
          <a href="${AUTH_URL}" class="is-strong">${renderIcon("log-in")}<span>Ingresar</span></a>
        </span>
        ${
          status
            ? `<a class="sign-status" href="${escapeHtml(status.url)}" target="_blank" rel="noopener noreferrer"${status.desc ? ` title="${escapeHtml(status.desc)}"` : ""}><i aria-hidden="true"></i>${escapeHtml(status.title)}</a>`
            : ""
        }
    </nav>

    <header class="sign">
      <h1 id="site-title" aria-label="EduAlex"><span class="word">${flapLetters("Edu", 0)}</span><em class="word">${flapLetters("Alex", 3)}</em></h1>
      ${
        pinned.length
          ? `<aside class="board" aria-labelledby="board-title">
        <p class="board-head"><span id="board-title">${renderIcon("pin")} Ancladas</span><time data-clock aria-hidden="true">--:--</time></p>
        <ol>
          ${pinned
            .map(
              (l, i) => `
          <li style="--r: ${i}">
            <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(l.color ?? "#f5b400")}">
              <span class="board-ico">${renderIcon(l.icon)}</span>
              <span class="board-body"><b>${escapeHtml(l.title)}</b>${l.desc ? `<small>${escapeHtml(l.desc)}</small>` : ""}</span>
              <span class="board-go">${renderIcon("arrow-up-right")}</span>
            </a>
          </li>`,
            )
            .join("")}
        </ol>
      </aside>`
          : ""
      }
    </header>

    <div class="rail">
      <nav class="legend" aria-label="Líneas">
        ${groups
          .map(
            (g) =>
              `<a href="#${g.id}" style="--cat: ${escapeHtml(g.color ?? "#94a3b8")}"><b>${escapeHtml(g.name.charAt(0))}</b>${escapeHtml(g.name)}</a>`,
          )
          .join("")}
      </nav>
    </div>

    <main class="net" id="enlaces" aria-labelledby="site-title">
      ${groups
        .map(
          (g) => `
        <section class="line" data-group id="${g.id}" style="--cat: ${escapeHtml(g.color ?? "#94a3b8")}">
          <h2><b>${escapeHtml(g.name.charAt(0))}</b><span>Línea ${escapeHtml(g.name)}</span><small>${g.links.length} ${g.links.length === 1 ? "estación" : "estaciones"}</small></h2>
          <ol style="--n: ${g.links.length}">
            ${g.links
              .map(
                (l, i) => `
              <li data-item class="${l.nav ? "is-x" : ""}" style="--k: ${i}">
                <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(l.color ?? "#111")}">
                  <span class="dot" aria-hidden="true"></span>
                  <span class="name">${escapeHtml(l.title)}</span>
                  ${l.desc ? `<span class="desc">${escapeHtml(l.desc)}</span>` : ""}
                </a>
              </li>`,
              )
              .join("")}
          </ol>
        </section>`,
        )
        .join("")}
      <button type="button" class="contact-open" data-open-contact>${renderIcon("mail")}<span>Contacto</span></button>
    </main>

    <dialog class="contact-dialog" id="contact-dialog" aria-labelledby="contact-title">
      <button type="button" class="contact-close" data-close-contact aria-label="Cerrar">${renderIcon("x")}</button>
      ${renderContact()}
    </dialog>
  `;
}
