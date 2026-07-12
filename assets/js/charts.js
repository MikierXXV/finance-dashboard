// Fábrica de gráficos ApexCharts, consciente del tema claro/oscuro.
// Todos los gráficos se registran para poder re-renderizarse al cambiar el tema.

const registry = new Map(); // elementId -> { build }

export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function seriesPalette() {
  return [1, 2, 3, 4, 5, 6].map((i) => cssVar(`--series-${i}`));
}

function baseOptions() {
  const ink2 = cssVar("--ink-2");
  const muted = cssVar("--muted");
  const grid = cssVar("--grid");
  const isDark = document.documentElement.dataset.theme !== "light";
  return {
    chart: {
      fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      foreColor: muted,
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: true, speed: 450 },
      background: "transparent",
    },
    grid: {
      borderColor: grid,
      strokeDashArray: 0, // rejilla siempre sólida (hairline)
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    tooltip: { theme: isDark ? "dark" : "light" },
    dataLabels: { enabled: false },
    _ink2: ink2,
  };
}

function mount(elementId, buildOptions) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const existing = registry.get(elementId);
  if (existing?.chart) existing.chart.destroy();
  const chart = new ApexCharts(el, buildOptions());
  chart.render();
  registry.set(elementId, { chart, buildOptions });
}

export function rerenderAll() {
  for (const [elementId, { buildOptions }] of registry) {
    mount(elementId, buildOptions);
  }
}

// --------------------------------------------------------- sparkline de tabla

export function sparklineOptions(values) {
  const color = cssVar("--series-1");
  return {
    chart: { type: "line", height: 34, width: 110, sparkline: { enabled: true }, animations: { enabled: false } },
    series: [{ data: values }],
    stroke: { width: 1.6, curve: "smooth" },
    colors: [color],
    tooltip: { enabled: false },
  };
}

// --------------------------------------------------------- área con degradado

export function renderAreaChart(elementId, { name, series, currency }) {
  mount(elementId, () => {
    const base = baseOptions();
    const color = cssVar("--series-1");
    return {
      ...base,
      chart: { ...base.chart, type: "area", height: 320 },
      series: [{ name, data: series }],
      colors: [color],
      stroke: { width: 2, curve: "straight" },
      fill: {
        type: "gradient",
        gradient: { shadeIntensity: 0.9, opacityFrom: 0.32, opacityTo: 0.02 },
      },
      xaxis: {
        type: "datetime",
        tooltip: { enabled: false },
        axisBorder: { color: cssVar("--baseline") },
        axisTicks: { color: cssVar("--baseline") },
        labels: { datetimeUTC: false },
      },
      yaxis: {
        labels: {
          formatter: (v) => v.toLocaleString("es-ES", { maximumFractionDigits: v < 10 ? 2 : 0 }),
        },
      },
      tooltip: {
        ...base.tooltip,
        x: { format: "dd MMM yyyy" },
        y: {
          formatter: (v) =>
            `${v.toLocaleString("es-ES", { maximumFractionDigits: 2 })}${currency === "%" ? " %" : " " + currency}`,
        },
      },
    };
  });
}

// --------------------------------------------------------- barras anuales

export function renderAnnualBars(elementId, annual) {
  const years = Object.keys(annual).sort();
  const values = years.map((y) => annual[y]);
  mount(elementId, () => {
    const base = baseOptions();
    const up = cssVar("--up");
    const down = cssVar("--down");
    return {
      ...base,
      chart: { ...base.chart, type: "bar", height: 190 },
      series: [{ name: "Rentabilidad", data: values }],
      plotOptions: {
        bar: { borderRadius: 4, borderRadiusApplication: "end", columnWidth: "55%",
               colors: { ranges: [
                 { from: -1000, to: 0, color: down },
                 { from: 0, to: 10000, color: up },
               ] } },
      },
      xaxis: { categories: years, axisBorder: { color: cssVar("--baseline") }, axisTicks: { show: false } },
      yaxis: { labels: { formatter: (v) => `${Math.round(v)} %` } },
      tooltip: { ...base.tooltip, y: { formatter: (v) => (v === null ? "sin datos" : `${v.toLocaleString("es-ES")} %`) } },
    };
  });
}

// --------------------------------------------------------- comparador base 100

export function renderCompareChart(elementId, seriesList) {
  mount(elementId, () => {
    const base = baseOptions();
    return {
      ...base,
      chart: { ...base.chart, type: "line", height: 340 },
      series: seriesList.map((s) => ({ name: s.name, data: s.data })),
      colors: seriesList.map((s) => s.color),
      stroke: { width: 2, curve: "straight" },
      legend: { show: true, position: "top", horizontalAlign: "left", labels: { colors: base._ink2 } },
      xaxis: {
        type: "datetime",
        tooltip: { enabled: false },
        axisBorder: { color: cssVar("--baseline") },
        labels: { datetimeUTC: false },
      },
      yaxis: { labels: { formatter: (v) => Math.round(v) } },
      tooltip: {
        ...base.tooltip,
        x: { format: "dd MMM yyyy" },
        y: { formatter: (v) => `${v.toLocaleString("es-ES", { maximumFractionDigits: 1 })} (base 100)` },
      },
      annotations: {
        yaxis: [{ y: 100, borderColor: cssVar("--baseline"), strokeDashArray: 0 }],
      },
    };
  });
}

// --------------------------------------------------------- donut de cartera

export function renderAllocationDonut(elementId, { labels, values, colors }) {
  mount(elementId, () => {
    const base = baseOptions();
    return {
      ...base,
      chart: { ...base.chart, type: "donut", height: 300 },
      series: values,
      labels,
      colors,
      stroke: { width: 2, colors: [cssVar("--surface")] }, // separación de 2px entre segmentos
      legend: { show: true, position: "bottom", labels: { colors: base._ink2 } },
      dataLabels: {
        enabled: true,
        formatter: (v) => `${Math.round(v)} %`,
        style: { fontSize: "12px", fontWeight: 600 },
        dropShadow: { enabled: false },
      },
      plotOptions: { pie: { donut: { size: "62%" } } },
      tooltip: { ...base.tooltip, y: { formatter: (v) => `${v} %` } },
    };
  });
}

// --------------------------------------------------------- sparklines (sin registro)

const sparkCharts = [];

export function renderSparkline(el, values) {
  const chart = new ApexCharts(el, sparklineOptions(values));
  chart.render();
  sparkCharts.push({ chart, el, values });
}

export function destroySparklines() {
  for (const { chart } of sparkCharts) chart.destroy();
  sparkCharts.length = 0;
}

export function rerenderSparklines() {
  const snapshot = sparkCharts.map(({ el, values }) => ({ el, values }));
  destroySparklines();
  for (const { el, values } of snapshot) {
    if (document.body.contains(el)) renderSparkline(el, values);
  }
}
