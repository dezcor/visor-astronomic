"use strict";

const byId = (id) => document.getElementById(id);
const photos = window.skyPhotos;
const dialog = byId("viewer-dialog");
const viewer = byId("viewer");
const stage = byId("stage");
const scene = byId("scene");
const image = byId("photo");
const marksLayer = byId("marks");
const gallery = byId("gallery");
const pointList = byId("point-list");
const expand = byId("expand");
const message = byId("stage-message");
const zoomIn = byId("zoom-in");
const zoomOut = byId("zoom-out");
const fit = byId("fit");
const closeButton = byId("close-viewer");
const pointsToggle = byId("points-toggle");
const pointsPanel = byId("viewer-points");
const showAllPoints = byId("show-all-points");
const previous = byId("previous");
const next = byId("next");
const heroSky = byId("hero-sky");
const heroPhoto = byId("hero-photo");
const heroMarks = byId("hero-marks");
const heroText = byId("hero-text");
const timeline = byId("timeline");
const tlScroll = byId("tl-scroll");
const tlTrack = byId("tl-track");
const tlPrevious = byId("tl-previous");
const tlNext = byId("tl-next");
const viewButtons = document.querySelectorAll(".view-switch button");

const maxZoom = 14;
const motionDuration = 480;
// Todas las tomas miden 3000 × 4000 px; las coordenadas de los puntos están en esa escala.
const fullSize = { w: 3000, h: 4000 };
const featuredId = "20261102_213512";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pointers = new Map();
let motion = null;
let isClosing = false;
const kinds = {
  galactic: { label: "Plano galáctico", color: "#e0b5f6" },
  dso: { label: "Cúmulos y galaxias", color: "#f4c78e" },
  planet: { label: "Planetas", color: "#e2b8fa" },
  star: { label: "Estrellas", color: "#9cdaea" },
  pattern: { label: "Patrones del cielo", color: "#9cdaea" },
};
// Orden de importancia: decide qué etiquetas se muestran primero y cuáles se resumen.
const kindOrder = ["galactic", "planet", "dso", "pattern", "star"];

// Artículo de Wikipedia en español de cada objeto, para «Saber más».
const moreInfo = {
  "Vía Láctea": "V%C3%ADa_L%C3%A1ctea",
  "Triángulo de Verano": "Tri%C3%A1ngulo_de_verano",
  "W de Casiopea": "Casiopea_%28constelaci%C3%B3n%29",
  "Urano": "Urano_%28planeta%29",
  "Saturno": "Saturno_%28planeta%29",
  "Vega": "Vega_%28estrella%29",
  "Deneb": "Deneb",
  "Altair": "Alta%C3%ADr",
  "Sadr": "Sadr",
  "Albireo": "Albireo",
  "Enif": "Enif",
  "Fawaris": "Delta_Cygni",
  "Tarazed": "Tarazed",
  "Aljanah": "Giennah",
  "Sheliak": "Beta_Lyrae",
  "Sulafat": "Gamma_Lyrae",
  "Matar": "Matar_%28estrella%29",
  "Okab": "Zeta_Aquilae",
  "Caph": "Caph",
  "Schedar": "Schedar",
  "γ Cas": "Gamma_Cassiopeiae",
  "Ruchbah": "Ksora",
  "Mirfak": "Mirfak",
  "Algol": "Algol",
  "Polaris": "Estrella_polar",
  "Mirach": "Mirach",
  "Almach": "Alamak",
  "Hamal": "Hamal",
  "Sheratan": "Sheratan",
  "Almaaz": "Almaaz",
  "Errai": "Errai",
  "Alfirk": "Alfirk",
  "Capella": "Capella",
  "Aldebarán": "Aldebar%C3%A1n",
  "Menkar": "Menkar",
  "Hassaleh": "Hassaleh",
  "Cursa": "Cursa",
  "Zaurak": "Zaurak",
  "Haedus": "Eta_Aurigae",
  "Tabit": "Tabit",
  "Alderamin": "Alderamin",
  "Alpheratz": "Alpheratz",
  "Scheat": "Scheat",
  "Markab": "Markab",
  "M15": "C%C3%BAmulo_globular_M15",
  "M29": "C%C3%BAmulo_abierto_M29",
  "M39": "C%C3%BAmulo_abierto_M39",
  "M31": "Galaxia_de_Andr%C3%B3meda",
  "M33": "Galaxia_del_Tri%C3%A1ngulo",
  "M34": "C%C3%BAmulo_abierto_M34",
  "NGC 457": "NGC_457",
  "M103": "C%C3%BAmulo_abierto_M103",
  "NGC 752": "NGC_752",
  "NGC 1502": "NGC_1502",
  "M52": "C%C3%BAmulo_abierto_M52",
  "Segin": "%C3%89psilon_Cassiopeiae",
  "Algenib": "Gamma_Pegasi",
  "M45": "Pl%C3%A9yades_%28astronom%C3%ADa%29",
  "Gran Cuadrado de Pegaso": "Pegaso_%28constelaci%C3%B3n%29",
  "Doble Cúmulo de Perseo": "NGC_869",
};
const infoKey = (label) => label.split(" · ")[0].replace(" (tenue)", "");
const infoUrl = (point) => moreInfo[infoKey(point.label)] && "https://es.wikipedia.org/wiki/" + moreInfo[infoKey(point.label)];

// Trazos de cada figura, por nombre de estrella tal como aparece en fotos.js.
const patternLines = {
  "Triángulo de Verano": [["Altair", "Deneb", "Vega", "Altair"]],
  "W de Casiopea": [["Caph", "Schedar", "γ Cas", "Ruchbah", "Segin"]],
  "Gran Cuadrado de Pegaso": [["Alpheratz", "Scheat", "Markab", "Algenib", "Alpheratz"]],
};
const state = {
  current: 0,
  showMarks: false,
  zoom: 1,
  x: 0,
  y: 0,
  scale: 0,
  ready: false,
  point: null,
};

function make(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function byImportance(points) {
  return [...points].sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind));
}

/* ---------- Capa de marcas (SVG en coordenadas de pantalla) ---------- */

const labelFont = '"Segoe UI", system-ui, sans-serif';
const measure = document.createElement("canvas").getContext("2d");
const widths = new Map();

function textWidth(text, size, weight) {
  const key = `${weight}|${size}|${text}`;
  if (!widths.has(key)) {
    measure.font = `${weight} ${size}px ${labelFont}`;
    widths.set(key, measure.measureText(text).width);
  }
  return widths.get(key);
}

function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function figureOf(photo, point) {
  const named = new Map(photo.points.map((p) => [p.label, p]));
  return (patternLines[point.label] || [])
    .map((chain) => chain.map((name) => named.get(name)).filter(Boolean))
    .filter((chain) => chain.length > 1);
}

function markRadius(point, scale) {
  if (point.kind === "dso") return clamp(point.radius * scale, 8, 70);
  if (point.kind === "galactic") return 7;
  return 5;
}

function pathFrom(coords, map) {
  return coords.map(([x, y], i) => {
    const [sx, sy] = map(x, y);
    return `${i ? "L" : "M"}${sx.toFixed(1)} ${sy.toFixed(1)}`;
  }).join("");
}

function renderMarks(svg, photo, { map, scale, width, height, selected = null, showAll = false, avoid = [], compact = false }) {
  const figure = selected?.kind === "pattern" ? figureOf(photo, selected).flat() : [];
  const focus = new Set(selected ? [selected, ...figure] : []);
  const points = [...new Set([...(showAll ? photo.points : []), ...focus])];
  if (!points.length || !width || !height) {
    svg.innerHTML = "";
    return;
  }
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const kindClass = (p) => `type-${p.kind}${selected && !focus.has(p) ? " dim" : ""}${p === selected ? " on" : ""}`;
  const inside = (x, y, rect) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  const lines = [];
  const marks = [];
  const labels = [];
  const placed = [...avoid];
  const shown = [];

  for (const p of points) {
    if (p.kind === "galactic" && p.route?.length) {
      lines.push(`<path class="route ${kindClass(p)}" d="${pathFrom(p.route, map)}"/>`);
    }
    if (p.kind === "pattern") {
      for (const chain of figureOf(photo, p)) {
        lines.push(`<path class="figure ${kindClass(p)}" d="${pathFrom(chain.map((m) => [m.x, m.y]), map)}"/>`);
      }
    }
    const [sx, sy] = map(p.x, p.y);
    const r = markRadius(p, scale);
    const edge = p === selected ? -20 : p.kind === "pattern" ? 0 : r + 2;
    if (sx < edge || sy < edge || sx > width - edge || sy > height - edge) continue;
    if (p !== selected && avoid.some((rect) => inside(sx, sy, rect))) continue;
    shown.push({ p, sx, sy, r });
    if (p.kind !== "pattern") placed.push({ x: sx - r, y: sy - r, w: r * 2, h: r * 2 });
  }

  shown.sort((a, b) => (b.p === selected) - (a.p === selected) || kindOrder.indexOf(a.p.kind) - kindOrder.indexOf(b.p.kind));
  const baseSize = compact ? 11 : 13;
  for (const { p, sx, sy, r } of shown) {
    const cls = kindClass(p);
    const cx = sx.toFixed(1);
    const cy = sy.toFixed(1);
    if (p.kind === "galactic") {
      const d = r * 0.7;
      marks.push(`<g class="${cls}"><circle class="ring" cx="${cx}" cy="${cy}" r="${r}"/><path class="ring" d="M${(sx - d).toFixed(1)} ${(sy + d).toFixed(1)}L${(sx + d).toFixed(1)} ${(sy - d).toFixed(1)}"/></g>`);
    } else if (p.kind === "dso") {
      marks.push(`<circle class="ring ${cls}" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}"/>`);
    } else if (p.kind !== "pattern") {
      marks.push(`<g class="${cls}"><circle class="ring" cx="${cx}" cy="${cy}" r="${r}"/><circle class="core" cx="${cx}" cy="${cy}" r="1.4"/></g>`);
    }
    if (p === selected && p.kind !== "pattern") {
      marks.push(`<circle class="halo ${cls}" cx="${cx}" cy="${cy}" r="${(r + 7).toFixed(1)}"/>`);
    }

    const plain = p.kind === "pattern";
    const size = plain ? baseSize - 1 : baseSize;
    const w = textWidth(p.label, size, plain ? 400 : 600) + 10;
    const h = size + 9;
    const gap = r + (p === selected ? 11 : 5);
    const spots = plain
      ? [[sx - w / 2, sy - h / 2], [sx - w / 2, sy + 10], [sx - w / 2, sy - h - 10]]
      : [[sx + gap, sy - h / 2], [sx - gap - w, sy - h / 2], [sx - w / 2, sy - gap - h], [sx - w / 2, sy + gap]];
    const fits = ([x, y]) => x >= 4 && y >= 4 && x + w <= width - 4 && y + h <= height - 4;
    let spot = spots.find((s) => fits(s) && !placed.some((o) => overlaps({ x: s[0], y: s[1], w, h }, o)));
    if (!spot && p === selected) {
      const [x, y] = spots.find(fits) || spots[0];
      spot = [clamp(x, 4, Math.max(4, width - w - 4)), clamp(y, 4, Math.max(4, height - h - 4))];
    }
    if (!spot) continue;
    const [x, y] = spot;
    placed.push({ x, y, w, h });
    labels.push(`<g class="label ${cls}${plain ? " plain" : ""}"><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4"/><text x="${(x + 5).toFixed(1)}" y="${(y + h / 2).toFixed(1)}" dy=".35em" font-size="${size}">${escapeText(p.label)}</text></g>`);
  }
  // Las líneas no pasan por debajo de los textos que hay que esquivar (el título de la portada).
  let lineGroup = lines.join("");
  if (avoid.length && lineGroup) {
    const maskId = `${svg.id}-clear`;
    const holes = avoid.map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="12" fill="#000"/>`).join("");
    lineGroup = `<mask id="${maskId}"><rect width="${width}" height="${height}" fill="#fff"/>${holes}</mask><g mask="url(#${maskId})">${lineGroup}</g>`;
  }
  svg.innerHTML = lineGroup + marks.join("") + labels.join("");
}

/* ---------- Visor ---------- */

function fitScale(width = image.naturalWidth, height = image.naturalHeight) {
  return Math.min(stage.clientWidth / width, stage.clientHeight / height) * 0.97;
}

function drawScene() {
  const ready = state.ready && image.naturalWidth > 0 && stage.clientWidth > 0 && stage.clientHeight > 0;
  zoomIn.disabled = !ready || state.zoom >= maxZoom - 0.001;
  zoomOut.disabled = !ready || state.zoom <= 1.001;
  fit.disabled = !ready || (state.zoom === 1 && !state.point);
  byId("zoom-value").textContent = Math.round(state.zoom * 100) + " %";
  stage.classList.toggle("is-zoomed", ready && state.zoom > 1);
  if (!ready) {
    marksLayer.innerHTML = "";
    return;
  }
  const stageWidth = stage.clientWidth;
  const stageHeight = stage.clientHeight;
  const base = fitScale();
  if (state.scale && base !== state.scale) {
    state.x *= base / state.scale;
    state.y *= base / state.scale;
  }
  state.scale = base;
  const effective = base * state.zoom;
  const width = image.naturalWidth * effective;
  const height = image.naturalHeight * effective;
  const horizontal = Math.max((width - stageWidth) / 2, 0);
  const vertical = Math.max((height - stageHeight) / 2, 0);
  state.x = clamp(state.x, -horizontal, horizontal);
  state.y = clamp(state.y, -vertical, vertical);
  const left = (stageWidth - width) / 2 + state.x;
  const top = (stageHeight - height) / 2 + state.y;
  scene.style.width = image.naturalWidth + "px";
  scene.style.height = image.naturalHeight + "px";
  scene.style.transform = `translate3d(${left}px,${top}px,0) scale(${effective})`;
  renderMarks(marksLayer, photos[state.current], {
    map: (x, y) => [left + x * effective, top + y * effective],
    scale: effective,
    width: stageWidth,
    height: stageHeight,
    selected: state.point,
    showAll: state.showMarks,
    compact: stageWidth < 600,
  });
}

function center() {
  return { x: stage.clientWidth / 2, y: stage.clientHeight / 2 };
}

function zoomTo(value, anchor = center(), destination = anchor) {
  if (!state.ready || isClosing) return;
  endMotion();
  const zoom = clamp(value, 1, maxZoom);
  const origin = center();
  const ratio = zoom / state.zoom;
  state.x = destination.x - origin.x - (anchor.x - origin.x - state.x) * ratio;
  state.y = destination.y - origin.y - (anchor.y - origin.y - state.y) * ratio;
  state.zoom = zoom;
  drawScene();
}

function updateMarksToggle() {
  const photo = photos[state.current];
  pointsToggle.hidden = !photo.points.length;
  pointsToggle.dataset.active = String(state.showMarks);
  const action = state.showMarks ? "Ocultar marcas" : "Mostrar marcas";
  pointsToggle.setAttribute("aria-label", action);
  pointsToggle.title = action;
}

function updateSelectedPoint() {
  showAllPoints.hidden = !state.point;
  for (const button of pointList.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.name === state.point?.label));
  }
}

function resetView() {
  if (isClosing) return;
  endMotion();
  Object.assign(state, { zoom: 1, x: 0, y: 0, point: null, scale: 0 });
  updateSelectedPoint();
  showImage();
}

function centerOnPoint() {
  if (!state.ready || !state.point) return;
  const base = fitScale();
  let { x, y } = state.point;
  let zoom = state.point.focusZoom ?? Math.max(3.2, state.zoom);
  const figure = state.point.kind === "pattern" ? figureOf(photos[state.current], state.point).flat() : [];
  if (figure.length) {
    const xs = figure.map((p) => p.x);
    const ys = figure.map((p) => p.y);
    const spanX = Math.max(...xs) - Math.min(...xs) || 1;
    const spanY = Math.max(...ys) - Math.min(...ys) || 1;
    x = (Math.max(...xs) + Math.min(...xs)) / 2;
    y = (Math.max(...ys) + Math.min(...ys)) / 2;
    zoom = clamp(Math.min(stage.clientWidth / (spanX * base), stage.clientHeight / (spanY * base)) * 0.7, 1, maxZoom);
  }
  state.zoom = zoom;
  state.scale = base;
  state.x = (image.naturalWidth / 2 - x) * base * zoom;
  state.y = (image.naturalHeight / 2 - y) * base * zoom;
}

function goToPoint(point) {
  if (isClosing) return;
  endMotion();
  state.point = point;
  updateSelectedPoint();
  showImage();
}

function showImage() {
  const photo = photos[state.current];
  updateMarksToggle();
  pointsPanel.hidden = !photo.points.length;
  const detail = state.point ? `, centrada en ${state.point.label}` : state.showMarks ? ", con puntos señalados" : "";
  image.alt = `Foto del cielo del ${photo.date} a las ${photo.time}${detail}`;
  if (image.getAttribute("src") !== photo.full || !state.ready) {
    state.ready = false;
    image.hidden = true;
    message.hidden = false;
    message.textContent = "Cargando foto…";
    image.src = photo.full;
  } else {
    centerOnPoint();
  }
  drawScene();
}

function renderPoints(photo) {
  byId("point-count").textContent = photo.points.length || "";
  pointList.replaceChildren();
  for (const [kind, details] of Object.entries(kinds)) {
    const group = photo.points.filter((p) => p.kind === kind);
    if (!group.length) continue;
    const section = make("section", "", "point-group");
    section.append(make("h3", details.label));
    for (const point of group) {
      const button = make("button", "", `point-button type-${kind}`);
      button.type = "button";
      button.dataset.name = point.label;
      button.setAttribute("aria-pressed", "false");
      const dot = make("span", "", "point-dot");
      dot.setAttribute("aria-hidden", "true");
      button.append(dot, make("span", point.label));
      button.addEventListener("click", () => goToPoint(point));
      const url = infoUrl(point);
      if (url) {
        const row = make("div", "", "point-row");
        const link = make("a", "", "point-link");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener";
        link.title = `Saber más sobre ${point.label} (Wikipedia)`;
        link.setAttribute("aria-label", link.title);
        link.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3H3v10h10v-3M9 2h5v5M14 2 7 9"/></svg>';
        row.append(button, link);
        section.append(row);
      } else {
        section.append(button);
      }
    }
    pointList.append(section);
  }
}

function selectPhoto(index) {
  if (isClosing) return;
  state.current = clamp(index, 0, photos.length - 1);
  const photo = photos[state.current];
  byId("photo-title").textContent = photo.date + " · " + photo.time;
  byId("photo-id").textContent = photo.id + ".dng";
  byId("photo-counter").textContent = `${state.current + 1} / ${photos.length}`;
  previous.disabled = state.current === 0;
  next.disabled = state.current === photos.length - 1;
  document.querySelectorAll(".catalog button[data-index]").forEach((button) => {
    button.setAttribute("aria-current", String(Number(button.dataset.index) === state.current));
  });
  renderPoints(photo);
  resetView();
}

function endMotion() {
  if (!motion) return;
  const { layer, animations, direction } = motion;
  motion = null;
  dialog.classList.remove(direction);
  for (const animation of animations) animation.cancel();
  layer.remove();
}

function fittedBounds(width, height) {
  const viewport = stage.getBoundingClientRect();
  const scale = fitScale(width, height);
  const fittedWidth = width * scale;
  const fittedHeight = height * scale;
  return {
    left: viewport.left + stage.clientLeft + (stage.clientWidth - fittedWidth) / 2,
    top: viewport.top + stage.clientTop + (stage.clientHeight - fittedHeight) / 2,
    width: fittedWidth,
    height: fittedHeight,
  };
}

function boundsTransform(from, to) {
  return `translate3d(${to.left - from.left}px,${to.top - from.top}px,0) scale(${to.width / from.width},${to.height / from.height})`;
}

function playPhotoMotion(from, to, src, displayedPhoto = from, reverse = false) {
  if (!from?.width || !from.height || !to?.width || !to.height || !src ||
      reducedMotion.matches || typeof dialog.animate !== "function") return;

  const layer = make("div", "", "photo-flight");
  layer.setAttribute("aria-hidden", "true");
  const graphic = make("img");
  graphic.alt = "";
  graphic.src = src;
  layer.append(graphic);
  Object.assign(layer.style, {
    left: from.left + "px",
    top: from.top + "px",
    width: from.width + "px",
    height: from.height + "px",
  });
  const direction = reverse ? "is-closing" : "is-opening";
  const stationary = boundsTransform(from, from);
  const destination = boundsTransform(from, to);
  const rounding = 7 * from.width / to.width + "px";
  const easing = reverse ? "cubic-bezier(.36,.06,.34,1)" : "cubic-bezier(.24,.65,.20,1)";
  const timing = { duration: motionDuration, fill: "both" };
  dialog.style.setProperty("--motion-time", motionDuration + "ms");
  dialog.classList.add(direction);
  dialog.append(layer);
  const animation = layer.animate([
    { transform: stationary, opacity: 1, borderRadius: reverse ? "0px" : "7px", easing },
    { offset: 0.82, transform: destination, opacity: 1, borderRadius: reverse ? rounding : "0px" },
    { transform: destination, opacity: 0, borderRadius: reverse ? rounding : "0px" },
  ], timing);
  const crop = graphic.animate([
    { transform: boundsTransform(from, displayedPhoto), easing },
    { offset: 0.82, transform: stationary },
    { transform: stationary },
  ], timing);
  const active = { layer, graphic, animations: [animation, crop], direction };
  motion = active;
  return animation.finished.catch(() => {}).then(() => {
    if (motion === active) endMotion();
  });
}

function openPhoto(index, thumbnail = null) {
  if (isClosing || dialog.open) return;
  const source = thumbnail?.getBoundingClientRect();
  selectPhoto(index);
  dialog.showModal();
  document.body.classList.add("is-viewer-open");
  drawScene();
  if (thumbnail?.naturalWidth) {
    const destination = fittedBounds(thumbnail.naturalWidth, thumbnail.naturalHeight);
    playPhotoMotion(source, destination, thumbnail.currentSrc || thumbnail.src);
  }
  closeButton.focus({ preventScroll: true });
}

function visiblePhoto() {
  if (motion?.direction === "is-opening") {
    return {
      frame: motion.layer.getBoundingClientRect(),
      picture: motion.graphic.getBoundingClientRect(),
      src: motion.graphic.currentSrc || motion.graphic.src,
    };
  }
  if (!state.ready || image.hidden) return null;
  const picture = image.getBoundingClientRect();
  const viewport = stage.getBoundingClientRect();
  const left = Math.max(picture.left, viewport.left);
  const top = Math.max(picture.top, viewport.top);
  return {
    picture,
    src: image.currentSrc || image.src,
    frame: {
      left,
      top,
      width: Math.max(0, Math.min(picture.right, viewport.right) - left),
      height: Math.max(0, Math.min(picture.bottom, viewport.bottom) - top),
    },
  };
}

async function closeViewer() {
  if (!dialog.open || isClosing) return;
  isClosing = true;
  if (expanded()) {
    if (document.fullscreenElement === viewer) await document.exitFullscreen().catch(() => {});
    else setFallback(false);
    drawScene();
  }
  const source = visiblePhoto();
  endMotion();
  const thumbnail = currentEntry()?.querySelector(".row-preview");
  thumbnail?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  const target = thumbnail?.getBoundingClientRect();
  if (source) await playPhotoMotion(source.frame, target, source.src, source.picture, true);
  dialog.close();
  isClosing = false;
}

function currentEntry() {
  const view = timeline.hidden ? gallery : timeline;
  return view.querySelector('button[data-index][aria-current="true"]');
}

function toggleMarks() {
  if (isClosing || !photos[state.current].points.length) return;
  state.showMarks = !state.showMarks;
  updateMarksToggle();
  showImage();
}

function expanded() {
  return document.fullscreenElement === viewer || viewer.dataset.expanded === "true";
}

function setFallback(active) {
  viewer.dataset.expanded = String(active);
  document.body.classList.toggle("is-expanded", active);
}

function updateExpandButton() {
  const active = expanded();
  const label = active ? "Salir de pantalla completa" : "Expandir a pantalla completa";
  expand.setAttribute("aria-label", label);
  expand.setAttribute("aria-pressed", String(active));
  expand.title = label + " (F)";
  requestAnimationFrame(drawScene);
}

async function toggleExpand() {
  if (isClosing) return;
  endMotion();
  if (expanded()) {
    if (document.fullscreenElement === viewer) await document.exitFullscreen();
    else setFallback(false);
  } else if (viewer.requestFullscreen) {
    try {
      await viewer.requestFullscreen();
    } catch {
      setFallback(true);
    }
  } else {
    setFallback(true);
  }
  updateExpandButton();
}

function pointerPosition(event) {
  const bounds = stage.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

function gesture() {
  const [a, b] = pointers.values();
  if (!b) return { pivot: a, distance: 0 };
  return { pivot: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) };
}

function finishPointer(event) {
  pointers.delete(event.pointerId);
  if (!pointers.size) stage.classList.remove("is-dragging");
}

image.addEventListener("load", () => {
  state.ready = true;
  image.hidden = false;
  message.hidden = true;
  centerOnPoint();
  drawScene();
});
image.addEventListener("error", () => {
  state.ready = false;
  message.hidden = false;
  message.textContent = "No se pudo abrir esta imagen. Verifica que el archivo esté en la carpeta imagenes.";
  drawScene();
});
stage.addEventListener("wheel", (event) => {
  event.preventDefault();
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
  zoomTo(state.zoom * Math.exp(clamp(-event.deltaY * scale * 0.002, -0.65, 0.65)), pointerPosition(event));
}, { passive: false });
stage.addEventListener("dblclick", (event) => {
  if (state.zoom === 1) zoomTo(2.5, pointerPosition(event));
  else resetView();
});
stage.addEventListener("pointerdown", (event) => {
  if (isClosing || !state.ready || pointers.size >= 2 || (event.pointerType === "mouse" && event.button !== 0)) return;
  pointers.set(event.pointerId, pointerPosition(event));
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener("pointermove", (event) => {
  if (isClosing || !pointers.has(event.pointerId)) return;
  const before = gesture();
  pointers.set(event.pointerId, pointerPosition(event));
  const after = gesture();
  if (before.distance > 0 && after.distance > 0) {
    zoomTo(state.zoom * after.distance / before.distance, before.pivot, after.pivot);
  } else if (state.zoom > 1) {
    state.x += after.pivot.x - before.pivot.x;
    state.y += after.pivot.y - before.pivot.y;
    stage.classList.add("is-dragging");
    drawScene();
  }
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
  stage.addEventListener(event, finishPointer);
}
const stageObserver = new ResizeObserver(drawScene);
stageObserver.observe(stage);

pointsToggle.addEventListener("click", toggleMarks);
showAllPoints.addEventListener("click", () => {
  state.showMarks = true;
  resetView();
  pointsToggle.focus({ preventScroll: true });
});
zoomIn.addEventListener("click", () => zoomTo(state.zoom * 1.38));
zoomOut.addEventListener("click", () => zoomTo(state.zoom / 1.38));
fit.addEventListener("click", resetView);
expand.addEventListener("click", toggleExpand);
document.addEventListener("fullscreenchange", updateExpandButton);
closeButton.addEventListener("click", closeViewer);
previous.addEventListener("click", () => selectPhoto(state.current - 1));
next.addEventListener("click", () => selectPhoto(state.current + 1));
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (expanded()) toggleExpand();
  else closeViewer();
});
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  endMotion();
  document.body.classList.remove("is-viewer-open");
  setFallback(false);
  updateExpandButton();
  pointers.clear();
  stage.classList.remove("is-dragging");
  const selected = currentEntry();
  selected?.focus({ preventScroll: true });
  selected?.scrollIntoView({ block: "nearest", inline: "nearest" });
});
window.addEventListener("resize", endMotion);

document.addEventListener("keydown", (event) => {
  if (!dialog.open || isClosing || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
  if (event.key.toLowerCase() === "f") toggleExpand();
  else if (event.key === "+" || event.key === "=") zoomTo(state.zoom * 1.38);
  else if (event.key === "-") zoomTo(state.zoom / 1.38);
  else if (event.key === "0") resetView();
  else if (event.target === stage && state.zoom > 1 && event.key.startsWith("Arrow")) {
    state.x += event.key === "ArrowLeft" ? 48 : event.key === "ArrowRight" ? -48 : 0;
    state.y += event.key === "ArrowUp" ? 48 : event.key === "ArrowDown" ? -48 : 0;
    drawScene();
  } else if (event.key === "ArrowLeft" && state.current > 0) selectPhoto(state.current - 1);
  else if (event.key === "ArrowRight" && state.current < photos.length - 1) selectPhoto(state.current + 1);
  else return;
  event.preventDefault();
});

/* ---------- Portada: toma destacada ---------- */

const featuredIndex = Math.max(0, photos?.findIndex((photo) => photo.id === featuredId) ?? 0);

function drawHero() {
  const photo = photos?.[featuredIndex];
  const width = heroSky.clientWidth;
  const height = heroSky.clientHeight;
  if (!photo || !width || !height) return;
  const scale = Math.max(width / fullSize.w, height / fullSize.h);
  const sky = heroSky.getBoundingClientRect();
  const text = heroText.getBoundingClientRect();
  const overlay = text.top < sky.bottom - 1 && text.bottom > sky.top + 1;
  const avoid = overlay ? [{ x: text.left - sky.left - 10, y: text.top - sky.top - 10, w: text.width + 20, h: text.height + 20 }] : [];
  const free = overlay ? Math.max(height * 0.4, text.top - sky.top) : height;
  const stars = photo.points.filter((p) => p.kind !== "galactic");
  const xs = stars.map((p) => p.x);
  const ys = stars.map((p) => p.y);
  const focusX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const focusY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const left = clamp(width / 2 - focusX * scale, width - fullSize.w * scale, 0);
  const top = clamp(free / 2 - focusY * scale, height - fullSize.h * scale, 0);
  heroPhoto.style.width = fullSize.w * scale + "px";
  heroPhoto.style.height = fullSize.h * scale + "px";
  heroPhoto.style.transform = `translate(${left}px,${top}px)`;
  renderMarks(heroMarks, photo, {
    map: (x, y) => [left + x * scale, top + y * scale],
    scale,
    width,
    height,
    showAll: true,
    avoid,
    compact: width < 600,
  });
}

function openFeatured() {
  state.showMarks = true;
  openPhoto(featuredIndex);
}

function renderHeroStats() {
  const nights = new Set(photos.map((photo) => photo.date)).size;
  const unique = new Map();
  for (const point of photos.flatMap((photo) => photo.points)) {
    if (point.kind !== "galactic") unique.set(point.label.split(" · ")[0], point.kind);
  }
  const counts = { star: 0, dso: 0, planet: 0, pattern: 0 };
  for (const kind of unique.values()) counts[kind] += 1;
  byId("hero-stats").textContent = `${nights} noches · ${photos.length} tomas · ${unique.size} objetos identificados`;
  const names = { star: "estrellas", dso: "cúmulos y galaxias", planet: "planetas", pattern: "figuras del cielo" };
  const kindsLine = byId("hero-kinds");
  for (const [kind, count] of Object.entries(counts)) {
    if (!count) continue;
    const item = make("span", "", `hero-kind type-${kind}`);
    const dot = make("span", "", "point-dot");
    dot.setAttribute("aria-hidden", "true");
    item.append(dot, make("span", `${count} ${names[kind]}`));
    kindsLine.append(item);
  }
}

/* ---------- Lista de tomas ---------- */

function photoRow(photo, index) {
  const row = make("li");
  const button = make("button", "", "photo-row");
  button.type = "button";
  button.dataset.index = String(index);
  button.setAttribute("aria-haspopup", "dialog");
  const preview = make("img", "", "row-preview");
  preview.src = photo.thumbnail;
  preview.alt = "";
  if (index >= 4) preview.loading = "lazy";
  const header = make("span", `${photo.date} · ${photo.time}`, "row-stamp");
  const filename = make("span", photo.id + ".dng", "row-id");
  const names = make("span", "", "row-points");
  header.id = `stamp-${photo.id}`;
  names.id = `points-${photo.id}`;
  button.setAttribute("aria-labelledby", header.id);
  button.setAttribute("aria-describedby", names.id);
  if (photo.points.length) {
    const top = byImportance(photo.points).slice(0, 3);
    for (const point of top) names.append(make("span", point.label, `row-point type-${point.kind}`));
    const rest = photo.points.length - top.length;
    if (rest > 0) names.append(make("span", `+${rest} más`, "row-point row-more"));
  } else {
    names.classList.add("quiet");
    names.textContent = "Toma con nubes, sin objetos marcados";
  }
  const description = make("span", "", "row-body");
  description.append(header, filename, names);
  const open = make("span", "", "row-open");
  open.setAttribute("aria-hidden", "true");
  open.append(make("span", "Ver foto", "row-open-label"), make("span", "›", "row-open-arrow"));
  button.append(preview, description, open);
  button.addEventListener("click", () => openPhoto(index, preview));
  row.append(button);
  return row;
}

/* ---------- Línea de tiempo por noches ---------- */

function dayNumber(photo) {
  const id = photo.id;
  return Date.UTC(Number(id.slice(0, 4)), Number(id.slice(4, 6)) - 1, Number(id.slice(6, 8))) / 86400000;
}

function timelineShot(photo, index) {
  const item = make("li");
  const button = make("button", "", "tl-shot");
  button.type = "button";
  button.dataset.index = String(index);
  button.setAttribute("aria-haspopup", "dialog");
  const top = byImportance(photo.points)[0];
  const rest = photo.points.length - 1;
  button.setAttribute("aria-label", `Toma del ${photo.date} a las ${photo.time}${top ? `, con ${top.label} y ${rest} marcas más` : ", con nubes"}`);
  const preview = make("img", "", "row-preview");
  preview.src = photo.thumbnail;
  preview.alt = "";
  preview.loading = "lazy";
  const axis = make("span", "", "tl-axis");
  axis.setAttribute("aria-hidden", "true");
  const time = make("span", photo.time.slice(0, 5), "tl-time");
  const tags = make("span", "", "tl-tags");
  if (top) {
    const chip = make("span", top.label.split(" · ")[0], `row-point type-${top.kind}`);
    chip.title = top.label;
    tags.append(chip);
    if (rest > 0) tags.append(make("span", `+${rest}`, "row-point row-more"));
  } else {
    tags.append(make("span", "Nubes", "row-point row-more"));
  }
  button.append(preview, axis, time, tags);
  button.addEventListener("click", () => openPhoto(index, preview));
  item.append(button);
  return item;
}

function buildTimeline() {
  const nights = [];
  photos.forEach((photo, index) => {
    let night = nights.at(-1);
    if (!night || night.date !== photo.date) {
      night = { date: photo.date, day: dayNumber(photo), items: [] };
      nights.push(night);
    }
    night.items.push({ photo, index });
  });
  nights.forEach((night, n) => {
    if (n) {
      const days = night.day - nights[n - 1].day;
      const gap = make("li", "", "tl-gap");
      gap.style.width = clamp(72 + days * 2.4, 88, 170) + "px";
      gap.setAttribute("aria-label", `${days} ${days === 1 ? "día" : "días"} después`);
      gap.append(make("span", `${days} ${days === 1 ? "día" : "días"}`));
      tlTrack.append(gap);
    }
    const section = make("li", "", "tl-night");
    const head = make("div", "", "tl-night-head");
    const first = night.items[0].photo.time.slice(0, 5);
    const last = night.items.at(-1).photo.time.slice(0, 5);
    const total = night.items.length;
    head.append(make("h3", night.date), make("span", `${total} ${total === 1 ? "toma" : "tomas"} · ${first === last ? first : `${first}–${last}`}`, "quiet"));
    const shots = make("ol", "", "tl-shots");
    for (const { photo, index } of night.items) shots.append(timelineShot(photo, index));
    section.append(head, shots);
    tlTrack.append(section);
  });
}

function updateTimelineButtons() {
  const max = tlScroll.scrollWidth - tlScroll.clientWidth;
  tlPrevious.disabled = tlScroll.scrollLeft <= 2;
  tlNext.disabled = tlScroll.scrollLeft >= max - 2;
}

function stepTimeline(direction) {
  tlScroll.scrollBy({ left: direction * tlScroll.clientWidth * 0.8, behavior: reducedMotion.matches ? "auto" : "smooth" });
}

function setView(view, remember = true) {
  const line = view === "linea";
  timeline.hidden = !line;
  gallery.hidden = line;
  for (const button of viewButtons) button.setAttribute("aria-pressed", String(button.dataset.view === view));
  if (line) updateTimelineButtons();
  if (remember) {
    try { localStorage.setItem("visor-vista", view); } catch {}
  }
}

if (photos?.length) {
  buildTimeline();
  for (const button of viewButtons) button.addEventListener("click", () => setView(button.dataset.view));
  tlPrevious.addEventListener("click", () => stepTimeline(-1));
  tlNext.addEventListener("click", () => stepTimeline(1));
  tlScroll.addEventListener("scroll", updateTimelineButtons, { passive: true });
  const timelineObserver = new ResizeObserver(updateTimelineButtons);
  timelineObserver.observe(tlScroll);
  let savedView = "linea";
  try { savedView = localStorage.getItem("visor-vista") || "linea"; } catch {}
  setView(savedView === "lista" ? "lista" : "linea", false);
  byId("gallery-count").textContent = `${photos.length} fotos`;
  photos.forEach((photo, index) => gallery.append(photoRow(photo, index)));
  renderHeroStats();
  heroSky.addEventListener("click", openFeatured);
  byId("hero-open").addEventListener("click", openFeatured);
  if (heroPhoto.complete) drawHero();
  heroPhoto.addEventListener("load", drawHero);
  const heroObserver = new ResizeObserver(drawHero);
  heroObserver.observe(heroSky);
} else {
  const status = byId("catalog-status");
  status.textContent = "No se encontraron las fotos de la colección.";
  status.hidden = false;
}
