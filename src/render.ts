import { renderIcon } from "./icons.ts";

const AUTH_URL = "https://auth.edualex.uy/";

export interface LinkItem {
  title: string;
  url: string;
  icon: string;
  color?: string;
  desc?: string;
  category?: string;
  /** Muestra el link en la navegación superior. Si además tiene `category`, aparece también en el grid (y el buscador lo encuentra). */
  nav?: boolean;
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

interface CategoryGroup {
  id: string;
  name: string;
  icon: string;
  color: string;
  pinned: boolean;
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
    .replace(/[\u0300-\u036f]/g, "");
}

function slugify(value: string): string {
  return normalize(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getInitials(name: string | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function groupLinks(data: LinksData): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>();

  for (const category of data.categories ?? []) {
    const name = category.name?.trim();
    if (!name || groups.has(name)) continue;
    groups.set(name, {
      id: `cat-${slugify(name)}`,
      name,
      icon: category.icon ?? "folder",
      color: category.color ?? "#afcae8",
      pinned: Boolean(category.pinned),
      links: [],
    });
  }

  for (const link of data.links) {
    // Con `nav` y `category` a la vez aparece en ambos: pill en el navbar
    // y card en su categoría, así el buscador también lo encuentra.
    if (link.nav && !link.category?.trim()) continue;
    const name = link.category?.trim() || "Todos";
    let group = groups.get(name);
    if (!group) {
      group = {
        id: `cat-${slugify(name)}`,
        name,
        icon: "folder",
        color: "#afcae8",
        pinned: false,
        links: [],
      };
      groups.set(name, group);
    }
    group.links.push(link);
  }

  return Array.from(groups.values()).filter((group) => group.links.length > 0);
}

function renderAvatar(
  avatar: string | undefined,
  name: string,
  className: string,
): string {
  if (avatar) {
    return `<img src="${escapeHtml(avatar)}" alt="" class="${className}" fetchpriority="high" />`;
  }
  return `<div class="${className} initials">${escapeHtml(getInitials(name))}</div>`;
}

function renderLinks(links: LinkItem[]): string {
  return links
    .map(
      (link, index) => `
      <a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" class="link-card" style="--i: ${index}; --tint: ${escapeHtml(link.color ?? "#afcae8")}" aria-label="${escapeHtml(link.title)}${link.desc ? ` — ${escapeHtml(link.desc)}` : ""}">
        <span class="link-icon">${renderIcon(link.icon)}</span>
        <span class="link-body">
          <span class="link-text">${escapeHtml(link.title)}</span>
          ${link.desc ? `<span class="link-desc">${escapeHtml(link.desc)}</span>` : ""}
        </span>
        <span class="link-arrow">${renderIcon("arrow-up-right")}</span>
      </a>
    `,
    )
    .join("");
}

function renderCategories(groups: CategoryGroup[]): string {
  return groups
    .map((group, index) => {
      const open = group.pinned || index === 0;
      const headContent = `
        <span class="category-icon">${renderIcon(group.icon)}</span>
        <span class="category-name">${escapeHtml(group.name)}</span>
        <span class="category-count" aria-hidden="true">${group.links.length}</span>
        ${
          group.pinned
            ? `<span class="category-pin">${renderIcon("pin")}<span>Fijado</span></span>`
            : `<span class="category-chevron" aria-hidden="true">${renderIcon("chevron-down")}</span>`
        }
      `;

      const head = group.pinned
        ? `<div class="category-head is-static" id="cat-head-${index}">${headContent}</div>`
        : `<button type="button" class="category-head" id="cat-head-${index}" aria-expanded="${open}" aria-controls="cat-panel-${index}">${headContent}</button>`;

      return `
        <section class="category${group.pinned ? " is-pinned" : ""}${open ? " is-open" : ""}" id="${group.id}" data-category="${escapeHtml(group.name)}" data-total="${group.links.length}" style="--cat-tint: ${escapeHtml(group.color)}"${group.pinned ? ' data-pinned="true"' : ""}>
          <h2 class="category-heading">${head}</h2>
          <div class="category-panel" id="cat-panel-${index}" role="region" aria-labelledby="cat-head-${index}"${open ? "" : " inert"}>
            <div class="category-panel-inner">
              <div class="links category-grid">
                ${renderLinks(group.links)}
              </div>
            </div>
          </div>
        </section>
      `;
    })
    .join("");
}

function renderTopbar(data: LinksData): string {
  const featured = data.links.filter((link) => link.nav);

  const featuredLinks = featured
    .map(
      (link) => `
        <a class="nav-pill nav-pill-out" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" style="--tint: ${escapeHtml(link.color ?? "#afcae8")}">
          ${renderIcon(link.icon)}
          <span>${escapeHtml(link.title)}</span>
          ${renderIcon("arrow-up-right")}
        </a>
      `,
    )
    .join("");

  return `
    <header class="topbar" id="topbar">
      <div class="topbar-inner">
        <a class="brand" href="#top" aria-label="${escapeHtml(data.name)} — inicio">
          ${renderAvatar(data.avatar, data.name, "brand-avatar")}
          <h1 class="brand-name" id="site-title">${escapeHtml(data.name)}</h1>
        </a>

        <nav class="nav-main" id="nav-menu" aria-label="Accesos directos">
          <button type="button" class="nav-search-jump" id="nav-search-jump" aria-label="Ir a la búsqueda" title="Ir a la búsqueda">${renderIcon("search")}</button>
          <div class="nav-scroll">
            ${featuredLinks}
          </div>
        </nav>

        <div class="nav-actions">
          <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="nav-menu" aria-label="Abrir accesos directos">
            <span class="nav-toggle-open">${renderIcon("menu")}</span>
            <span class="nav-toggle-close">${renderIcon("x")}</span>
          </button>
          <a class="nav-login" href="${AUTH_URL}" aria-label="Ingresar con EduAlex Auth">
            <span class="nav-login-icon">${renderIcon("log-in")}</span>
            <span class="nav-login-label">Ingresar</span>
          </a>
        </div>
      </div>
      <span class="topbar-progress" aria-hidden="true"></span>
    </header>
  `;
}

/**
 * FAB + modal/dropup de contacto neobrutalista.
 * En desktop sale como dropup anclado abajo-derecha, en mobile como modal centrado.
 * El form postea a contact.php (Resend vía cURL en Hostinger).
 */
function renderContact(): string {
  return `
    <button type="button" class="contact-fab" data-contact-open aria-label="Abrir formulario de contacto" aria-haspopup="dialog" title="Contacto">
      ${renderIcon("mail")}
      <span class="contact-fab-label">Contacto</span>
    </button>

    <div class="contact-overlay" id="contact-overlay" hidden>
      <div class="contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-title" id="contact-modal">
        <div class="contact-head">
          <span class="contact-badge">${renderIcon("mail")}</span>
          <div class="contact-head-text">
            <h2 id="contact-title">Contacto</h2>
            <p>Te respondo a la brevedad.</p>
          </div>
          <button type="button" class="contact-close" data-contact-close aria-label="Cerrar formulario">${renderIcon("x")}</button>
        </div>

        <form class="contact-form" id="contact-form" novalidate>
          <p class="contact-status" id="contact-status" role="status" aria-live="polite" hidden></p>

          <label class="field">
            <span>Nombre *</span>
            <input type="text" name="name" autocomplete="name" placeholder="Tu nombre" required minlength="2" maxlength="100" />
          </label>

          <label class="field">
            <span>Email *</span>
            <input type="email" name="email" autocomplete="email" placeholder="tumail@ejemplo.com" required inputmode="email" />
          </label>

          <label class="field">
            <span>Mensaje *</span>
            <textarea name="message" rows="4" placeholder="Contame en qué te puedo ayudar…" required minlength="10" maxlength="2000"></textarea>
          </label>

          <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />

          <button type="submit" class="contact-submit" id="contact-submit">
            <span class="contact-submit-label">Enviar mensaje</span>
            ${renderIcon("arrow-up-right")}
          </button>
          <p class="contact-hint">Sin spam.</p>
        </form>
      </div>
    </div>
  `;
}

/**
 * Returns the complete page markup. Used both by the browser (dev fallback)
 * and by the build-time pre-render plugin, so both stay in sync.
 */
export function renderPage(data: LinksData): string {
  const groups = groupLinks(data);
  if (groups.length === 0) {
    throw new Error("links.json no contiene enlaces");
  }

  return `
    ${renderTopbar(data)}

    <div class="page">
      <div class="toolbar">
        <div class="search" id="search">
          ${renderIcon("search")}
          <input id="search-input" data-search-input type="search" placeholder="Buscar…" autocomplete="off" aria-label="Buscar enlaces" aria-keyshortcuts="/" aria-controls="enlaces" />
          <kbd class="search-kbd" aria-hidden="true">/</kbd>
          <button class="search-clear" data-search-clear type="button" aria-label="Limpiar búsqueda">${renderIcon("x")}</button>
        </div>
      </div>

      <p class="count" id="count" aria-live="polite"></p>

      <main class="categories" id="enlaces" aria-labelledby="site-title">
        ${renderCategories(groups)}
      </main>
      <div class="empty" id="empty" role="status">Sin resultados.<br />Probá con otra palabra.</div>
    </div>
    ${renderContact()}
  `;
}
