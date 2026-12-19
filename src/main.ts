import "@fontsource-variable/archivo";
import { escapeHtml, normalize, renderPage, type LinksData } from "./render";
import { initStyleSwitcher } from "./shared/client";

async function loadLinks(): Promise<LinksData> {
  const res = await fetch("/links.json");
  if (!res.ok) throw new Error("Error al cargar links.json");
  return res.json();
}

function initSearch(): void {
  const input = document.getElementById("q") as HTMLInputElement | null;
  const empty = document.getElementById("empty");
  if (!input) return;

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
}

function initContact(): void {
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
      const res = await fetch("contact.php", {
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

async function init(): Promise<void> {
  const app = document.getElementById("app");
  if (!app) return;

  // En build la página viene pre-renderizada; en dev se arma desde links.json.
  if (!app.querySelector(".mast")) {
    try {
      app.innerHTML = renderPage(await loadLinks());
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      app.innerHTML = `<div class="error">Error al cargar los enlaces: ${escapeHtml(message)}</div>`;
      return;
    }
  }

  const now = new Date();
  const today = document.querySelector<HTMLElement>("[data-today]");
  if (today) {
    today.textContent = now.toLocaleDateString("es-UY", { day: "numeric", month: "long", year: "numeric" });
  }
  const year = document.querySelector<HTMLElement>(".year-badge");
  if (year) year.textContent = String(now.getFullYear());

  initSearch();
  initContact();
  initStyleSwitcher();

  const title = document.getElementById("site-title");
  title?.addEventListener("click", () => {
    title.classList.remove("is-waving");
    void title.offsetWidth; // reinicia la animación
    title.classList.add("is-waving");
  });
  title?.addEventListener("animationend", (event) => {
    if (event.animationName === "ch-wave" && (event.target as HTMLElement).matches(".ch:last-child")) {
      title.classList.remove("is-waving");
    }
  });
}

init();
