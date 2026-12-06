import "@fontsource-variable/archivo";
import "@fontsource/space-mono/latin-700.css";
import { initGridBackground } from "./background";
import { initCustomCursor } from "./cursor";
import { escapeHtml, normalize, renderPage, type LinksData } from "./render";

async function loadLinks(): Promise<LinksData> {
  const res = await fetch("/links.json");
  if (!res.ok) throw new Error("Error al cargar links.json");
  return res.json();
}

const NAV_SHRINK_RANGE = 180;

/**
 * The navbar shrink itself is a CSS scroll-driven animation. Browsers without
 * `animation-timeline` get the same --nav-t (and reading progress --read-t)
 * values driven from a rAF-throttled scroll listener, so the markup and CSS
 * stay identical in both cases.
 */
function initTopbar(): void {
  const root = document.documentElement;
  const supportsScrollTimeline =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline: scroll()");

  if (supportsScrollTimeline) return;

  let frame = 0;

  const update = (): void => {
    frame = 0;
    const max = root.scrollHeight - window.innerHeight;
    const y = window.scrollY;
    root.style.setProperty(
      "--nav-t",
      String(Math.min(1, Math.max(0, y / NAV_SHRINK_RANGE))),
    );
    root.style.setProperty(
      "--read-t",
      String(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0),
    );
  };

  const schedule = (): void => {
    if (frame) return;
    frame = requestAnimationFrame(update);
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  if ("ResizeObserver" in window) {
    new ResizeObserver(schedule).observe(document.body);
  }
  update();
}

/**
 * Small screens hide the direct links behind a menu button. The panel is an
 * overlay under the topbar, so it never changes the sticky offsets.
 */
function initNavMenu(): void {
  const topbar = document.getElementById("topbar");
  const toggle = document.getElementById("nav-toggle");
  if (!topbar || !toggle) return;

  const close = (): void => {
    topbar.classList.remove("is-menu-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir accesos directos");
  };

  toggle.addEventListener("click", () => {
    const open = !topbar.classList.contains("is-menu-open");
    topbar.classList.toggle("is-menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      open ? "Cerrar accesos directos" : "Abrir accesos directos",
    );
  });

  topbar.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).closest("a")) close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  document.addEventListener("click", (event) => {
    if (!topbar.contains(event.target as Node)) close();
  });

  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 24) close();
    },
    { passive: true },
  );

  const wide = window.matchMedia("(min-width: 768px)");
  wide.addEventListener("change", () => {
    if (wide.matches) close();
  });
}

/** Show a navbar shortcut only while the original search is out of view. */
function initSearchJump(): void {
  const search = document.getElementById("search");
  const topbar = document.getElementById("topbar");
  const jump = document.getElementById("nav-search-jump");
  if (!search || !topbar || !jump) return;

  jump.addEventListener("click", () => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    search.scrollIntoView({ behavior, block: "start" });
  });

  const observer = new IntersectionObserver(
    ([entry]) => topbar.classList.toggle("search-away", !entry.isIntersecting),
    { rootMargin: "-58px 0px 0px 0px" },
  );
  observer.observe(search);
}

/** Opens or closes a category section (aria + inert stay in sync). */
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
  const input = document.querySelector<HTMLInputElement>("[data-search-input]");
  const wraps = Array.from(document.querySelectorAll<HTMLElement>(".search"));
  const count = document.getElementById("count") as HTMLElement | null;
  const empty = document.getElementById("empty") as HTMLElement | null;
  if (!input) return;

  const sections = Array.from(document.querySelectorAll<HTMLElement>(".category"));
  const total = document.querySelectorAll<HTMLElement>(".link-card").length;
  let wasSearching = false;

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
        wasSearching &&
        section.dataset.pinned !== "true" &&
        !section.contains(document.activeElement)
      ) {
        setCategoryOpen(section, sections.indexOf(section) === 0);
      }
    }

    wasSearching = searching;

    empty?.classList.toggle("show", visible === 0);
    if (count) {
      count.textContent =
        !q || visible === total ? "" : `${visible} de ${total}`;
    }
  };

  const setValue = (value: string): void => {
    input.value = value;
    for (const wrap of wraps) {
      wrap.classList.toggle("has-value", value.length > 0);
    }
    apply();
  };

  input.addEventListener("input", () => setValue(input.value));
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setValue("");
      input.blur();
    }
  });

  for (const clear of Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-search-clear]"),
  )) {
    clear.addEventListener("click", () => {
      setValue("");
      input.focus();
    });
  }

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

  setValue(input.value);
}

function initContact(): void {
  const overlay = document.getElementById("contact-overlay");
  const modal = document.getElementById("contact-modal");
  const form = document.getElementById("contact-form") as HTMLFormElement | null;
  const status = document.getElementById("contact-status");
  const submit = document.getElementById("contact-submit") as HTMLButtonElement | null;
  if (!overlay || !modal || !form) return;

  let lastFocus: HTMLElement | null = null;

  const open = (): void => {
    lastFocus = document.activeElement as HTMLElement | null;
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("is-open"));
    document.body.style.overflow = "hidden";
    window.setTimeout(() => {
      form.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    }, 60);
  };

  const close = (): void => {
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
    window.setTimeout(() => {
      overlay.hidden = true;
    }, 180);
    lastFocus?.focus?.();
  };

  for (const trigger of Array.from(
    document.querySelectorAll<HTMLElement>("[data-contact-open]"),
  )) {
    trigger.addEventListener("click", open);
  }

  for (const btn of Array.from(
    overlay.querySelectorAll<HTMLElement>("[data-contact-close]"),
  )) {
    btn.addEventListener("click", close);
  }

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) close();
  });

  const showStatus = (message: string, kind: "ok" | "error"): void => {
    if (!status) return;
    status.hidden = false;
    status.textContent = message;
    status.dataset.kind = kind;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (!name || !email || !message) {
      showStatus("Completá nombre, email y mensaje.", "error");
      return;
    }
    if (message.length < 10) {
      showStatus("El mensaje es muy cortito, contame un poco más.", "error");
      return;
    }

    submit?.setAttribute("disabled", "");
    submit?.classList.add("is-sending");

    try {
      const res = await fetch("contact.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          message,
          website: String(data.get("website") ?? ""),
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;

      if (!res.ok) {
        showStatus(
          payload?.error ?? "No se pudo enviar. Probá de nuevo.",
          "error",
        );
        return;
      }
      showStatus(
        payload?.message ?? "¡Mensaje enviado! Te responderé pronto.",
        "ok",
      );
      form.reset();
    } catch {
      showStatus("Error de conexión. Revisá tu internet e intentá de nuevo.", "error");
    } finally {
      submit?.removeAttribute("disabled");
      submit?.classList.remove("is-sending");
    }
  });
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

  initTopbar();
  initNavMenu();
  initSearchJump();
  initCategories();
  initSearch();
  initContact();
}

initGridBackground();
initCustomCursor();
init();
