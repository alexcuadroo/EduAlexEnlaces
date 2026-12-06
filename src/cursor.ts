const CONTENT_SELECTOR =
  ".topbar, .toolbar, .search, .categories, .link-card, .empty, .count, .error, .skip-link, .contact-overlay, .contact-modal, .contact-fab, .contact-form";

export function initCustomCursor(): void {
  const cursor = document.getElementById("cursor-dot");
  if (!cursor) return;

  const finePointer = window.matchMedia("(pointer: fine)");
  let x = -100;
  let y = -100;
  let visible = false;
  let raf = 0;

  const hide = (): void => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!visible) return;
    visible = false;
    cursor.classList.remove("is-visible", "is-down");
    document.body.classList.remove("cursor-dot-on");
  };

  const refresh = (): void => {
    if (!finePointer.matches || x < 0 || y < 0) {
      hide();
      return;
    }

    // Modal de contacto abierto: siempre cursor normal.
    const contactOpen = document.getElementById("contact-overlay");
    if (contactOpen && !contactOpen.hidden) {
      hide();
      return;
    }

    const target = document.elementFromPoint(x, y);
    const overBackground = target !== null && !target.closest(CONTENT_SELECTOR);

    cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;

    if (overBackground) {
      if (!visible) {
        visible = true;
        cursor.classList.add("is-visible");
        document.body.classList.add("cursor-dot-on");
      }
    } else {
      hide();
    }
  };

  const scheduleRefresh = (): void => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      refresh();
    });
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    x = event.clientX;
    y = event.clientY;
    scheduleRefresh();
  };

  const handlePointerUp = (): void => {
    cursor.classList.remove("is-down");
  };

  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener(
    "pointerdown",
    () => {
      if (visible) cursor.classList.add("is-down");
    },
    { passive: true },
  );
  window.addEventListener("pointerup", handlePointerUp, { passive: true });
  window.addEventListener("pointercancel", handlePointerUp, { passive: true });
  window.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) hide();
  }, { passive: true });
  window.addEventListener("scroll", scheduleRefresh, { passive: true });
  window.addEventListener("resize", scheduleRefresh);
  window.addEventListener("blur", hide);
  finePointer.addEventListener("change", () => {
    if (!finePointer.matches) hide();
  });

  // El modal se abre/cierra sin mover el mouse: ocultar el dot de inmediato.
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-contact-open], [data-contact-close], .contact-overlay")) {
      hide();
    }
  });
  const overlay = document.getElementById("contact-overlay");
  if (overlay && "MutationObserver" in window) {
    new MutationObserver(hide).observe(overlay, {
      attributes: true,
      attributeFilter: ["hidden", "class"],
    });
  }
}
