// ============================================================
// charts.js — Gráficos SVG ligeros (barras y línea), siguiendo
// la skill dataviz: un solo hue por serie, línea de meta punteada,
// gridlines discretas, tooltip en hover/tap, sin doble eje.
// ============================================================

const CHART_W = 320;   // viewBox lógico; escala con el contenedor (width:100%)
const CHART_H = 160;
const CHART_PAD = { top: 14, right: 10, bottom: 22, left: 10 };

function svgEl(tag, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

function ensureTooltip(container) {
  let tip = container.querySelector(".chart-tooltip");
  if (!tip) {
    tip = document.createElement("div");
    tip.className = "chart-tooltip";
    container.appendChild(tip);
  }
  return tip;
}

/**
 * Gráfico de barras de una sola serie con línea de meta opcional.
 * @param {HTMLElement} container
 * @param {Object} cfg { labels: string[], values: number[], goal?: number,
 *                        colorVar: string (css var name), unit: string,
 *                        formatValue?: fn }
 */
function renderBarChart(container, cfg) {
  container.innerHTML = "";
  container.classList.add("chart-container");
  const wrap = document.createElement("div");
  wrap.style.position = "relative";
  container.appendChild(wrap);

  const { labels, values, goal, colorVar, unit } = cfg;
  const formatValue = cfg.formatValue || (v => `${Math.round(v)} ${unit || ""}`.trim());

  const n = values.length;
  const maxVal = Math.max(goal || 0, ...values, 1) * 1.15;
  const innerW = CHART_W - CHART_PAD.left - CHART_PAD.right;
  const innerH = CHART_H - CHART_PAD.top - CHART_PAD.bottom;
  const barSlot = innerW / n;
  const barW = Math.min(28, barSlot * 0.55);

  const svg = svgEl("svg", { viewBox: `0 0 ${CHART_W} ${CHART_H}`, preserveAspectRatio: "xMidYMid meet" });

  // gridlines (4 horizontales)
  const gridSteps = 4;
  for (let i = 0; i <= gridSteps; i++) {
    const y = CHART_PAD.top + (innerH * i) / gridSteps;
    svg.appendChild(svgEl("line", {
      x1: CHART_PAD.left, x2: CHART_W - CHART_PAD.right, y1: y, y2: y,
      class: "chart-gridline"
    }));
  }

  // línea de meta
  if (goal) {
    const goalY = CHART_PAD.top + innerH - (goal / maxVal) * innerH;
    svg.appendChild(svgEl("line", {
      x1: CHART_PAD.left, x2: CHART_W - CHART_PAD.right, y1: goalY, y2: goalY,
      class: "chart-goal-line"
    }));
    const goalLabel = svgEl("text", {
      x: CHART_W - CHART_PAD.right, y: goalY - 3, class: "chart-axis-label", "text-anchor": "end"
    });
    goalLabel.textContent = "Meta";
    svg.appendChild(goalLabel);
  }

  const tip = ensureTooltip(wrap);

  values.forEach((val, i) => {
    const x = CHART_PAD.left + barSlot * i + (barSlot - barW) / 2;
    const barH = Math.max(2, (val / maxVal) * innerH);
    const y = CHART_PAD.top + innerH - barH;

    const rect = svgEl("rect", {
      x, y, width: barW, height: barH, rx: 4,
      class: "chart-bar",
      style: `fill:var(${colorVar})`
    });
    svg.appendChild(rect);

    const label = svgEl("text", {
      x: x + barW / 2, y: CHART_H - 6, class: "chart-axis-label", "text-anchor": "middle"
    });
    label.textContent = labels[i];
    svg.appendChild(label);

    const showTip = (evt) => {
      tip.textContent = `${labels[i]}: ${formatValue(val)}`;
      tip.classList.add("visible");
      const rectBounds = wrap.getBoundingClientRect();
      const px = ((x + barW / 2) / CHART_W) * rectBounds.width;
      const py = (y / CHART_H) * rectBounds.height;
      tip.style.left = `${px}px`;
      tip.style.top = `${py}px`;
    };
    const hideTip = () => tip.classList.remove("visible");

    rect.addEventListener("mouseenter", showTip);
    rect.addEventListener("mousemove", showTip);
    rect.addEventListener("mouseleave", hideTip);
    rect.addEventListener("click", () => {
      showTip();
      setTimeout(hideTip, 1800);
    });
  });

  wrap.appendChild(svg);
}

/**
 * Gráfico de línea simple para valores opcionales (ej. peso), con
 * huecos cuando no hay dato ese día.
 */
function renderLineChart(container, cfg) {
  container.innerHTML = "";
  container.classList.add("chart-container");
  const wrap = document.createElement("div");
  wrap.style.position = "relative";
  container.appendChild(wrap);

  const { labels, values, colorVar, unit } = cfg;
  const formatValue = cfg.formatValue || (v => `${v} ${unit || ""}`.trim());
  const present = values.map((v, i) => (v == null ? null : { i, v }));
  const pts = present.filter(Boolean);

  if (pts.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted small";
    empty.textContent = "Sin registros esta semana.";
    wrap.appendChild(empty);
    return;
  }

  const n = values.length;
  const vals = pts.map(p => p.v);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const range = maxVal - minVal || 1;
  const padRange = range * 0.25 || 1;

  const innerW = CHART_W - CHART_PAD.left - CHART_PAD.right;
  const innerH = CHART_H - CHART_PAD.top - CHART_PAD.bottom;
  const slot = n > 1 ? innerW / (n - 1) : innerW;

  const xFor = i => CHART_PAD.left + slot * i;
  const yFor = v => CHART_PAD.top + innerH - ((v - (minVal - padRange)) / (range + padRange * 2)) * innerH;

  const svg = svgEl("svg", { viewBox: `0 0 ${CHART_W} ${CHART_H}`, preserveAspectRatio: "xMidYMid meet" });

  for (let i = 0; i <= 3; i++) {
    const y = CHART_PAD.top + (innerH * i) / 3;
    svg.appendChild(svgEl("line", {
      x1: CHART_PAD.left, x2: CHART_W - CHART_PAD.right, y1: y, y2: y, class: "chart-gridline"
    }));
  }

  labels.forEach((lab, i) => {
    const label = svgEl("text", {
      x: xFor(i), y: CHART_H - 6, class: "chart-axis-label", "text-anchor": "middle"
    });
    label.textContent = lab;
    svg.appendChild(label);
  });

  let pathD = "";
  pts.forEach((p, idx) => {
    const cmd = idx === 0 ? "M" : "L";
    pathD += `${cmd}${xFor(p.i)},${yFor(p.v)} `;
  });
  svg.appendChild(svgEl("path", {
    d: pathD.trim(), fill: "none", style: `stroke:var(${colorVar})`, "stroke-width": 2
  }));

  const tip = ensureTooltip(wrap);

  pts.forEach(p => {
    const cx = xFor(p.i), cy = yFor(p.v);
    const dot = svgEl("circle", { cx, cy, r: 4.5, style: `fill:var(${colorVar})` });
    svg.appendChild(dot);

    const showTip = () => {
      tip.textContent = `${labels[p.i]}: ${formatValue(p.v)}`;
      tip.classList.add("visible");
      const rectBounds = wrap.getBoundingClientRect();
      tip.style.left = `${(cx / CHART_W) * rectBounds.width}px`;
      tip.style.top = `${(cy / CHART_H) * rectBounds.height}px`;
    };
    const hideTip = () => tip.classList.remove("visible");
    dot.addEventListener("mouseenter", showTip);
    dot.addEventListener("mouseleave", hideTip);
    dot.addEventListener("click", () => { showTip(); setTimeout(hideTip, 1800); });
  });

  wrap.appendChild(svg);
}
