import "@fontsource-variable/archivo";
import "@fontsource/space-mono/latin-700.css";
import { initGridBackground } from "./background";
import { initPlusCursor } from "./cursor";
import { escapeHtml, normalize, renderPage, type LinksData } from "./render";

async function loadLinks(): Promise<LinksData> {
  const res = await fetch("/links.json");
  if (!res.ok) throw new Error("Error al cargar links.json");
  return res.json();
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

function initSearch(): void {
  const input = document.getElementById("search-input") as HTMLInputElement | null;
  const wrap = document.getElementById("search") as HTMLElement | null;
  const count = document.getElementById("count") as HTMLElement | null;
  const empty = document.getElementById("empty") as HTMLElement | null;
  const clear = document.getElementById("search-clear") as HTMLButtonElement | null;
  if (!input || !wrap) return;

  const sections = Array.from(document.querySelectorAll<HTMLElement>(".category"));
  const total = document.querySelectorAll<HTMLElement>(".link-card").length;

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
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      input.value = "";
      apply();
      input.blur();
    }
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement | null;
    const typing =
      target?.tagName === "INPUT" ||
      target?.tagName === "TEXTAREA" ||
      target?.isContentEditable;
    if (
      event.key === "/" &&
      !typing &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault();
      input.focus();
      input.select();
    }
  });

  apply();
}

async function init(): Promise<void> {
  const app = document.getElementById("app");
  if (!app) return;

  // At build time the page is pre-rendered from links.json. In dev, or if the
  // pre-render step is skipped, fall back to fetching the JSON at runtime.
  if (!app.querySelector(".container")) {
    try {
      const data = await loadLinks();
      app.innerHTML = renderPage(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      app.innerHTML = `<div class="error">Error al cargar los enlaces: ${escapeHtml(message)}</div>`;
      return;
    }
  }

  const yearBadge = document.querySelector<HTMLElement>(".year-badge");
  if (yearBadge) yearBadge.textContent = String(new Date().getFullYear());

  initCategories();
  initSearch();
}

initGridBackground();
initPlusCursor();
init();
