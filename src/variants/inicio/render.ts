import { renderIcon } from "../../icons";
import { AUTH_URL, escapeHtml, groupLinks, renderAvatar, renderContact, type LinkItem, type LinksData } from "../../render";

function app(link: LinkItem, extra = ""): string {
  return `
    <a class="app" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(link.color ?? "#6366f1")}"${extra}>
      <span class="ico">${renderIcon(link.icon)}</span>
      <span class="lbl">${escapeHtml(link.title)}</span>
      ${link.desc ? `<span class="tip">${escapeHtml(link.desc)}</span>` : ""}
    </a>`;
}

/**
 * "Inicio": la página como la pantalla de inicio de un teléfono. Cada categoría
 * es una pantalla que se desliza con el pulgar, las apps ancladas viven en el
 * dock y el contacto se abre como una hoja. En escritorio, las pantallas se
 * despliegan lado a lado como paneles de vidrio.
 */
export function renderInicio(data: LinksData): string {
  const groups = groupLinks(data);
  if (groups.length === 0) throw new Error("links.json no contiene enlaces");
  const pinned = data.links.filter((l) => l.nav);
  const total = groups.reduce((n, g) => n + g.links.length, 0);

  return `
    <div class="os">
      <div class="wall" aria-hidden="true">
        ${groups.map((g, i) => `<span style="--c: ${escapeHtml(g.links[0]?.color ?? "#6366f1")}; --i: ${i}"></span>`).join("")}
      </div>

      <header class="bar">
        <time data-clock-short>--:--</time>
        <span class="bar-name">EduAlex</span>
        <span class="bar-icons" aria-hidden="true">${renderIcon("signal")}${renderIcon("wifi")}${renderIcon("battery-full")}</span>
      </header>

      <section class="widget" aria-labelledby="site-title">
        <div class="clock">
          <time class="clock-time" data-clock aria-hidden="true">--:--</time>
          <p class="clock-date" data-today></p>
        </div>
        <div class="who">
          ${data.avatar ? renderAvatar(data.avatar) : ""}
          <h1 id="site-title"><span>EduAlex</span><small>${escapeHtml(data.name)}</small></h1>
        </div>
        <label class="spot">
          ${renderIcon("search")}
          <input type="search" id="q" placeholder="Buscar en ${total} entradas…" autocomplete="off" aria-keyshortcuts="/" aria-label="Buscar enlaces" />
        </label>
      </section>

      <main class="pages" id="enlaces" aria-labelledby="site-title">
        ${groups
          .map(
            (g) => `
          <section class="page" data-group id="${g.id}" aria-label="${escapeHtml(g.name)}">
            <h2>${renderIcon(g.icon)}${escapeHtml(g.name)}</h2>
            <ul>
              ${g.links.map((l) => `<li data-item>${app(l)}</li>`).join("")}
            </ul>
          </section>`,
          )
          .join("")}
        <p class="empty" id="empty" role="status" hidden>Sin resultados. Probá con otra palabra.</p>
      </main>

      <nav class="dots" aria-label="Pantallas">
        ${groups.map((g, i) => `<a href="#${g.id}"${i === 0 ? ' aria-current="true"' : ""}><span>${escapeHtml(g.name)}</span></a>`).join("")}
      </nav>

      <nav class="dock" aria-label="Ancladas">
        ${pinned.map((l) => app(l)).join("")}
        <span class="dock-sep" aria-hidden="true"></span>
        <button type="button" class="app" data-open-letters style="--c: #f43f5e">
          <span class="ico">${renderIcon("mail")}</span><span class="lbl">Cartas</span>
        </button>
        <a class="app" href="${AUTH_URL}" style="--c: #0ea5e9">
          <span class="ico">${renderIcon("log-in")}</span><span class="lbl">Ingresar</span>
        </a>
      </nav>

      <dialog class="sheet" id="letters-sheet" aria-labelledby="contact-title">
        <button type="button" class="sheet-close" data-close-letters aria-label="Cerrar">${renderIcon("x")}</button>
        ${renderContact()}
      </dialog>
    </div>
  `;
}
