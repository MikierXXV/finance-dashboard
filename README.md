# Panorama — Dashboard de mercados + Robo-Advisor

Dashboard estático de rentabilidades y señales técnicas de índices globales, ETFs UCITS,
renta fija, acciones, criptoactivos, mercados emergentes y materias primas, con un
robo-advisor educativo basado en un cuestionario de perfil de riesgo.

**Sin servidor y 100 % gratuito**: los datos se actualizan cada hora con GitHub Actions
y el sitio se sirve desde GitHub Pages.

## Cómo funciona

```
GitHub Actions (cron horario)
  └─ scripts/fetch_data.py
       ├─ Yahoo Finance (yfinance): histórico diario ~6 años de todos los activos
       ├─ CoinGecko: precio spot de las criptos (mercado 24/7)
       └─ genera data/summary.json + data/history/<id>.json
  └─ despliega el sitio estático + JSON en GitHub Pages (actions/deploy-pages)
```

El frontend (HTML + JS vanilla + ApexCharts, sin build) solo lee los JSON precomputados:
rentabilidades (1d / 1sem / 1m / 6m / 1a / YTD y anuales de los últimos 5 años) y
señales técnicas (SMA 50/200, RSI 14, momentum 3m, volatilidad 30d, drawdown).

## Desarrollo local

```bash
pip install -r scripts/requirements.txt
python scripts/fetch_data.py     # genera data/
python -m http.server 8000       # abre http://localhost:8000
```

## Añadir o quitar activos

Edita `scripts/assets_config.py`: cada entrada define id, nombre, ticker de Yahoo,
categoría y divisa. El dashboard y el advisor se adaptan automáticamente.

## Despliegue

1. Repo **público** en GitHub (minutos de Actions ilimitados y Pages gratis).
2. Settings → Pages → Source: **GitHub Actions**.
3. El workflow `.github/workflows/deploy.yml` se ejecuta cada hora, en cada push
   a `main` y manualmente desde la pestaña Actions.

## Fuentes de datos y límites

- **Yahoo Finance** vía `yfinance` (API no oficial): si fallara de forma sostenida,
  alternativas: Stooq o Alpha Vantage.
- **CoinGecko** (plan gratuito): una única llamada batch por ejecución, muy por
  debajo del límite (~30 req/min). Si falla, se usa el último cierre de Yahoo.
- Un activo que falle se omite de esa ejecución sin romper el resto.

## Aviso

Herramienta informativa y educativa. **No es asesoramiento financiero.** Las señales
técnicas describen la situación reciente, no predicen el futuro; las rentabilidades
pasadas no garantizan rentabilidades futuras.
