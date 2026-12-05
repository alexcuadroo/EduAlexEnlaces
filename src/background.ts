const INK = "27, 27, 24";
const BLUE = "36, 93, 151";
const PAPER = "#eef6ff";
const YELLOW = "#f6dc60";
const TAU = Math.PI * 2;
const PING_MS = 950;
const LENS_ZOOM = 1.8;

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
  let spin = 0;

  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
  let pings: Ping[] = [];

  const lensRadius = (): number => (width < 640 ? 104 : 136);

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

  const drawLens = (): void => {
    if (focus < 0.01 || pointer.x < -1000) return;

    const radius = lensRadius() * (0.84 + 0.16 * focus);
    const cx = pointer.x;
    const cy = pointer.y;

    ctx.save();
    ctx.globalAlpha = clamp(focus, 0, 1);

    // Hard offset shadow, like a sticker lifted off the paper.
    ctx.fillStyle = `rgba(${INK}, 0.9)`;
    ctx.beginPath();
    ctx.arc(cx + 6, cy + 6, radius, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.clip();

    ctx.fillStyle = PAPER;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    const shade = ctx.createRadialGradient(
      cx,
      cy,
      radius * 0.12,
      cx,
      cy,
      radius,
    );
    shade.addColorStop(0, "rgba(175, 202, 232, 0)");
    shade.addColorStop(0.82, "rgba(175, 202, 232, 0.14)");
    shade.addColorStop(1, "rgba(36, 93, 151, 0.3)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Magnified grid: world lines are projected from the pointer's position.
    const kMinX = Math.floor((cx - radius / LENS_ZOOM) / spacing);
    const kMaxX = Math.ceil((cx + radius / LENS_ZOOM) / spacing);

    for (let k = kMinX; k <= kMaxX; k++) {
      const x = cx + (k * spacing - cx) * LENS_ZOOM;
      if (x < cx - radius || x > cx + radius) continue;

      const major = k % 5 === 0;
      ctx.strokeStyle = `rgba(${BLUE}, ${major ? 0.66 : 0.38})`;
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, cy - radius);
      ctx.lineTo(x, cy + radius);
      ctx.stroke();
    }

    const kMinY = Math.floor((cy - radius / LENS_ZOOM) / spacing);
    const kMaxY = Math.ceil((cy + radius / LENS_ZOOM) / spacing);

    for (let k = kMinY; k <= kMaxY; k++) {
      const y = cy + (k * spacing - cy) * LENS_ZOOM;
      if (y < cy - radius || y > cy + radius) continue;

      const major = k % 5 === 0;
      ctx.strokeStyle = `rgba(${BLUE}, ${major ? 0.66 : 0.38})`;
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(cx - radius, y);
      ctx.lineTo(cx + radius, y);
      ctx.stroke();
    }

    // Dots on every intersection, like a printed drafting sheet.
    ctx.fillStyle = `rgba(${BLUE}, 0.6)`;
    for (let kx = kMinX; kx <= kMaxX; kx++) {
      const x = cx + (kx * spacing - cx) * LENS_ZOOM;
      if (x < cx - radius || x > cx + radius) continue;

      for (let ky = kMinY; ky <= kMaxY; ky++) {
        const y = cy + (ky * spacing - cy) * LENS_ZOOM;
        if (y < cy - radius || y > cy + radius) continue;

        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, TAU);
        ctx.fill();
      }
    }

    // Compass bezel: ticks turn as the lens travels.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.strokeStyle = `rgba(${INK}, 0.55)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();

    const tickRadius = radius - 10;
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * TAU;
      const length = i % 6 === 0 ? 9 : 4;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.moveTo(cos * tickRadius, sin * tickRadius);
      ctx.lineTo(cos * (tickRadius - length), sin * (tickRadius - length));
    }
    ctx.stroke();
    ctx.restore();

    // Coordinate plate, in the mono face of the house.
    const label = `${Math.round(cx).toString().padStart(4, "0")} · ${Math.round(cy)
      .toString()
      .padStart(4, "0")}`;
    ctx.font = '700 10px "Space Mono", ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const labelWidth = ctx.measureText(label).width;
    const labelY = cy + radius - 17;

    ctx.fillStyle = "rgba(234, 244, 255, 0.96)";
    ctx.fillRect(cx - labelWidth / 2 - 5, labelY - 9, labelWidth + 10, 18);
    ctx.strokeStyle = `rgba(${INK}, 0.32)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - labelWidth / 2 - 5, labelY - 9, labelWidth + 10, 18);
    ctx.fillStyle = `rgba(${INK}, 0.72)`;
    ctx.fillText(label, cx, labelY + 0.5);

    ctx.restore();

    ctx.strokeStyle = `rgb(${INK})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${INK}, 0.26)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 4.5, 0, TAU);
    ctx.stroke();

    const northX = cx;
    const northY = cy - radius;
    ctx.beginPath();
    ctx.arc(northX, northY, 4.5, 0, TAU);
    ctx.fillStyle = YELLOW;
    ctx.fill();
    ctx.strokeStyle = `rgb(${INK})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx + radius * 0.71, cy - radius * 0.71);
    ctx.rotate(-0.1);
    ctx.fillStyle = YELLOW;
    ctx.strokeStyle = `rgb(${INK})`;
    ctx.lineWidth = 2;
    ctx.fillRect(-20, -11, 40, 22);
    ctx.strokeRect(-20, -11, 40, 22);
    ctx.fillStyle = `rgb(${INK})`;
    ctx.font = '700 10px "Space Mono", ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("×1.8", 0, 1);
    ctx.restore();

    ctx.restore();
  };

  const drawPings = (now: number): void => {
    for (const ping of pings) {
      const age = (now - ping.start) / PING_MS;
      if (age >= 1) continue;

      const eased = 1 - Math.pow(1 - age, 2);
      const radius = 14 + eased * 168;
      const alpha = (1 - age) * 0.55;

      ctx.save();
      ctx.translate(ping.x, ping.y);

      ctx.strokeStyle = `rgba(${INK}, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 9]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = `rgba(${INK}, ${alpha * 0.8})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const angle = age * 0.9 + (i / 20) * TAU;
        const length = i % 5 === 0 ? 7 : 3;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        ctx.moveTo(cos * (radius + 4), sin * (radius + 4));
        ctx.lineTo(cos * (radius + 4 + length), sin * (radius + 4 + length));
      }
      ctx.stroke();

      ctx.restore();
    }
  };

  const draw = (now: number): void => {
    if (reduced || (focus < 0.01 && pings.length === 0)) {
      blitStaticGrid();
      return;
    }

    blitStaticGrid();
    drawLens();
    drawPings(now);
  };

  const frame = (now: number): void => {
    raf = 0;
    const delta = lastFrame ? clamp(now - lastFrame, 1, 48) : 16;
    lastFrame = now;

    const previousX = pointer.x;
    const previousY = pointer.y;

    const ease = 1 - Math.pow(0.8, delta / 16.67);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    focus += (targetFocus - focus) * clamp(delta / 105, 0.02, 0.4);
    spin = (spin + Math.hypot(pointer.x - previousX, pointer.y - previousY) * 0.0045) % TAU;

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
