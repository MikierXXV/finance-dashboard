// Tabla de rentabilidades con celdas tipo heatmap y sparklines por fila.

import { fmtPrice, fmtPct, signalBadge } from "./data.js";
import { renderSparkline, destroySparklines } from "./charts.js";

// Escala de intensidad por columna: el tinte satura en ±cap (%).
const HEAT_CAPS = { d1: 3, w1: 5, m1: 8, m6: 20, y1: 40, ytd: 30 };
const MAX_ALPHA = 0.32;

function heatStyle(value, period) {
  if (value === null || value === undefined || value === 0) return "";
  const cap = HEAT_CAPS[period] ?? 20;
  const alpha = Math.min(Math.abs(value) / cap, 1) * MAX_ALPHA;
  const rgb = value > 0 ? "var(--heat-up)" : "var(--heat-down)";
  return `background: rgba(${rgb}, ${alpha.toFixed(3)});`;
}

function retCell(value, period) {
  const text = fmtPct(value);
  if (text === null) return `<td class="ret"><span class="na">—</span></td>`;
  const cls = value > 0 ? "pos" : value < 0 ? "neg" : "";
  return `<td class="ret" style="${heatStyle(value, period)}"><span class="${cls}">${text}</span></td>`;
}

export function renderTable(assets, tbody, onRowClick, priceFor = null) {
  destroySparklines();
  tbody.innerHTML = "";

  for (const asset of assets) {
    const tr = document.createElement("tr");
    tr.dataset.id = asset.id;
    const r = asset.returns;
    const p = priceFor ? priceFor(asset) : { value: asset.price, currency: asset.currency };
    tr.innerHTML = `
      <td>
        <span class="asset-name">${asset.name}</span>
        <span class="asset-ticker">${asset.ticker}</span>
      </td>
      <td style="font-weight:600;">${fmtPrice(p.value, p.currency)}</td>
      ${retCell(r.d1, "d1")}
      ${retCell(r.w1, "w1")}
      ${retCell(r.m1, "m1")}
      ${retCell(r.m6, "m6")}
      ${retCell(r.y1, "y1")}
      ${retCell(r.ytd, "ytd")}
      <td class="spark"><div></div></td>
      <td>${signalBadge(asset.signals.label)}</td>
    `;
    tr.addEventListener("click", () => onRowClick(asset));
    tbody.appendChild(tr);
    renderSparkline(tr.querySelector(".spark > div"), asset.sparkline);
  }
}

export function renderKpis(assets, container) {
  const withD1 = assets.filter((a) => a.returns.d1 !== null && !a.isYield);
  const best = [...withD1].sort((a, b) => b.returns.d1 - a.returns.d1)[0];
  const worst = [...withD1].sort((a, b) => a.returns.d1 - b.returns.d1)[0];
  const bestY = [...assets].filter((a) => a.returns.y1 !== null && !a.isYield)
    .sort((a, b) => b.returns.y1 - a.returns.y1)[0];
  const bullish = assets.filter((a) => a.signals.label === "favorable").length;
  const pctBullish = Math.round((bullish / assets.length) * 100);

  const tiles = [
    best && { label: "Mejor del día", value: fmtPct(best.returns.d1), detail: best.name, dir: best.returns.d1 },
    worst && { label: "Peor del día", value: fmtPct(worst.returns.d1), detail: worst.name, dir: worst.returns.d1 },
    bestY && { label: "Mejor a 1 año", value: fmtPct(bestY.returns.y1), detail: bestY.name, dir: bestY.returns.y1 },
    { label: "Activos en señal favorable", value: `${pctBullish} %`, detail: `${bullish} de ${assets.length} activos`, dir: pctBullish >= 50 ? 1 : -1 },
  ].filter(Boolean);

  container.innerHTML = tiles
    .map(
      (t) => `
      <div class="kpi">
        <div class="label">${t.label}</div>
        <div class="value" style="color: var(${t.dir > 0 ? "--up" : t.dir < 0 ? "--down" : "--ink"});">${t.value}</div>
        <div class="detail">${t.detail}</div>
      </div>`
    )
    .join("");
}
