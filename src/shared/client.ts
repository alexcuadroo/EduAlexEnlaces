import { escapeHtml, normalize, type LinksData } from "../render";
import { renderIcon } from "../icons";

/** Estilos disponibles en esta rama; el selector flotante los recorre. */
export const STYLES = [
  { href: "/", name: "Original" },
  { href: "/estilos/cuaderno/", name: "Cuaderno" },
  { href: "/estilos/inicio/", name: "Inicio" },
  { href: "/estilos/metro/", name: "Metro" },
  { href: "/estilos/pizarron/", name: "Pizarrón" },
];

export async function loadLinks(): Promise<LinksData> {
  const res = await fetch("/links.json");
  if (!res.ok) throw new Error("Error al cargar links.json");
  return res.json();
}

/**
 * En build el HTML ya viene pre-renderizado; en dev se arma desde links.json.
 * `marker` es un selector que solo existe si el contenido ya está montado.
 */
export async function mount(marker: string, render: (data: LinksData) => string): Promise<boolean> {
  const app = document.getElementById("app");
  if (!app) return false;
  if (app.querySelector(marker)) return true;
  try {
    app.innerHTML = render(await loadLinks());
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    app.innerHTML = `<div class="error">Error al cargar los enlaces: ${escapeHtml(message)}</div>`;
    return false;
  }
}

/**
 * Filtro instantáneo sobre `[data-group]` / `[data-item]` (insensible a tildes),
 * atajo `/` y Escape. `onChange` recibe la consulta normalizada y cuántos quedan.
 */
export function initSearch(onChange?: (q: string, visible: number) => void): HTMLInputElement | null {
  const input = document.getElementById("q") as HTMLInputElement | null;
  const empty = document.getElementById("empty");
  if (!input) return null;

  const apply = (): void => {
    const q = normalize(input.value.trim());
    let visible = 0;
    for (const group of Array.from(document.querySelectorAll<HTMLElement>("[data-group]"))) {
      let n = 0;
      for (const item of Array.from(group.querySelectorAll<HTMLElement>("[data-item]"))) {
        const show = !q || normalize(item.textContent ?? "").includes(q);
        item.hidden = !show;
        if (show) n++;
      }
      group.hidden = n === 0;
      visible += n;
    }
    if (empty) empty.hidden = visible > 0;
    onChange?.(q, visible);
  };

  input.addEventListener("input", apply);
  document.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
    if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      input.focus();
    }
    if (event.key === "Escape" && target === input) {
      input.value = "";
      apply();
      input.blur();
    }
  });
  return input;
}

export function initContact(): void {
  const form = document.getElementById("contact-form") as HTMLFormElement | null;
  const status = document.getElementById("contact-status");
  const submit = document.getElementById("contact-submit") as HTMLButtonElement | null;
  if (!form || !status) return;

  const show = (message: string, kind: "ok" | "error"): void => {
    status.textContent = message;
    status.dataset.kind = kind;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (!name || !email || !message) return show("Completá nombre, email y mensaje.", "error");
    if (message.length < 10) return show("El mensaje es muy cortito, contame un poco más.", "error");

    submit?.setAttribute("disabled", "");
    show("Enviando…", "ok");
    try {
      const res = await fetch("/contact.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website: String(data.get("website") ?? "") }),
      });
      const payload = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      if (!res.ok) return show(payload?.error ?? "No se pudo enviar. Probá de nuevo.", "error");
      show(payload?.message ?? "¡Carta enviada! Te responderé pronto.", "ok");
      form.reset();
    } catch {
      show("Error de conexión. Revisá tu internet e intentá de nuevo.", "error");
    } finally {
      submit?.removeAttribute("disabled");
    }
  });
}

/** Marca con `aria-current` el enlace del índice cuya sección está a la vista. */
export function initScrollSpy(navSelector: string, rootMargin = "-35% 0px -60% 0px"): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(`${navSelector} a[href^="#"]`));
  if (links.length === 0 || !("IntersectionObserver" in window)) return;
  const byId = new Map(links.map((a) => [a.getAttribute("href")!.slice(1), a]));
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const a of links) a.removeAttribute("aria-current");
        byId.get(entry.target.id)?.setAttribute("aria-current", "true");
      }
    },
    { rootMargin },
  );
  for (const id of byId.keys()) {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  }
}

/** Selector flotante para saltar entre estilos (solo en esta rama de exploración). */
export function initStyleSwitcher(): void {
  if (document.querySelector(".style-switch")) return;
  const here = location.pathname.replace(/index\.html$/, "");
  const el = document.createElement("details");
  el.className = "style-switch";
  el.innerHTML = `
    <summary aria-label="Cambiar estilo">${renderIcon("palette")}</summary>
    <nav aria-label="Estilos">
      ${STYLES.map(
        (s) => `<a href="${s.href}"${s.href === here ? ' aria-current="page"' : ""}>${escapeHtml(s.name)}</a>`,
      ).join("")}
    </nav>`;
  document.body.append(el);
  document.addEventListener("click", (event) => {
    if (el.open && !el.contains(event.target as Node)) el.open = false;
  });

  const css = document.createElement("style");
  css.textContent = `
    .style-switch { position: fixed; top: max(10px, env(safe-area-inset-top)); right: 10px; z-index: 9999; font: 600 14px/1 system-ui, sans-serif; }
    .style-switch summary { list-style: none; width: 38px; height: 38px; display: grid; place-items: center; cursor: pointer;
      border-radius: 999px; background: #111; color: #fff; box-shadow: 0 4px 14px rgba(0,0,0,.25); }
    .style-switch summary::-webkit-details-marker { display: none; }
    .style-switch summary svg { width: 18px; height: 18px; }
    .style-switch nav { position: absolute; right: 0; top: 46px; display: grid; min-width: 150px; padding: 6px;
      background: #111; border-radius: 14px; box-shadow: 0 12px 30px rgba(0,0,0,.3); }
    .style-switch a { color: #fff; text-decoration: none; padding: 10px 12px; border-radius: 9px; }
    .style-switch a:hover { background: #333; }
    .style-switch a[aria-current] { background: #fff; color: #111; }
  `;
  document.head.append(css);
}
