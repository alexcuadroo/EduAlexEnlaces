import "@fontsource-variable/archivo";
import "@fontsource/space-mono/latin-400.css";
import "@fontsource/space-mono/latin-700.css";
import {
  createIcons,
  BookOpen,
  HelpCircle,
  Link,
  FileText,
  ScanLine,
  RefreshCw,
  LayoutDashboard,
  Newspaper,
  Wrench,
  Images,
  Mail,
  Shuffle,
  Archive,
  Activity,
  GitBranch,
  Sparkles,
  Search,
  X,
  ArrowUpRight,
  Star,
  GraduationCap,
  Server,
  ChevronDown,
  Folder,
  Pin,
} from "lucide";
import { initGridBackground } from "./background";
import { initPlusCursor } from "./cursor";

interface LinkItem {
  title: string;
  url: string;
  icon: string;
  color?: string;
  desc?: string;
  category?: string;
}

interface CategoryItem {
  name: string;
  icon?: string;
  color?: string;
  pinned?: boolean;
}

interface LinksData {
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

async function loadLinks(): Promise<LinksData> {
  const res = await fetch("/links.json");
  if (!res.ok) throw new Error("Error al cargar links.json");
  return res.json();
}

function getInitials(name: string | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function escapeHtml(value: string): string {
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

function renderLinks(links: LinkItem[]): string {
  return links
    .map(
      (link, i) => `
      <a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" class="link-card" style="--i: ${i}; --tint: ${escapeHtml(link.color ?? "#afcae8")}" aria-label="${escapeHtml(link.title)}${link.desc ? ` — ${escapeHtml(link.desc)}` : ""}">
        <span class="link-icon"><i data-lucide="${escapeHtml(link.icon)}"></i></span>
        <span class="link-body">
          <span class="link-text">${escapeHtml(link.title)}</span>
          ${link.desc ? `<span class="link-desc">${escapeHtml(link.desc)}</span>` : ""}
        </span>
        <span class="link-arrow"><i data-lucide="arrow-up-right"></i></span>
      </a>
    `,
    )
    .join("");
}

function renderCategories(groups: CategoryGroup[]): string {
  return groups
    .map((group, i) => {
      const headContent = `
        <span class="category-icon"><i data-lucide="${escapeHtml(group.icon)}"></i></span>
        <span class="category-name">${escapeHtml(group.name)}</span>
        <span class="category-count" aria-hidden="true">${group.links.length}</span>
        ${
          group.pinned
            ? `<span class="category-pin"><i data-lucide="pin"></i><span>Fijado</span></span>`
            : `<span class="category-chevron" aria-hidden="true"><i data-lucide="chevron-down"></i></span>`
        }
      `;

      const head = group.pinned
        ? `<div class="category-head is-static" id="cat-head-${i}">${headContent}</div>`
        : `<button type="button" class="category-head" id="cat-head-${i}" aria-expanded="false" aria-controls="cat-panel-${i}">${headContent}</button>`;

      return `
        <section class="category${group.pinned ? " is-pinned is-open" : ""}" data-category="${escapeHtml(group.name)}" data-total="${group.links.length}" style="--cat-tint: ${escapeHtml(group.color)}"${group.pinned ? ' data-pinned="true"' : ""}>
          <h2 class="category-heading">${head}</h2>
          <div class="category-panel" id="cat-panel-${i}" role="region" aria-labelledby="cat-head-${i}"${group.pinned ? "" : " inert"}>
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

function setCategoryOpen(section: HTMLElement, open: boolean): void {
  const pinned = section.dataset.pinned === "true";
  const isOpen = pinned || open;
  const panel = section.querySelector<HTMLElement>(".category-panel");
  const head = section.querySelector<HTMLButtonElement>("button.category-head");

  section.classList.toggle("is-open", isOpen);
  if (!isOpen) delete section.dataset.hoverOpen;
  if (panel) {
    if (isOpen) panel.removeAttribute("inert");
    else panel.setAttribute("inert", "");
  }
  head?.setAttribute("aria-expanded", String(isOpen));
}

function initCategories(): void {
  const list = document.getElementById("enlaces");
  if (!list) return;

  const sections = Array.from(list.querySelectorAll<HTMLElement>(".category"));

  list.addEventListener("click", (event) => {
    const head = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "button.category-head",
    );
    const section = head?.closest<HTMLElement>(".category");
    if (!head || !section || section.dataset.pinned === "true") return;

    if (section.dataset.hoverOpen === "true") {
      delete section.dataset.hoverOpen;
      if (section.classList.contains("is-open")) return;
    }

    setCategoryOpen(section, !section.classList.contains("is-open"));
  });

  for (const section of sections) {
    section.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      if (document.body.classList.contains("is-searching")) return;
      if (
        section.dataset.pinned === "true" ||
        section.classList.contains("is-open")
      ) {
        return;
      }
      setCategoryOpen(section, true);
      section.dataset.hoverOpen = "true";
    });
  }

  list.addEventListener("pointerleave", () => {
    if (document.body.classList.contains("is-searching")) return;
    if (list.contains(document.activeElement)) return;
    if (sections.some((section) => section.matches(":hover"))) return;

    for (const section of sections) {
      if (
        section.dataset.pinned === "true" ||
        section.dataset.hoverOpen !== "true"
      ) {
        continue;
      }
      delete section.dataset.hoverOpen;
      setCategoryOpen(section, false);
    }
  });

  list.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const section = (event.target as HTMLElement).closest<HTMLElement>(
      ".category",
    );
    if (!section || section.dataset.pinned === "true") return;
    delete section.dataset.hoverOpen;
    setCategoryOpen(section, false);
    section.querySelector<HTMLButtonElement>("button.category-head")?.focus();
  });
}

function renderAvatar(avatar: string | undefined, name: string): string {
  if (avatar) {
    return `<img src="${avatar}" alt="" class="avatar" crossorigin="anonymous" fetchpriority="high" />`;
  }
  return `<div class="avatar initials">${getInitials(name)}</div>`;
}

function initSearch(total: number): void {
  const input = document.getElementById("search-input") as HTMLInputElement | null;
  const wrap = document.getElementById("search") as HTMLElement | null;
  const count = document.getElementById("count") as HTMLElement | null;
  const empty = document.getElementById("empty") as HTMLElement | null;
  const clear = document.getElementById("search-clear") as HTMLButtonElement | null;
  if (!input || !wrap) return;

  const sections = Array.from(document.querySelectorAll<HTMLElement>(".category"));

  const apply = (): void => {
    const q = normalize(input.value.trim());
    const searching = q.length > 0;
    document.body.classList.toggle("is-searching", searching);
    let visible = 0;

    for (const section of sections) {
      const categoryMatch =
        searching && normalize(section.dataset.category ?? "").includes(q);
      let sectionVisible = 0;

      for (const card of Array.from(
        section.querySelectorAll<HTMLElement>(".link-card"),
      )) {
        const show =
          !searching ||
          categoryMatch ||
          normalize(card.textContent ?? "").includes(q);
        card.classList.toggle("is-hidden", !show);
        if (show) {
          visible += 1;
          sectionVisible += 1;
        }
      }

      section.classList.toggle(
        "is-filtered-out",
        searching && sectionVisible === 0,
      );

      const categoryCount = section.querySelector<HTMLElement>(".category-count");
      if (categoryCount) {
        const totalInSection = Number(section.dataset.total ?? sectionVisible);
        categoryCount.textContent = String(
          searching ? sectionVisible : totalInSection,
        );
      }

      if (searching) {
        if (sectionVisible > 0) setCategoryOpen(section, true);
      } else if (
        section.dataset.pinned !== "true" &&
        !section.contains(document.activeElement)
      ) {
        setCategoryOpen(section, false);
      }
    }

    wrap.classList.toggle("has-value", input.value.length > 0);
    empty?.classList.toggle("show", visible === 0);
    if (count) {
      count.textContent =
        !q || visible === total ? "" : `${visible} de ${total}`;
    }
  };

  input.addEventListener("input", apply);
  clear?.addEventListener("click", () => {
    input.value = "";
    input.focus();
    apply();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      input.value = "";
      apply();
      input.blur();
    }
  });

  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    const typing =
      target?.tagName === "INPUT" ||
      target?.tagName === "TEXTAREA" ||
      target?.isContentEditable;
    if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      input.focus();
      input.select();
    }
  });

  apply();
}

async function init(): Promise<void> {
  const app = document.getElementById("app");
  if (!app) return;

  try {
    const data = await loadLinks();
    const groups = groupLinks(data);
    if (groups.length === 0) throw new Error("links.json no contiene enlaces");

    app.innerHTML = `
      <div class="container">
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
            <i data-lucide="search"></i>
            <input id="search-input" type="search" placeholder="Buscar…" autocomplete="off" aria-label="Buscar enlaces" aria-keyshortcuts="/" aria-controls="enlaces" />
            <kbd class="search-kbd" aria-hidden="true">/</kbd>
            <button class="search-clear" id="search-clear" type="button" aria-label="Limpiar búsqueda"><i data-lucide="x"></i></button>
          </div>
        </div>
        <p class="count" id="count" aria-live="polite"></p>

        <main class="categories" id="enlaces" aria-labelledby="site-title">
          ${renderCategories(groups)}
        </main>
        <div class="empty" id="empty" role="status">Sin resultados.<br />Probá con otra palabra.</div>
      </div>
    `;

    createIcons({
      icons: {
        BookOpen,
        HelpCircle,
        Link,
        FileText,
        ScanLine,
        RefreshCw,
        LayoutDashboard,
        Newspaper,
        Wrench,
        Images,
        Mail,
        Shuffle,
        Archive,
        Activity,
        GitBranch,
        Sparkles,
        Search,
        X,
        ArrowUpRight,
        Star,
        GraduationCap,
        Server,
        ChevronDown,
        Folder,
        Pin,
      },
    });
    initCategories();
    initSearch(data.links.length);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    app.innerHTML = `<div class="error">Error al cargar los enlaces: ${message}</div>`;
  }
}

initGridBackground();
initPlusCursor();
init();
