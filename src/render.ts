import { renderIcon } from "./icons.ts";

export interface LinkItem {
  title: string;
  url: string;
  icon: string;
  color?: string;
  desc?: string;
  category?: string;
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
  bio?: string;
  categories?: CategoryItem[];
  links: LinkItem[];
}

interface CategoryGroup {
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
      name,
      icon: category.icon ?? "folder",
      color: category.color ?? "#afcae8",
      pinned: Boolean(category.pinned),
      links: [],
    });
  }

  for (const link of data.links) {
    const name = link.category?.trim() || "Todos";
    let group = groups.get(name);
    if (!group) {
      group = {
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

  const visible = Array.from(groups.values()).filter(
    (group) => group.links.length > 0,
  );

  for (const group of visible) {
    if (normalize(group.name) === "destacado") group.pinned = true;
  }

  if (visible.length > 0 && !visible.some((group) => group.pinned)) {
    visible[0].pinned = true;
  }

  return visible;
}

function renderAvatar(avatar: string | undefined, name: string): string {
  if (avatar) {
    return `<img src="${escapeHtml(avatar)}" alt="" class="avatar" fetchpriority="high" />`;
  }
  return `<div class="avatar initials">${escapeHtml(getInitials(name))}</div>`;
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
        : `<button type="button" class="category-head" id="cat-head-${index}" aria-expanded="false" aria-controls="cat-panel-${index}">${headContent}</button>`;

      return `
        <section class="category${group.pinned ? " is-pinned is-open" : ""}" data-category="${escapeHtml(group.name)}" data-total="${group.links.length}" style="--cat-tint: ${escapeHtml(group.color)}"${group.pinned ? ' data-pinned="true"' : ""}>
          <h2 class="category-heading">${head}</h2>
          <div class="category-panel" id="cat-panel-${index}" role="region" aria-labelledby="cat-head-${index}"${group.pinned ? "" : " inert"}>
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
    <div class="container">
      <aside class="sidebar" aria-label="Perfil y búsqueda">
        <header class="header">
          <span class="year-badge">${new Date().getFullYear()}</span>
          <div class="avatar-wrap">
            ${renderAvatar(data.avatar, data.name)}
          </div>
          <h1 class="name" id="site-title"><span class="name-mark">${escapeHtml(data.name)}</span></h1>
          ${data.bio ? `<p class="bio">${escapeHtml(data.bio)}</p>` : ""}
        </header>

        <div class="search-sticky">
          <div class="search" id="search">
            ${renderIcon("search")}
            <input id="search-input" type="search" placeholder="Buscar…" autocomplete="off" aria-label="Buscar enlaces" aria-keyshortcuts="/" aria-controls="enlaces" />
            <kbd class="search-kbd" aria-hidden="true">/</kbd>
            <button class="search-clear" id="search-clear" type="button" aria-label="Limpiar búsqueda">${renderIcon("x")}</button>
          </div>
        </div>
        <p class="count" id="count" aria-live="polite"></p>
      </aside>

      <div class="content">
        <main class="categories" id="enlaces" aria-labelledby="site-title">
          ${renderCategories(groups)}
        </main>
        <div class="empty" id="empty" role="status">Sin resultados.<br />Probá con otra palabra.</div>
      </div>
    </div>
  `;
}
