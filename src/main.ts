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
} from "lucide";
import { initGridBackground } from "./background";
import { initPlusCursor } from "./cursor";

interface LinkItem {
  title: string;
  url: string;
  icon: string;
  color?: string;
  desc?: string;
}

interface LinksData {
  avatar?: string;
  name: string;
  bio?: string;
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

function renderLinks(links: LinkItem[]): string {
  return links
    .map(
      (link, i) => `
      <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="link-card" style="--i: ${i}; --tint: ${link.color ?? "#afcae8"}" aria-label="${link.title}${link.desc ? ` — ${link.desc}` : ""}">
        <span class="link-icon"><i data-lucide="${link.icon}"></i></span>
        <span class="link-body">
          <span class="link-text">${link.title}</span>
          ${link.desc ? `<span class="link-desc">${link.desc}</span>` : ""}
        </span>
        <span class="link-arrow"><i data-lucide="arrow-up-right"></i></span>
      </a>
    `,
    )
    .join("");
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

  const cards = Array.from(document.querySelectorAll<HTMLElement>(".link-card"));

  const apply = (): void => {
    const q = normalize(input.value.trim());
    let visible = 0;
    for (const card of cards) {
      const text = normalize(card.textContent ?? "");
      const show = !q || text.includes(q);
      card.classList.toggle("is-hidden", !show);
      if (show) visible += 1;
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

function renderFooter(): string {
  return `<p>EduAlex &middot; ${new Date().getFullYear()}</p>`;
}

async function init(): Promise<void> {
  const app = document.getElementById("app");
  if (!app) return;

  try {
    const data = await loadLinks();

    app.innerHTML = `
      <div class="container">
        <header class="header">
          <div class="avatar-wrap">
            ${renderAvatar(data.avatar, data.name)}
          </div>
          <h1 class="name" id="site-title"><span class="name-mark">${data.name}</span></h1>
          ${data.bio ? `<p class="bio">${data.bio}</p>` : ""}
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

        <main class="links" id="enlaces" aria-labelledby="site-title">
          ${renderLinks(data.links)}
        </main>
        <div class="empty" id="empty" role="status">Sin resultados.<br />Probá con otra palabra.</div>

        <footer class="footer">
          ${renderFooter()}
        </footer>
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
      },
    });
    initSearch(data.links.length);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    app.innerHTML = `<div class="error">Error al cargar los enlaces: ${message}</div>`;
  }
}

initGridBackground();
initPlusCursor();
init();
