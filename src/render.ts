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
 * Cada categoría es una línea de color y cada enlace una estación.
 * En el móvil las líneas bajan verticales junto al pulgar; en escritorio corren
 * horizontales con los nombres inclinados, como un mapa de red de transporte.
 * Los enlaces anclados que también tienen categoría se marcan como combinación.
 */
export function renderPage(data: LinksData): string {
  // La página de estado no es una estación: va como indicador en el cartel.
  const status = data.links.find((l) => l.status);
  const groups = groupLinks({ ...data, links: data.links.filter((l) => !l.status) });
  if (groups.length === 0) throw new Error("links.json no contiene enlaces");
  const pinned = data.links.filter((l) => l.nav);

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
      ${
        pinned.length
          ? `<aside class="board" aria-labelledby="board-title">
        <p class="board-head"><span id="board-title">${renderIcon("pin")} Estaciones destacadas</span><time data-clock aria-hidden="true">--:--</time></p>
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
          <h2><b>${escapeHtml(g.name.charAt(0))}</b><span>Línea ${escapeHtml(g.name)}</span></h2>
          <ol style="--n: ${g.links.length}">
            ${g.links
              .map(
                (l, i) => `
              <li data-item class="${l.nav ? "is-x" : ""}" style="--k: ${i}">
                <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" style="--c: ${escapeHtml(l.color ?? "#111")}">
                  <span class="hit" aria-hidden="true"></span>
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
