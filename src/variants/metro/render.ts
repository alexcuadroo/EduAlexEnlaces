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
  const groups = groupLinks(data);
  if (groups.length === 0) throw new Error("links.json no contiene enlaces");
  const pinned = data.links.filter((l) => l.nav);
  const total = groups.reduce((n, g) => n + g.links.length, 0);

  return `
    <header class="sign">
      <div class="sign-row">
        <span class="sign-actions">
          <a href="#contacto">${renderIcon("mail")}<span>Contacto</span></a>
          <a href="${AUTH_URL}" class="is-strong">${renderIcon("log-in")}<span>Ingresar</span></a>
        </span>
      </div>
      <h1 id="site-title" aria-label="EduAlex">${flapLetters("Edu", 0)}<em>${flapLetters("Alex", 3)}</em></h1>
      <p class="sign-sub">${renderIcon("train-front")} ${escapeHtml(data.name)} · <span data-today></span></p>
    </header>

    <div class="rail">
      <label class="find">
        ${renderIcon("search")}
        <input type="search" id="q" placeholder="Buscar en ${total} entradas…" autocomplete="off" aria-keyshortcuts="/" aria-label="Buscar enlaces" />
      </label>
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
      ${
        pinned.length
          ? `<section class="terminals" aria-label="Ancladas">
        ${pinned
          .map(
            (l) => `
          <a class="terminal" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(l.color ?? "#111")}">
            <span class="terminal-ico">${renderIcon(l.icon)}</span>
            <span class="terminal-body"><b>${escapeHtml(l.title)}</b>${l.desc ? `<small>${escapeHtml(l.desc)}</small>` : ""}</span>
            <span class="terminal-go">${renderIcon("arrow-up-right")}</span>
          </a>`,
          )
          .join("")}
      </section>`
          : ""
      }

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
      <p class="empty" id="empty" role="status" hidden>Sin resultados. Probá con otra palabra.</p>
      ${renderContact()}
    </main>
  `;
}
