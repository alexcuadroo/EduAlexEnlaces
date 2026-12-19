import { renderIcon } from "../../icons";
import { AUTH_URL, escapeHtml, groupLinks, renderAvatar, renderContact, splitLetters, type LinksData } from "../../render";

/**
 * "Cuaderno": hoja rayada de cuaderno escolar con margen rojo, la fecha arriba
 * como en clase, post-its para las apps ancladas y separadores de colores
 * (pestañas) para las categorías: a la derecha en escritorio, abajo en el móvil.
 */
export function renderCuaderno(data: LinksData): string {
  const groups = groupLinks(data);
  if (groups.length === 0) throw new Error("links.json no contiene enlaces");
  const pinned = data.links.filter((l) => l.nav);
  const total = groups.reduce((n, g) => n + g.links.length, 0);

  return `
    <div class="nb">
      <header class="nb-head">
        <p class="nb-date">Montevideo, <span data-today></span></p>
        <div class="nb-id">
          ${data.avatar ? `<span class="nb-photo">${renderAvatar(data.avatar)}</span>` : ""}
          <h1 id="site-title" aria-label="EduAlex">${splitLetters("Edu", 0)}<em aria-hidden="true">${splitLetters("Alex", 3)}</em><svg class="nb-scribble" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path d="M4 16 C 60 6, 120 20, 180 10 S 270 8, 296 14" /></svg></h1>
        </div>
        <nav class="nb-actions" aria-label="Cuenta">
          <a href="#contacto">${renderIcon("mail")}<span>Contacto</span></a>
          <a href="${AUTH_URL}" class="is-strong">${renderIcon("log-in")}<span>Ingresar</span></a>
        </nav>
      </header>

      ${
        pinned.length
          ? `<section class="nb-notes" aria-label="Ancladas">
        ${pinned
          .map(
            (l, i) => `
          <a class="note" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(l.color ?? "#facc15")}; --r: ${i % 2 ? 2.2 : -1.8}deg">
            <span class="note-icon">${renderIcon(l.icon)}</span>
            <span class="note-title">${escapeHtml(l.title)}</span>
            ${l.desc ? `<span class="note-desc">${escapeHtml(l.desc)}</span>` : ""}
          </a>`,
          )
          .join("")}
      </section>`
          : ""
      }

      <label class="nb-find">
        ${renderIcon("pencil")}
        <input type="search" id="q" placeholder="Buscar en ${total} entradas…" autocomplete="off" aria-keyshortcuts="/" aria-label="Buscar enlaces" />
      </label>

      <main id="enlaces" aria-labelledby="site-title">
        ${groups
          .map(
            (g) => `
          <section data-group id="${g.id}" style="--cat: ${escapeHtml(g.color ?? "#fde68a")}">
            <h2><mark>${escapeHtml(g.name)}</mark></h2>
            <ul>
              ${g.links
                .map(
                  (l) => `
                <li data-item style="--c: ${escapeHtml(l.color ?? "#1f3cff")}">
                  <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
                    <span class="i">${renderIcon(l.icon)}</span>
                    <span class="t">${escapeHtml(l.title)}</span>
                    <span class="d">${escapeHtml(l.desc ?? "")}</span>
                  </a>
                </li>`,
                )
                .join("")}
            </ul>
          </section>`,
          )
          .join("")}
        <p class="empty" id="empty" role="status" hidden>Sin resultados. Probá con otra palabra.</p>
        ${renderContact()}
      </main>
    </div>

    <nav class="nb-tabs" aria-label="Índice">
      ${groups
        .map(
          (g) =>
            `<a href="#${g.id}" style="--cat: ${escapeHtml(g.color ?? "#fde68a")}">${renderIcon(g.icon)}<span>${escapeHtml(g.name)}</span></a>`,
        )
        .join("")}
      <a href="#contacto" style="--cat: #fde68a">${renderIcon("mail")}<span>Cartas</span></a>
    </nav>
  `;
}
