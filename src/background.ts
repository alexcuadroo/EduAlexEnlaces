const INK = "27, 27, 24";

interface Ripple {
  x: number;
  y: number;
  start: number;
}

type OffsetFn = (x: number, y: number) => [number, number];
type Bounds = { x: number; y: number; radius: number };

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function initGridBackground(): void {
  const canvas = document.getElementById("grid-canvas") as HTMLCanvasElement | null;
  const ctx = canvas?.getContext("2d");
  const staticCanvas = document.createElement("canvas");
  const staticCtx = staticCanvas.getContext("2d");
  if (!canvas || !ctx || !staticCtx) return;

  const glow = document.querySelector<HTMLElement>(".backdrop-glow");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = motionQuery.matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let spacing = 28;
  let raf = 0;
  let lastFrame = 0;
  let focus = 0;
  let targetFocus = 0;

  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
  let ripples: Ripple[] = [];

  const warpRadius = (): number => (width < 640 ? 150 : 215);
  const noOffset: OffsetFn = () => [0, 0];
  const warpOffset = (now: number): OffsetFn => (x, y) => warp(x, y, now);

  const measure = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;
    const areaCap = Math.sqrt(9_000_000 / Math.max(1, width * height));
    dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, areaCap));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    staticCanvas.width = canvas.width;
    staticCanvas.height = canvas.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    spacing = width < 640 ? 24 : width < 1200 ? 26 : 28;
    drawStaticGrid();
  };

  const warp = (x: number, y: number, now: number): [number, number] => {
    let ox = 0;
    let oy = 0;

    if (focus > 0.001) {
      const radius = warpRadius();
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const distance = Math.hypot(dx, dy);

      if (distance < radius && distance > 0.5) {
        const falloff = Math.sin((distance / radius) * Math.PI);
        const push = 24 * falloff * focus;
        ox += (dx / distance) * push;
        oy += (dy / distance) * push;

        const swirl =
          Math.sin((x + y) * 0.018 + now * 0.0014) *
          2.4 *
          (1 - distance / radius) *
          focus;
        ox += (-dy / distance) * swirl;
        oy += (dx / distance) * swirl;
      }
    }

    for (const ripple of ripples) {
      const age = (now - ripple.start) / 1000;
      if (age > 1.5) continue;

      const dx = x - ripple.x;
      const dy = y - ripple.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.5) continue;

      const ring = age * 540;
      const band = (distance - ring) / 72;
      const strength =
        15 * Math.exp(-band * band) * Math.pow(1 - age / 1.5, 2);

      if (Math.abs(strength) > 0.05) {
        ox += (dx / distance) * strength;
        oy += (dy / distance) * strength;
      }
    }

    return [ox, oy];
  };

  const strokeGrid = (
    target: CanvasRenderingContext2D,
    step: number,
    alpha: number,
    offset: OffsetFn,
    bounds?: Bounds,
  ): void => {
    const sample = 18;
    const xMin = bounds ? bounds.x - bounds.radius - step : -step;
    const xMax = bounds ? bounds.x + bounds.radius + step : width + step;
    const yMin = bounds ? bounds.y - bounds.radius - step : -step;
    const yMax = bounds ? bounds.y + bounds.radius + step : height + step;

    target.strokeStyle = `rgba(${INK}, ${alpha})`;
    target.beginPath();

    const startX = Math.floor(xMin / step) * step;
    for (let x = startX; x <= xMax; x += step) {
      let first = true;
      for (let y = yMin; y <= yMax; y += sample) {
        const [ox, oy] = offset(x, y);
        if (first) {
          target.moveTo(x + ox, y + oy);
          first = false;
        } else {
          target.lineTo(x + ox, y + oy);
        }
      }
    }

    const startY = Math.floor(yMin / step) * step;
    for (let y = startY; y <= yMax; y += step) {
      let first = true;
      for (let x = xMin; x <= xMax; x += sample) {
        const [ox, oy] = offset(x, y);
        if (first) {
          target.moveTo(x + ox, y + oy);
          first = false;
        } else {
          target.lineTo(x + ox, y + oy);
        }
      }
    }

    target.stroke();
  };

  const drawStaticGrid = (): void => {
    staticCtx.clearRect(0, 0, width, height);
    strokeGrid(staticCtx, spacing, 0.068, noOffset);
    strokeGrid(staticCtx, spacing * 5, 0.052, noOffset);
  };

  const blitStaticGrid = (): void => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(staticCanvas, 0, 0, width, height);
  };

  const drawHotSpot = (now: number): void => {
    if (focus < 0.01) return;

    const radius = warpRadius();
    const offset = warpOffset(now);

    ctx.save();
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, radius * 1.02, 0, Math.PI * 2);
    ctx.clip();
    strokeGrid(ctx, spacing, 0.15 * focus, offset, {
      x: pointer.x,
      y: pointer.y,
      radius,
    });
    ctx.restore();

    const startX = Math.ceil((pointer.x - radius) / spacing) * spacing;
    const startY = Math.ceil((pointer.y - radius) / spacing) * spacing;

    for (let x = startX; x <= pointer.x + radius; x += spacing) {
      for (let y = startY; y <= pointer.y + radius; y += spacing) {
        const distance = Math.hypot(x - pointer.x, y - pointer.y);
        if (distance > radius) continue;

        const [ox, oy] = offset(x, y);
        const strength = (1 - distance / radius) * focus;

        ctx.beginPath();
        ctx.arc(x + ox, y + oy, 1 + strength * 1.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${INK}, ${0.08 + strength * 0.24})`;
        ctx.fill();
      }
    }
  };

  const draw = (now: number): void => {
    if (reduced || (focus < 0.01 && ripples.length === 0)) {
      blitStaticGrid();
      return;
    }

    // Ripples deform the grid beyond the pointer radius. Keep the full redraw
    // for those short bursts (tap feedback) and use the local patch otherwise.
    if (ripples.length > 0) {
      ctx.clearRect(0, 0, width, height);
      const offset = warpOffset(now);
      strokeGrid(ctx, spacing, 0.068, offset);
      strokeGrid(ctx, spacing * 5, 0.052, offset);
      drawHotSpot(now);
      return;
    }

    blitStaticGrid();

    const radius = warpRadius() + 2;
    const offset = warpOffset(now);

    ctx.save();
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.clearRect(
      pointer.x - radius,
      pointer.y - radius,
      radius * 2,
      radius * 2,
    );
    strokeGrid(ctx, spacing, 0.068, offset, {
      x: pointer.x,
      y: pointer.y,
      radius,
    });
    strokeGrid(ctx, spacing * 5, 0.052, offset, {
      x: pointer.x,
      y: pointer.y,
      radius,
    });
    ctx.restore();

    drawHotSpot(now);
  };

  const frame = (now: number): void => {
    raf = 0;
    const delta = lastFrame ? clamp(now - lastFrame, 1, 48) : 16;
    lastFrame = now;

    const ease = 1 - Math.pow(0.8, delta / 16.67);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    focus += (targetFocus - focus) * clamp(delta / 105, 0.02, 0.4);

    if (ripples.length > 0) {
      ripples = ripples.filter((ripple) => now - ripple.start < 1500);
    }

    draw(now);

    if (glow) {
      glow.style.transform = `translate3d(${pointer.x.toFixed(1)}px, ${pointer.y.toFixed(1)}px, 0)`;
    }

    const settling =
      Math.abs(pointer.tx - pointer.x) > 0.2 ||
      Math.abs(pointer.ty - pointer.y) > 0.2 ||
      Math.abs(targetFocus - focus) > 0.004 ||
      ripples.length > 0;

    if (settling) {
      raf = requestAnimationFrame(frame);
    } else {
      lastFrame = 0;
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
      focus = targetFocus;
    }
  };

  const requestFrame = (): void => {
    if (!raf && !reduced && !document.hidden) {
      raf = requestAnimationFrame(frame);
    }
  };

  const engage = (event: PointerEvent): void => {
    pointer.tx = event.clientX;
    pointer.ty = event.clientY;

    if (pointer.x < -1000) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }

    targetFocus = 1;
    document.body.classList.add("pointer-active");
    requestFrame();
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (reduced || event.pointerType === "touch") return;
    engage(event);
  };

  const handlePointerDown = (event: PointerEvent): void => {
    if (reduced || event.button > 0) return;

    if (event.pointerType === "touch") {
      targetFocus = 0;
      document.body.classList.remove("pointer-active");
    } else {
      engage(event);
    }

    ripples.push({ x: event.clientX, y: event.clientY, start: performance.now() });
    if (ripples.length > 4) ripples.shift();
    requestFrame();
  };

  const leave = (): void => {
    targetFocus = 0;
    document.body.classList.remove("pointer-active");
    requestFrame();
  };

  const handlePointerOut = (event: PointerEvent): void => {
    if (!event.relatedTarget) leave();
  };

  const handleVisibility = (): void => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
    } else if (!reduced) {
      draw(performance.now());
      requestFrame();
    }
  };

  const handleReducedMotion = (): void => {
    reduced = motionQuery.matches;

    if (reduced) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
      focus = 0;
      targetFocus = 0;
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.tx = -9999;
      pointer.ty = -9999;
      ripples = [];
      document.body.classList.remove("pointer-active");
      draw(performance.now());
    } else {
      draw(performance.now());
    }
  };

  measure();
  draw(performance.now());

  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("pointerdown", handlePointerDown, { passive: true });
  window.addEventListener("pointerout", handlePointerOut, { passive: true });
  window.addEventListener("blur", leave);
  window.addEventListener("resize", () => {
    measure();
    draw(performance.now());
    requestFrame();
  });
  document.addEventListener("visibilitychange", handleVisibility);
  motionQuery.addEventListener("change", handleReducedMotion);
}
