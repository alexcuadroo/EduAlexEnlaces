import { renderIcon } from "./icons.ts";

export const AUTH_URL = "https://auth.edualex.uy/";

export interface LinkItem {
  title: string;
  url: string;
  icon: string;
  color?: string;
  desc?: string;
  category?: string;
  /** Ancla el link arriba como app destacada. Si además tiene `category`, aparece también en su categoría (y el buscador lo encuentra). */
  nav?: boolean;
  /** Enlace a la página de estado de los servicios. Metro lo muestra como indicador en el cartel, no como estación. */
  status?: boolean;
}

export interface CategoryItem {
  name: string;
  icon?: string;
  color?: string;
  pinned?: boolean;
}

export interface LinksData {
  avatar?: string;
  name: string;
  categories?: CategoryItem[];
  links: LinkItem[];
}

export interface CategoryGroup {
  id: string;
  name: string;
  icon: string;
  color?: string;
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

export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function slugify(value: string): string {
  return normalize(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function groupLinks(data: LinksData): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>();

  for (const category of data.categories ?? []) {
    const name = category.name?.trim();
    if (!name || groups.has(name)) continue;
    groups.set(name, { id: slugify(name), name, icon: category.icon ?? "folder", color: category.color, links: [] });
  }

  for (const link of data.links) {
    if (link.nav && !link.category?.trim()) continue;
    const name = link.category?.trim() || "Todos";
    let group = groups.get(name);
    if (!group) {
      group = { id: slugify(name), name, icon: "folder", links: [] };
      groups.set(name, group);
    }
    group.links.push(link);
  }

  return Array.from(groups.values()).filter((group) => group.links.length > 0);
}

function renderPinned(links: LinkItem[]): string {
  if (links.length === 0) return "";
  return `
    <section class="pinned" aria-labelledby="pinned-title">
      <p class="kicker" id="pinned-title">${renderIcon("pin")} Ancladas</p>
      <div class="pinned-grid">
        ${links
          .map(
            (link) => `
          <a class="pin-card" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(link.color ?? "#1f3cff")}">
            <span class="pin-icon">${renderIcon(link.icon)}</span>
            <span class="pin-body">
              <span class="pin-title">${escapeHtml(link.title)}</span>
              ${link.desc ? `<span class="pin-desc">${escapeHtml(link.desc)}</span>` : ""}
            </span>
            <span class="pin-go">${renderIcon("arrow-up-right")}</span>
          </a>`,
          )
          .join("")}
      </div>
    </section>
  `;
}

/** Cada letra en su span con --i para escalonar la animación del título. */
/** Avatar a 96px (lazy: en móvil está oculto y así no se descarga); si existe la variante "-192" también se sirve una "-96" para pantallas 1x. */
export function renderAvatar(src: string): string {
  const url = escapeHtml(src);
  const srcset = src.includes("-192.") ? ` srcset="${escapeHtml(src.replace("-192.", "-96."))} 1x, ${url} 2x"` : "";
  return `<img src="${url}"${srcset} width="96" height="96" alt="" loading="lazy" decoding="async" />`;
}

export function splitLetters(word: string, offset: number): string {
  return [...word]
    .map((ch, i) => `<span class="ch" aria-hidden="true" style="--i: ${i + offset}">${escapeHtml(ch)}</span>`)
    .join("");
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

/**
 * Markup completo de la página (diseño editorial "Suiza"). Lo usa el navegador
 * en dev y el plugin de pre-render en build, así ambos quedan iguales.
 */
export function renderPage(data: LinksData): string {
  const groups = groupLinks(data);
  if (groups.length === 0) {
    throw new Error("links.json no contiene enlaces");
  }
  const total = groups.reduce((n, g) => n + g.links.length, 0);
  let num = 0;

  return `
    <header class="mast">
      <div class="mast-top">
        <span class="mast-date">Montevideo · <span data-today></span></span>
        <span class="mast-ed">Edición nº <span class="year-badge"></span></span>
        <span class="mast-links">
          <a class="mast-contact" href="#contacto" aria-label="Contacto">${renderIcon("mail")}<span>Contacto</span></a>
          <a class="mast-login" href="${AUTH_URL}">${renderIcon("log-in")}<span>Ingresar</span></a>
        </span>
      </div>
      <h1 id="site-title" aria-label="EduAlex">${splitLetters("Edu", 0)}<em aria-hidden="true">${splitLetters("Alex", 3)}</em></h1>
    </header>

    <div class="wrap">${renderPinned(data.links.filter((link) => link.nav))}</div>

    <div class="layout">
      <aside class="side">
        ${data.avatar ? renderAvatar(data.avatar) : ""}
        <p class="kicker">Índice</p>
        <ol class="toc">
          ${groups.map((g) => `<li><a href="#${g.id}">${escapeHtml(g.name)}</a><span>${g.links.length}</span></li>`).join("")}
        </ol>
        <label class="find">
          <span class="find-label">Buscar en ${total} entradas</span>
          <span class="find-field">
            ${renderIcon("search")}
            <input type="search" id="q" placeholder="Buscar en ${total} entradas…" autocomplete="off" aria-keyshortcuts="/" aria-label="Buscar enlaces" />
          </span>
        </label>
      </aside>

      <main id="enlaces" aria-labelledby="site-title">
        ${groups
          .map(
            (g) => `
          <section data-group id="${g.id}">
            <h2><span>${renderIcon(g.icon)}</span>${escapeHtml(g.name)}</h2>
            <ul>
              ${g.links
                .map((l) => {
                  num++;
                  return `
                <li data-item>
                  <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
                    <span class="n">${String(num).padStart(2, "0")}</span>
                    <span class="t">${escapeHtml(l.title)}</span>
                    <span class="d">${escapeHtml(l.desc ?? "")}</span>
                    <span class="go">${renderIcon("arrow-up-right")}</span>
                  </a>
                </li>`;
                })
                .join("")}
            </ul>
          </section>`,
          )
          .join("")}
        <p class="empty" id="empty" role="status" hidden>Sin resultados. Probá con otra palabra.</p>
        ${renderContact()}
        <footer>— Fin del índice —</footer>
      </main>
    </div>
  `;
}
