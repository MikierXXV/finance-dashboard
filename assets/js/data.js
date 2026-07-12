// Carga y formateo de datos compartidos entre páginas.

const historyCache = new Map();

export async function loadSummary() {
  const resp = await fetch("data/summary.json", { cache: "no-cache" });
  if (!resp.ok) throw new Error(`No se pudo cargar summary.json (${resp.status})`);
  return resp.json();
}

export async function loadHistory(id) {
  if (historyCache.has(id)) return historyCache.get(id);
  const resp = await fetch(`data/history/${id}.json`, { cache: "no-cache" });
  if (!resp.ok) throw new Error(`No se pudo cargar el histórico de ${id}`);
  const json = await resp.json();
  historyCache.set(id, json.series);
  return json.series;
}

const CURRENCY_SYMBOL = { USD: "$", EUR: "€", JPY: "¥", DKK: "DKK ", "%": "" };

export function fmtPrice(value, currency) {
  const digits = value >= 1000 ? 0 : 2;
  const num = value.toLocaleString("es-ES", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  if (currency === "%") return `${num} %`;
  const sym = CURRENCY_SYMBOL[currency] ?? `${currency} `;
  return currency === "USD" || currency === "€" || currency === "EUR" || currency === "JPY"
    ? `${num} ${sym}`.trim()
    : `${sym}${num}`;
}

export function fmtPct(value, { signed = true } = {}) {
  if (value === null || value === undefined) return null;
  const num = Math.abs(value).toLocaleString("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const sign = value > 0 ? (signed ? "+" : "") : value < 0 ? "−" : "";
  return `${sign}${num} %`;
}

export function fmtDateTime(iso) {
  return new Date(iso).toLocaleString("es-ES", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export const SIGNAL_META = {
  favorable: { icon: "▲", text: "Favorable" },
  neutral: { icon: "●", text: "Neutral" },
  desfavorable: { icon: "▼", text: "Desfavorable" },
};

export function signalBadge(label) {
  const meta = SIGNAL_META[label] ?? SIGNAL_META.neutral;
  return `<span class="badge ${label}"><span>${meta.icon}</span>${meta.text}</span>`;
}
