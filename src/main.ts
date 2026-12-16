import "@fontsource-variable/archivo";
import { escapeHtml, normalize, renderPage, type LinksData } from "./render";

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
}

init();
