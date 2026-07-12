// Panel de señales técnicas explicadas en lenguaje claro.

import { fmtPct } from "./data.js";

const GOOD = `<span class="ico" style="color:var(--status-good)">▲</span>`;
const WARN = `<span class="ico" style="color:var(--status-warn)">●</span>`;
const BAD = `<span class="ico" style="color:var(--status-bad)">▼</span>`;

export function signalExplanations(asset) {
  const s = asset.signals;
  const items = [];

  if (s.sma200 !== null) {
    const above = asset.price > s.sma200;
    items.push({
      icon: above ? GOOD : BAD,
      html: `<b>Tendencia de fondo:</b> el precio está ${above ? "por encima" : "por debajo"} de su media de 200 sesiones — tendencia ${above ? "alcista" : "bajista"}.`,
    });
  }
  if (s.sma50 !== null && s.sma200 !== null) {
    const golden = s.sma50 > s.sma200;
    items.push({
      icon: golden ? GOOD : BAD,
      html: `<b>Cruce de medias:</b> la media de 50 sesiones está ${golden ? "sobre" : "bajo"} la de 200 (${golden ? "cruce dorado: impulso positivo" : "cruce de la muerte: impulso negativo"}).`,
    });
  }
  if (s.rsi14 !== null) {
    const state = s.rsi14 > 70 ? "sobrecompra" : s.rsi14 < 30 ? "sobreventa" : "zona neutral";
    const icon = s.rsi14 > 70 ? BAD : s.rsi14 < 30 ? GOOD : WARN;
    const note = s.rsi14 > 70
      ? "posible corrección a corto plazo; mejor entrar escalonadamente"
      : s.rsi14 < 30
        ? "históricamente zona de oportunidad, aunque puede seguir cayendo"
        : "sin excesos en ninguna dirección";
    items.push({ icon, html: `<b>RSI 14:</b> ${s.rsi14.toLocaleString("es-ES")} — ${state} (${note}).` });
  }
  if (s.mom3m !== null) {
    items.push({
      icon: s.mom3m > 0 ? GOOD : BAD,
      html: `<b>Momentum 3 meses:</b> ${fmtPct(s.mom3m)} — ${s.mom3m > 0 ? "el precio viene subiendo" : "el precio viene cayendo"} en el trimestre.`,
    });
  }
  if (s.vol30 !== null) {
    const high = s.vol30 > 30;
    items.push({
      icon: high ? WARN : GOOD,
      html: `<b>Volatilidad 30 días:</b> ${s.vol30.toLocaleString("es-ES")} % anualizada — ${high ? "elevada: espera movimientos bruscos" : "contenida"}.`,
    });
  }
  if (s.drawdown !== null) {
    const deep = s.drawdown < -20;
    items.push({
      icon: s.drawdown > -5 ? GOOD : deep ? BAD : WARN,
      html: `<b>Distancia a máximos:</b> ${fmtPct(s.drawdown)} desde el máximo de los últimos años${deep ? " — caída profunda; para algunos perfiles puede ser punto de entrada gradual" : ""}.`,
    });
  }
  return items;
}

export function renderSignalList(asset, listEl) {
  listEl.innerHTML = signalExplanations(asset)
    .map((item) => `<li>${item.icon}<span>${item.html}</span></li>`)
    .join("");
}
