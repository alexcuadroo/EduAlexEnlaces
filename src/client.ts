import { escapeHtml, type LinksData } from "./render";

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
