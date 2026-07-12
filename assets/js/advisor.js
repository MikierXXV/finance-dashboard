// Robo-advisor: cuestionario de riesgo -> perfil -> cartera orientativa,
// matizada con las señales técnicas precomputadas del dashboard.

import { loadSummary, fmtDateTime, fmtPct, signalBadge } from "./data.js";
import { renderAllocationDonut, rerenderAll, seriesPalette } from "./charts.js";

// ------------------------------------------------------------------ cuestionario

const QUESTIONS = [
  {
    text: "¿Cuál es tu horizonte de inversión? (¿cuándo necesitarás el dinero?)",
    options: [
      { label: "Menos de 2 años", points: 1 },
      { label: "Entre 2 y 5 años", points: 2 },
      { label: "Entre 5 y 10 años", points: 4 },
      { label: "Más de 10 años", points: 5 },
    ],
  },
  {
    text: "Tu cartera cae un 20 % en unos meses. ¿Qué haces?",
    options: [
      { label: "Vendo todo: no soporto seguir perdiendo", points: 1 },
      { label: "Vendo una parte para reducir el riesgo", points: 2 },
      { label: "Mantengo y espero la recuperación", points: 4 },
      { label: "Compro más aprovechando los precios bajos", points: 5 },
    ],
  },
  {
    text: "¿Cuál es tu experiencia invirtiendo?",
    options: [
      { label: "Ninguna: sería mi primera inversión", points: 1 },
      { label: "Básica: depósitos, algún fondo", points: 2 },
      { label: "Media: fondos indexados, acciones", points: 4 },
      { label: "Alta: derivados, cripto, gestión activa", points: 5 },
    ],
  },
  {
    text: "¿Cuál es tu objetivo principal?",
    options: [
      { label: "Preservar el capital (no perder)", points: 1 },
      { label: "Batir a la inflación con poco riesgo", points: 2 },
      { label: "Crecimiento a largo plazo", points: 4 },
      { label: "Máximo crecimiento, asumo caídas fuertes", points: 5 },
    ],
  },
  {
    text: "¿Qué parte de tus ahorros totales invertirías?",
    options: [
      { label: "Más del 75 %", points: 1 },
      { label: "Entre el 50 % y el 75 %", points: 2 },
      { label: "Entre el 25 % y el 50 %", points: 4 },
      { label: "Menos del 25 % (tengo buen colchón)", points: 5 },
    ],
  },
  {
    text: "¿Cómo son tus ingresos?",
    options: [
      { label: "Inestables o sin ingresos ahora mismo", points: 1 },
      { label: "Variables (autónomo, comisiones…)", points: 2 },
      { label: "Estables", points: 4 },
      { label: "Muy estables y con fondo de emergencia", points: 5 },
    ],
  },
];

// ------------------------------------------------------------------ perfiles

// Bloques de la cartera. Cada uno se mapea a activos reales del dashboard
// (representative = id del activo cuyas señales matizan la recomendación).
const BUCKETS = {
  rv_global: { label: "Renta variable global", representative: "vwce", picks: ["vwce", "sxr8"] },
  rv_em: { label: "Mercados emergentes", representative: "em-global", picks: ["em-global", "india"] },
  renta_fija: { label: "Renta fija", representative: "vagf", picks: ["vagf", "sxrq"] },
  monetario: { label: "Monetario / letras", representative: "xeon", picks: ["xeon"] },
  oro: { label: "Oro", representative: "oro", picks: ["oro"] },
  cripto: { label: "Criptoactivos", representative: "bitcoin", picks: ["bitcoin", "ethereum"] },
};

const PROFILES = [
  {
    min: 6, max: 11, name: "Conservador",
    desc: "Prioriza no perder: la mayor parte en renta fija y monetario, con una pequeña exposición a bolsa para batir a la inflación.",
    alloc: { rv_global: 15, rv_em: 0, renta_fija: 50, monetario: 30, oro: 5, cripto: 0 },
  },
  {
    min: 12, max: 16, name: "Moderado",
    desc: "Acepta oscilaciones suaves a cambio de algo más de rentabilidad. La renta fija sigue siendo el ancla de la cartera.",
    alloc: { rv_global: 35, rv_em: 5, renta_fija: 35, monetario: 15, oro: 8, cripto: 2 },
  },
  {
    min: 17, max: 21, name: "Equilibrado",
    desc: "Mitad crecimiento, mitad estabilidad: bolsa global como motor y renta fija como amortiguador de las caídas.",
    alloc: { rv_global: 50, rv_em: 10, renta_fija: 25, monetario: 5, oro: 5, cripto: 5 },
  },
  {
    min: 22, max: 26, name: "Dinámico",
    desc: "Busca crecimiento a largo plazo y tolera caídas fuertes por el camino. Predomina la renta variable, con emergentes y algo de cripto.",
    alloc: { rv_global: 60, rv_em: 15, renta_fija: 10, monetario: 0, oro: 5, cripto: 10 },
  },
  {
    min: 27, max: 30, name: "Agresivo",
    desc: "Máximo crecimiento con máxima volatilidad: casi todo en renta variable global y emergente, más una posición notable en cripto.",
    alloc: { rv_global: 65, rv_em: 20, renta_fija: 0, monetario: 0, oro: 0, cripto: 15 },
  },
];

// ------------------------------------------------------------------ estado

let summary = null;
let step = 0;
const answers = [];

// ------------------------------------------------------------------ quiz UI

function renderProgress() {
  document.getElementById("quiz-progress").innerHTML = QUESTIONS
    .map((_, i) => `<span class="${i < step ? "done" : ""}"></span>`)
    .join("");
}

function renderStep() {
  renderProgress();
  const q = QUESTIONS[step];
  const body = document.getElementById("quiz-body");
  body.innerHTML = `
    <div class="quiz-step">
      <div class="quiz-question">${step + 1}. ${q.text}</div>
      <div class="quiz-options">
        ${q.options.map((o, i) => `<button data-i="${i}">${o.label}</button>`).join("")}
      </div>
      ${step > 0 ? `<button class="quiz-back" id="quiz-back">← Volver a la pregunta anterior</button>` : ""}
    </div>
  `;
  body.querySelectorAll(".quiz-options button").forEach((btn) => {
    btn.addEventListener("click", () => {
      answers[step] = q.options[Number(btn.dataset.i)].points;
      step += 1;
      if (step >= QUESTIONS.length) showResult();
      else renderStep();
    });
  });
  document.getElementById("quiz-back")?.addEventListener("click", () => {
    step -= 1;
    renderStep();
  });
}

// ------------------------------------------------------------------ resultado

function currentProfile() {
  const score = answers.reduce((a, b) => a + b, 0);
  return PROFILES.find((p) => score >= p.min && score <= p.max) ?? PROFILES[0];
}

function assetById(id) {
  return summary?.assets.find((a) => a.id === id) ?? null;
}

function timingAdvice(asset) {
  if (!asset) return "Sin datos de mercado en este momento.";
  const s = asset.signals;
  if (s.label === "favorable") {
    let text = "Tendencia alcista confirmada: momento razonable para aportar.";
    if (s.rsi14 !== null && s.rsi14 > 70) {
      text = "Tendencia alcista, pero con RSI en sobrecompra: mejor entrar escalonadamente (DCA) que de golpe.";
    }
    return text;
  }
  if (s.label === "desfavorable") {
    let text = "Tendencia bajista: prudencia; si aportas, hazlo de forma escalonada y con vista a largo plazo.";
    if (s.rsi14 !== null && s.rsi14 < 30) {
      text = "Caída fuerte con RSI en sobreventa: históricamente zona de oportunidad para entradas graduales, aunque puede seguir cayendo.";
    }
    return text;
  }
  return "Sin tendencia clara: la aportación periódica (DCA) evita acertar con el momento exacto.";
}

function showResult() {
  document.getElementById("quiz-card").classList.add("hidden");
  const section = document.getElementById("result-section");
  section.classList.remove("hidden");

  const profile = currentProfile();
  document.getElementById("profile-name").textContent = profile.name;
  document.getElementById("profile-desc").textContent =
    `${profile.desc} (puntuación: ${answers.reduce((a, b) => a + b, 0)} sobre 30)`;

  drawAllocation(profile);
  renderRecommendations(profile);
  window.scrollTo({ top: 0 });
}

function activeBuckets(profile) {
  return Object.entries(profile.alloc).filter(([, pct]) => pct > 0);
}

function drawAllocation(profile) {
  const entries = activeBuckets(profile);
  const palette = seriesPalette();
  renderAllocationDonut("alloc-chart", {
    labels: entries.map(([key]) => BUCKETS[key].label),
    values: entries.map(([, pct]) => pct),
    colors: entries.map((_, i) => palette[i % palette.length]),
  });

  document.getElementById("alloc-table").innerHTML = entries
    .map(([key, pct], i) => `
      <tr>
        <td><span class="dot" style="background:${palette[i % palette.length]}"></span>${BUCKETS[key].label}</td>
        <td>${pct} %</td>
      </tr>`)
    .join("");
}

function renderRecommendations(profile) {
  const list = document.getElementById("reco-list");
  list.innerHTML = activeBuckets(profile)
    .map(([key, pct]) => {
      const bucket = BUCKETS[key];
      const rep = assetById(bucket.representative);
      const picks = bucket.picks
        .map((id) => assetById(id))
        .filter(Boolean)
        .map((a) => `${a.name}${a.returns.y1 !== null ? ` (${fmtPct(a.returns.y1)} en 1 año)` : ""}`)
        .join(" · ");
      const badge = rep ? signalBadge(rep.signals.label) : "";
      return `
        <div class="reco">
          <div class="head">
            <span class="pct-chip">${pct} %</span>
            <b>${bucket.label}</b>
            ${badge}
          </div>
          <p><b>Instrumentos del dashboard:</b> ${picks || "—"}</p>
          <p>${timingAdvice(rep)}</p>
        </div>`;
    })
    .join("");
}

// ------------------------------------------------------------------ init

function setupThemeToggle() {
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", root.dataset.theme);
    rerenderAll();
    if (!document.getElementById("result-section").classList.contains("hidden")) {
      drawAllocation(currentProfile());
    }
  });
}

async function init() {
  setupThemeToggle();
  document.getElementById("restart").addEventListener("click", () => {
    step = 0;
    answers.length = 0;
    document.getElementById("result-section").classList.add("hidden");
    document.getElementById("quiz-card").classList.remove("hidden");
    renderStep();
  });

  renderStep();

  try {
    summary = await loadSummary();
    document.getElementById("updated-at").textContent = `Actualizado: ${fmtDateTime(summary.generatedAt)}`;
  } catch {
    // El cuestionario funciona igualmente; solo faltarán las señales de mercado.
    summary = null;
  }
}

init();
