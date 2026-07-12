// Ficha informativa del activo y tarjeta de noticias.

import { fmtPct } from "./data.js";

const infoCache = new Map();
const newsCache = new Map();

export async function loadInfo(id) {
  if (infoCache.has(id)) return infoCache.get(id);
  const resp = await fetch(`data/info/${id}.json`, { cache: "no-cache" });
  const json = resp.ok ? await resp.json() : null;
  infoCache.set(id, json);
  return json;
}

export async function loadNews(id) {
  if (newsCache.has(id)) return newsCache.get(id);
  try {
    const resp = await fetch(`data/news/${id}.json`, { cache: "no-cache" });
    const items = resp.ok ? (await resp.json()).items : [];
    newsCache.set(id, items);
    return items;
  } catch {
    return [];
  }
}

// ------------------------------------------------------------------ noticias

function timeAgo(iso) {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return `hace ${days} d`;
}

export function renderNews(items, container) {
  if (!items.length) {
    container.innerHTML = `<p class="news-empty">Sin noticias recientes para este activo.</p>`;
    return;
  }
  container.innerHTML = items
    .slice(0, 5)
    .map(
      (n) => `
      <li>
        <a href="${n.link}" target="_blank" rel="noopener noreferrer">${n.title}</a>
        <span class="news-meta">${timeAgo(n.pubDate)}</span>
      </li>`
    )
    .join("");
}

// ------------------------------------------------------------------ ficha

const SECTOR_ES = {
  technology: "Tecnología",
  financial_services: "Servicios financieros",
  consumer_cyclical: "Consumo cíclico",
  consumer_defensive: "Consumo defensivo",
  communication_services: "Comunicación",
  industrials: "Industria",
  healthcare: "Salud",
  basic_materials: "Materiales básicos",
  energy: "Energía",
  utilities: "Suministros (utilities)",
  realestate: "Inmobiliario",
};

const KIND_ES = {
  etf: "ETF / fondo cotizado",
  stock: "Acción",
  index: "Índice bursátil",
  crypto: "Criptoactivo",
  yield: "Rendimiento de referencia",
};

function fmtCompactEUR(value) {
  if (value === null || value === undefined) return null;
  return value.toLocaleString("es-ES", { notation: "compact", maximumFractionDigits: 1 });
}

function statTile(label, value) {
  if (value === null || value === undefined) return "";
  return `<div class="mini-stat"><span class="label">${label}</span><span class="value">${value}</span></div>`;
}

function barList(title, rows) {
  if (!rows?.length) return "";
  const max = Math.max(...rows.map((r) => r.pct));
  return `
    <div class="comp-block">
      <h4>${title}</h4>
      ${rows
        .map(
          (r) => `
        <div class="comp-row">
          <span class="comp-name" title="${r.name}">${r.name}</span>
          <span class="comp-bar"><span style="width:${(r.pct / max) * 100}%"></span></span>
          <span class="comp-pct">${r.pct.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %</span>
        </div>`
        )
        .join("")}
    </div>`;
}

export function renderInfoPanel(info, asset, container) {
  if (!info) {
    container.innerHTML = `<p class="news-empty">No hay ficha disponible para este activo.</p>`;
    return;
  }

  const f = info.fundamentals ?? {};
  const stats = [
    statTile("Tipo", KIND_ES[info.kind] ?? "—"),
    statTile("Divisa", info.currency),
    statTile("Rentab. anualizada 5a (CAGR)", fmtPct(info.track?.cagr5y)),
    statTile("Caída máxima del periodo", fmtPct(info.track?.maxDrawdown)),
    statTile("Volatilidad 30d", asset?.signals?.vol30 != null ? `${asset.signals.vol30.toLocaleString("es-ES")} %` : null),
    statTile("Sector", f.sector),
    statTile("Industria", f.industry),
    statTile("Capitalización", f.marketCap != null ? `${fmtCompactEUR(f.marketCap)} ${info.currency}` : null),
    statTile("PER", f.trailingPE != null ? f.trailingPE.toLocaleString("es-ES", { maximumFractionDigits: 1 }) : null),
    statTile("Dividendo", f.dividendYield != null ? `${f.dividendYield.toLocaleString("es-ES")} %` : null),
  ].join("");

  const sectors = info.sectors?.map((s) => ({ name: SECTOR_ES[s.name] ?? s.name, pct: s.pct }));
  const composition =
    barList("Top 10 posiciones", info.holdings) + barList("Distribución por sectores", sectors);

  container.innerHTML = `
    <p class="info-desc">${info.description || "Sin descripción."}</p>
    <div class="mini-stats">${stats}</div>
    ${composition ? `<div class="comp-grid">${composition}</div>` : ""}
  `;
}
