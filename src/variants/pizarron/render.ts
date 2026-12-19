import { renderIcon } from "../../icons";
import { AUTH_URL, escapeHtml, groupLinks, renderContact, splitLetters, type LinksData } from "../../render";

/**
 * "Pizarrón": la página escrita con tiza en un pizarrón verde. Las categorías se
 * escriben con tizas de colores y en el móvil la repisa del pizarrón es la barra
 * de navegación: cada tiza lleva a su categoría y el borrador limpia la búsqueda.
 */
export function renderPizarron(data: LinksData): string {
  const groups = groupLinks(data);
  if (groups.length === 0) throw new Error("links.json no contiene enlaces");
  const pinned = data.links.filter((l) => l.nav);
  const total = groups.reduce((n, g) => n + g.links.length, 0);

  return `
    <div class="board">
      <header class="b-head">
        <p class="b-date" data-today></p>
        <h1 id="site-title" aria-label="EduAlex">${splitLetters("Edu", 0)}<em aria-hidden="true">${splitLetters("Alex", 3)}</em><svg class="b-under" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="M6 18 C 90 8, 170 26, 250 14 S 360 10, 394 20" /><path d="M40 26 C 120 20, 220 30, 330 22" /></svg></h1>
        <p class="b-name">${escapeHtml(data.name)}</p>
        <nav class="b-actions" aria-label="Cuenta">
          <a href="#contacto">${renderIcon("mail")}<span>Contacto</span></a>
          <a href="${AUTH_URL}">${renderIcon("log-in")}<span>Ingresar</span></a>
        </nav>
      </header>

      <label class="b-find">
        ${renderIcon("search")}
        <input type="search" id="q" placeholder="Buscar en ${total} entradas…" autocomplete="off" aria-keyshortcuts="/" aria-label="Buscar enlaces" />
      </label>

      ${
        pinned.length
          ? `<section class="b-pinned" aria-labelledby="pinned-title">
        <h2 id="pinned-title" class="b-kicker">${renderIcon("pin")} Ancladas</h2>
        <div class="b-boxes">
          ${pinned
            .map(
              (l) => `
            <a class="b-box" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(l.color ?? "#fef08a")}">
              <span class="b-box-ico">${renderIcon(l.icon)}</span>
              <span class="b-box-t">${escapeHtml(l.title)}</span>
              ${l.desc ? `<span class="b-box-d">${escapeHtml(l.desc)}</span>` : ""}
            </a>`,
            )
            .join("")}
        </div>
      </section>`
          : ""
      }

      <main id="enlaces" class="b-cols" aria-labelledby="site-title">
        ${groups
          .map(
            (g) => `
          <section data-group id="${g.id}" style="--chalk: ${escapeHtml(g.color ?? "#fef08a")}">
            <h2>${renderIcon(g.icon)}<span>${escapeHtml(g.name)}</span></h2>
            <ol>
              ${g.links
                .map(
                  (l) => `
                <li data-item>
                  <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
                    <span class="t">${escapeHtml(l.title)}</span>
                    ${l.desc ? `<span class="d">${escapeHtml(l.desc)}</span>` : ""}
                  </a>
                </li>`,
                )
                .join("")}
            </ol>
          </section>`,
          )
          .join("")}
        <p class="empty" id="empty" role="status" hidden>Sin resultados. Probá con otra palabra.</p>
      </main>
      ${renderContact()}
    </div>

    <nav class="tray" aria-label="Índice">
      ${groups
        .map(
          (g) =>
            `<a class="chalk" href="#${g.id}" style="--chalk: ${escapeHtml(g.color ?? "#fef08a")}"><span>${escapeHtml(g.name)}</span></a>`,
        )
        .join("")}
      <button type="button" class="eraser" data-erase aria-label="Borrar búsqueda">${renderIcon("eraser")}</button>
    </nav>
  `;
}
