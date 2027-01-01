/**
 * El tren de la línea: viaja por la vía hasta la estación señalada con el mouse, el
 * teclado o el dedo. En vertical también acompaña el scroll.
 */
const SVG_NS = "http://www.w3.org/2000/svg";
const CAR_GAP = 3;
const STIFFNESS = 6.5; // resorte crítico: más alto, más rápido llega

interface Route {
  path: SVGPathElement;
  /** Distancia sobre la vía donde frena la trompa del tren en cada estación. */
  stops: number[];
  carLength: number;
  cars: SVGGElement[];
}

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  return el;
}

/** Un vagón centrado en el origen y mirando a la derecha. */
function makeCar(length: number, isFront: boolean): SVGGElement {
  const car = svgEl("g", {});
  car.append(svgEl("rect", { class: "car", x: -length / 2, y: -12, width: length, height: 24, rx: 7 }));
  const windows = isFront ? length - 17 : length - 12;
  car.append(svgEl("rect", { class: "car-window", x: -length / 2 + 6, y: -5, width: windows, height: 10, rx: 3 }));
  if (isFront) {
    for (const y of [-6, 6]) car.append(svgEl("circle", { class: "car-light", cx: length / 2 - 5, cy: y, r: 2 }));
  }
  return car;
}

/** Distancia sobre la vía de la coordenada `value`; la vía siempre avanza en ese eje. */
function distanceAt(path: SVGPathElement, axis: "x" | "y", value: number): number {
  let low = 0;
  let high = path.getTotalLength();
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (path.getPointAtLength(mid)[axis] < value) low = mid;
    else high = mid;
  }
  return high;
}

export function initTrain(onArrive: (name: string) => void): void {
  const map = document.querySelector<HTMLElement>(".map");
  const track = map?.querySelector<SVGSVGElement>(".track");
  const trackPath = track?.querySelector("path");
  const layer = map?.querySelector<SVGSVGElement>(".train");
  const stations = Array.from(map?.querySelectorAll<HTMLAnchorElement>("[data-station]") ?? []);
  if (!map || !track || !trackPath || !layer || stations.length === 0) return;

  const wide = matchMedia("(min-width: 1040px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let route: Route;
  let here = 0;
  let position = 0;
  let speed = 0;
  let frame = 0;
  let last = 0;

  const buildRoute = (): Route => {
    const box = map.getBoundingClientRect();
    const stops = stations.map((a) => {
      const r = a.querySelector(".stop")!.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, radius: r.height / 2 };
    });
    let path: SVGPathElement;
    let scale = 1;
    if (wide.matches) {
      const view = track.viewBox.baseVal;
      layer.setAttribute("viewBox", `0 0 ${view.width} ${view.height}`);
      scale = view.width / box.width;
      path = trackPath;
    } else {
      layer.removeAttribute("viewBox");
      path = svgEl("path", { d: `M${stops[0].x} -200V${stops[stops.length - 1].y}` });
    }
    const carLength = wide.matches ? 32 : 28;
    const cars = Array.from({ length: wide.matches ? 3 : 1 }, (_, i) => makeCar(carLength, i === 0));
    layer.replaceChildren(...cars);
    return {
      path,
      carLength,
      cars,
      stops: stops.map((s) => distanceAt(path, wide.matches ? "x" : "y", (wide.matches ? s.x : s.y) * scale) - (s.radius + 4) * scale),
    };
  };

  const draw = (): void => {
    route.cars.forEach((car, i) => {
      const front = position - i * (route.carLength + CAR_GAP);
      const a = route.path.getPointAtLength(Math.max(0, front - route.carLength));
      const b = route.path.getPointAtLength(Math.max(0, front));
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      car.setAttribute("transform", `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${angle})`);
    });
  };

  const step = (now: number): void => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const rest = route.stops[here] - position;
    speed += (STIFFNESS * STIFFNESS * rest - 2 * STIFFNESS * speed) * dt;
    position += speed * dt;
    const arrived = Math.abs(rest) < 0.3 && Math.abs(speed) < 2;
    if (arrived) {
      position = route.stops[here];
      speed = 0;
    }
    draw();
    frame = arrived ? 0 : requestAnimationFrame(step);
  };

  const run = (): void => {
    if (reduced.matches) {
      position = route.stops[here];
      draw();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  };

  const goTo = (index: number): void => {
    if (index === here) return;
    stations[here].classList.remove("is-here");
    here = index;
    stations[here].classList.add("is-here");
    onArrive(stations[here].dataset.station ?? "");
    run();
  };

  stations.forEach((station, i) => {
    for (const type of ["pointerenter", "pointerdown", "focus"]) station.addEventListener(type, () => goTo(i));
  });

  addEventListener(
    "scroll",
    () => {
      const room = document.documentElement.scrollHeight - innerHeight;
      if (wide.matches || room < 40) return;
      const progress = Math.min(1, Math.max(0, scrollY / room));
      goTo(Math.round(progress * (stations.length - 1)));
    },
    { passive: true },
  );

  route = buildRoute();
  position = Math.max(0, route.stops[0] - (wide.matches ? 900 : 120)); // entra desde fuera
  run();

  // Al cambiar el tamaño (o al cargar la fuente) se mide de nuevo y el tren queda en su estación.
  let measured = `${map.offsetWidth}x${map.offsetHeight}`;
  new ResizeObserver(() => {
    const size = `${map.offsetWidth}x${map.offsetHeight}`;
    if (size === measured) return;
    measured = size;
    route = buildRoute();
    position = route.stops[here];
    speed = 0;
    draw();
  }).observe(map);
}
