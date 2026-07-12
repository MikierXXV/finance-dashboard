// Conversión de divisa con tipos de cambio históricos diarios (base EUR).
// data/fx.json: { "USD": [["2021-01-04", 1.2251], ...], ... } = divisa por 1 EUR.

let fxSeries = null; // cur -> [[fecha, tipo], ...] ordenado por fecha

export async function loadFx() {
  if (fxSeries) return fxSeries;
  try {
    const resp = await fetch("data/fx.json", { cache: "no-cache" });
    fxSeries = resp.ok ? await resp.json() : {};
  } catch {
    fxSeries = {}; // sin FX el selector queda en "Original"
  }
  return fxSeries;
}

export function fxAvailable() {
  return fxSeries && Object.keys(fxSeries).length > 0;
}

/** Último tipo disponible en la fecha dada o antes (busqueda binaria). */
function rate(currency, date) {
  if (currency === "EUR") return 1;
  const series = fxSeries?.[currency];
  if (!series?.length) return null;
  if (!date) return series[series.length - 1][1];
  let lo = 0, hi = series.length - 1, best = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (series[mid][0] <= date) { best = series[mid][1]; lo = mid + 1; }
    else hi = mid - 1;
  }
  return best ?? series[0][1];
}

/**
 * Convierte un valor entre divisas usando el FX de la fecha (o el más reciente).
 * Devuelve null si la conversión no es posible; "%" nunca se convierte.
 */
export function convert(value, from, to, date = null) {
  if (from === to || from === "%" || to === "original") return value;
  const rFrom = rate(from, date);
  const rTo = rate(to, date);
  if (rFrom === null || rTo === null) return null;
  return (value / rFrom) * rTo;
}

// ------------------------------------------------------- preferencia de usuario

const PREF_KEY = "currency"; // "original" | "EUR" | "USD"

export function getCurrencyPref() {
  const v = localStorage.getItem(PREF_KEY);
  return v === "EUR" || v === "USD" ? v : "original";
}

export function setCurrencyPref(value) {
  localStorage.setItem(PREF_KEY, value);
}

/** Precio para mostrar de un activo según la preferencia: {value, currency}. */
export function displayPrice(asset, pref = getCurrencyPref()) {
  if (pref === "original" || asset.currency === "%" || asset.currency === pref || !fxAvailable()) {
    return { value: asset.price, currency: asset.currency };
  }
  const converted = convert(asset.price, asset.currency, pref, asset.asOf);
  if (converted === null) return { value: asset.price, currency: asset.currency };
  return { value: converted, currency: pref };
}
