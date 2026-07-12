// Orquestación del dashboard: carga de datos, tabs, detalle y comparador.

import { loadSummary, loadHistory, fmtPrice, fmtDateTime, signalBadge } from "./data.js";
import { renderTable, renderKpis } from "./table.js";
import { renderSignalList } from "./signals.js";
import { loadFx, convert, displayPrice, getCurrencyPref, setCurrencyPref } from "./fx.js";
import { loadInfo, loadNews, renderNews, renderInfoPanel } from "./info.js";
import {
  renderAreaChart, renderAnnualBars, renderCompareChart,
  rerenderAll, rerenderSparklines, seriesPalette,
} from "./charts.js";

// ------------------------------------------------------------------ tema

function setupThemeToggle(onChange) {
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", root.dataset.theme);
    onChange();
  });
}

// ------------------------------------------------------------------ estado

let summary = null;
let activeCategory = null;
let detailAsset = null;
let detailRange = "1A";
let compareRange = "1A";
const compareSlots = new Array(6).fill(null); // id de activo por slot de color

const RANGE_DAYS = { "1M": 31, "6M": 183, "1A": 366, "5A": 1830, MAX: Infinity };

// ------------------------------------------------------------------ tabs y tabla

function assetsInCategory(cat) {
  return summary.assets.filter((a) => a.category === cat);
}

function renderTabs() {
  const tabsEl = document.getElementById("tabs");
  tabsEl.innerHTML = "";
  for (const [key, label] of Object.entries(summary.categories)) {
    if (!assetsInCategory(key).length) continue;
    const btn = document.createElement("button");
    btn.className = "tab" + (key === activeCategory ? " active" : "");
    btn.textContent = label;
    btn.addEventListener("click", () => {
      activeCategory = key;
      renderTabs();
      refreshTable();
    });
    tabsEl.appendChild(btn);
  }
}

function refreshTable() {
  renderTable(
    assetsInCategory(activeCategory),
    document.getElementById("table-body"),
    openDetail,
    (asset) => displayPrice(asset)
  );
}

// ------------------------------------------------------------------ divisa

function setupCurrencySelect() {
  const select = document.getElementById("currency-select");
  select.value = getCurrencyPref();
  select.addEventListener("change", () => {
    setCurrencyPref(select.value);
    refreshTable();
    if (detailAsset) {
      updateDetailPrice();
      drawDetailChart();
    }
  });
}

function updateDetailPrice() {
  const p = displayPrice(detailAsset);
  document.getElementById("detail-price").textContent = fmtPrice(p.value, p.currency);
}

// ------------------------------------------------------------------ detalle

function sliceRange(series, rangeKey) {
  const days = RANGE_DAYS[rangeKey];
  if (days === Infinity) return series;
  const cutoff = Date.now() - days * 86400_000;
  return series.filter(([date]) => new Date(date).getTime() >= cutoff);
}

async function openDetail(asset, { scroll = true } = {}) {
  detailAsset = asset;
  document.getElementById("detail-section").classList.remove("hidden");
  document.getElementById("detail-name").textContent = asset.name;
  updateDetailPrice();
  document.getElementById("detail-badge").innerHTML = signalBadge(asset.signals.label);

  // El panel informativo vuelve a estado cerrado al cambiar de activo.
  document.getElementById("info-panel").classList.add("hidden");

  renderAnnualBars("annual-chart", asset.annual);
  renderSignalList(asset, document.getElementById("signal-list"));
  loadNews(asset.id).then((items) => {
    if (detailAsset === asset) renderNews(items, document.getElementById("news-list"));
  });
  await drawDetailChart();

  if (scroll) document.getElementById("detail-title-anchor").scrollIntoView({ block: "start" });
}

async function drawDetailChart() {
  const series = await loadHistory(detailAsset.id);
  const pref = getCurrencyPref();
  const native = detailAsset.currency;
  const convertTo = pref !== "original" && native !== "%" && native !== pref ? pref : null;
  const points = [];
  for (const [d, v] of sliceRange(series, detailRange)) {
    const value = convertTo ? convert(v, native, convertTo, d) : v;
    if (value !== null) points.push([new Date(d).getTime(), value]);
  }
  renderAreaChart("detail-chart", {
    name: detailAsset.name,
    series: points,
    currency: convertTo ?? native,
  });
}

// ------------------------------------------------------------------ ficha informativa

function setupInfoToggle() {
  document.getElementById("info-toggle").addEventListener("click", async () => {
    const panel = document.getElementById("info-panel");
    if (!detailAsset) return;
    if (!panel.classList.contains("hidden")) {
      panel.classList.add("hidden");
      return;
    }
    panel.innerHTML = `<p class="news-empty">Cargando ficha…</p>`;
    panel.classList.remove("hidden");
    const info = await loadInfo(detailAsset.id);
    renderInfoPanel(info, detailAsset, panel);
  });
}

function setupRangeButtons() {
  const wrap = document.getElementById("range-buttons");
  wrap.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-range]");
    if (!btn || !detailAsset) return;
    detailRange = btn.dataset.range;
    wrap.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
    drawDetailChart();
  });
}

// ------------------------------------------------------------------ comparador

function compareAssets() {
  return compareSlots
    .map((id, slot) => ({ id, slot }))
    .filter((s) => s.id)
    .map((s) => ({ asset: summary.assets.find((a) => a.id === s.id), slot: s.slot }));
}

function renderChips() {
  const palette = seriesPalette();
  document.getElementById("compare-chips").innerHTML = compareAssets()
    .map(
      ({ asset, slot }) => `
      <span class="chip">
        <span class="dot" style="background:${palette[slot]}"></span>
        ${asset.name}
        <button data-remove="${asset.id}" title="Quitar">✕</button>
      </span>`
    )
    .join("");
}

function refreshCompareSelect() {
  const select = document.getElementById("compare-select");
  const selected = new Set(compareSlots.filter(Boolean));
  select.innerHTML = `<option value="">+ Añadir activo…</option>` +
    summary.assets
      .filter((a) => !selected.has(a.id))
      .map((a) => `<option value="${a.id}">${a.name}</option>`)
      .join("");
}

async function drawCompareChart() {
  const items = compareAssets();
  const palette = seriesPalette();
  const seriesList = [];
  for (const { asset, slot } of items) {
    const history = await loadHistory(asset.id);
    const points = sliceRange(history, compareRange);
    if (!points.length) continue;
    const base = points[0][1];
    seriesList.push({
      name: asset.name,
      color: palette[slot],
      data: points.map(([d, v]) => [new Date(d).getTime(), (v / base) * 100]),
    });
  }
  renderCompareChart("compare-chart", seriesList);
}

function setupCompare() {
  const select = document.getElementById("compare-select");
  select.addEventListener("change", () => {
    const id = select.value;
    if (!id) return;
    const free = compareSlots.indexOf(null);
    if (free === -1) { select.value = ""; return; } // máximo 6
    compareSlots[free] = id;
    select.value = "";
    refreshCompareSelect();
    renderChips();
    drawCompareChart();
  });

  document.getElementById("compare-chips").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-remove]");
    if (!btn) return;
    const idx = compareSlots.indexOf(btn.dataset.remove);
    if (idx !== -1) compareSlots[idx] = null; // los demás conservan su color
    refreshCompareSelect();
    renderChips();
    drawCompareChart();
  });

  document.querySelectorAll("button[data-crange]").forEach((btn) => {
    btn.addEventListener("click", () => {
      compareRange = btn.dataset.crange;
      document.querySelectorAll("button[data-crange]").forEach((b) => b.classList.toggle("active", b === btn));
      drawCompareChart();
    });
  });
}

// ------------------------------------------------------------------ init

async function init() {
  setupThemeToggle(() => {
    rerenderAll();
    rerenderSparklines();
    renderChips(); // los puntos de color de los chips cambian con el tema
  });
  setupRangeButtons();
  setupInfoToggle();

  try {
    [summary] = await Promise.all([loadSummary(), loadFx()]);
  } catch (err) {
    document.getElementById("loading").classList.add("hidden");
    const box = document.getElementById("error");
    box.textContent = `No se pudieron cargar los datos: ${err.message}. Si estás en local, ejecuta antes "python scripts/fetch_data.py".`;
    box.classList.remove("hidden");
    return;
  }

  document.getElementById("updated-at").textContent = `Actualizado: ${fmtDateTime(summary.generatedAt)}`;
  activeCategory = Object.keys(summary.categories)[0];
  setupCurrencySelect();

  document.getElementById("loading").classList.add("hidden");
  document.getElementById("dashboard").classList.remove("hidden");

  renderKpis(summary.assets, document.getElementById("kpi-row"));
  renderTabs();
  refreshTable();
  setupCompare();

  // Contenido inicial: detalle del primer activo y una comparación de ejemplo.
  const first = assetsInCategory(activeCategory)[0];
  if (first) await openDetail(first, { scroll: false });

  for (const id of ["sp500", "oro", "bitcoin"]) {
    if (summary.assets.some((a) => a.id === id)) {
      compareSlots[compareSlots.indexOf(null)] = id;
    }
  }
  refreshCompareSelect();
  renderChips();
  await drawCompareChart();
}

init();
