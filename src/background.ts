const INK = "27, 27, 24";
const TAU = Math.PI * 2;
const PING_MS = 950;

interface Ping {
  x: number;
  y: number;
  start: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function initGridBackground(): void {
  const canvas = document.getElementById("grid-canvas") as HTMLCanvasElement | null;
  const ctx = canvas?.getContext("2d");
  const staticCanvas = document.createElement("canvas");
  const staticCtx = staticCanvas.getContext("2d");
  if (!canvas || !ctx || !staticCtx) return;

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
  let pings: Ping[] = [];

  const glowRadius = (): number => (width < 640 ? 190 : 270);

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

  const strokeGrid = (
    target: CanvasRenderingContext2D,
    step: number,
    alpha: number,
  ): void => {
    target.strokeStyle = `rgba(${INK}, ${alpha})`;
    target.beginPath();

    for (let x = -step; x <= width + step; x += step) {
      target.moveTo(x, -step);
      target.lineTo(x, height + step);
    }

    for (let y = -step; y <= height + step; y += step) {
      target.moveTo(-step, y);
      target.lineTo(width + step, y);
    }

    target.stroke();
  };

  const drawStaticGrid = (): void => {
    staticCtx.clearRect(0, 0, width, height);
    strokeGrid(staticCtx, spacing, 0.068);
    strokeGrid(staticCtx, spacing * 5, 0.052);
  };

  const blitStaticGrid = (): void => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(staticCanvas, 0, 0, width, height);
  };

  const drawGlow = (): void => {
    if (focus < 0.01 || pointer.x < -1000) return;

    const radius = glowRadius() * (0.92 + 0.08 * focus);
    const cx = pointer.x;
    const cy = pointer.y;

    ctx.save();
    ctx.globalAlpha = clamp(focus, 0, 1);

    // A soft pool of paper light: the grid fades out under the pointer.
    const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    light.addColorStop(0, "rgba(255, 253, 247, 0.86)");
    light.addColorStop(0.5, "rgba(255, 253, 247, 0.5)");
    light.addColorStop(0.82, "rgba(255, 253, 247, 0.15)");
    light.addColorStop(1, "rgba(255, 253, 247, 0)");
    ctx.fillStyle = light;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // A whisper of blue at the edge, like a graphite sheen.
    const sheen = ctx.createRadialGradient(
      cx,
      cy,
      radius * 0.55,
      cx,
      cy,
      radius,
    );
    sheen.addColorStop(0, "rgba(175, 202, 232, 0)");
    sheen.addColorStop(0.82, "rgba(175, 202, 232, 0.09)");
    sheen.addColorStop(1, "rgba(175, 202, 232, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    ctx.restore();
  };

  const drawPings = (now: number): void => {
    for (const ping of pings) {
      const age = (now - ping.start) / PING_MS;
      if (age >= 1) continue;

      const eased = 1 - Math.pow(1 - age, 2);
      const radius = 10 + eased * 78;
      const alpha = (1 - age) * 0.22;

      ctx.save();
      ctx.translate(ping.x, ping.y);

      ctx.strokeStyle = `rgba(${INK}, ${alpha})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.stroke();

      ctx.fillStyle = `rgba(${INK}, ${0.16 * (1 - age)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, TAU);
      ctx.fill();

      ctx.restore();
    }
  };

  const draw = (now: number): void => {
    if (reduced || (focus < 0.01 && pings.length === 0)) {
      blitStaticGrid();
      return;
    }

    blitStaticGrid();
    drawGlow();
    drawPings(now);
  };

  const frame = (now: number): void => {
    raf = 0;
    const delta = lastFrame ? clamp(now - lastFrame, 1, 48) : 16;
    lastFrame = now;

    const ease = 1 - Math.pow(0.8, delta / 16.67);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    focus += (targetFocus - focus) * clamp(delta / 105, 0.02, 0.4);

    if (pings.length > 0) {
      pings = pings.filter((ping) => now - ping.start < PING_MS);
    }

    draw(now);

    const settling =
      Math.abs(pointer.tx - pointer.x) > 0.2 ||
      Math.abs(pointer.ty - pointer.y) > 0.2 ||
      Math.abs(targetFocus - focus) > 0.004 ||
      pings.length > 0;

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
    } else {
      engage(event);
    }

    pings.push({ x: event.clientX, y: event.clientY, start: performance.now() });
    if (pings.length > 4) pings.shift();
    requestFrame();
  };

  const leave = (): void => {
    targetFocus = 0;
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
      pings = [];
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
