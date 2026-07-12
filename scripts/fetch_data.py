"""Descarga precios, calcula rentabilidades y señales técnicas y genera los JSON
que consume el dashboard estático.

Salida (relativa a la raíz del repo):
  data/summary.json        -> todos los activos con retornos, señales y sparkline
  data/history/<id>.json   -> serie diaria [fecha, cierre] de ~6 años por activo
  data/fx.json             -> tipos de cambio diarios frente al euro (selector divisa)
  data/news/<id>.json      -> titulares recientes del activo (Yahoo Finance RSS)
  data/info/<id>.json      -> ficha informativa: descripción, recorrido, composición
  data/meta.json           -> timestamp de generación y activos fallidos

Uso:  python scripts/fetch_data.py
"""

from __future__ import annotations

import json
import math
import sys
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

import pandas as pd
import requests
import yfinance as yf

sys.path.insert(0, str(Path(__file__).parent))
from assets_config import ASSETS, CATEGORIES, FX_CURRENCIES

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
HISTORY_DIR = DATA_DIR / "history"
NEWS_DIR = DATA_DIR / "news"
INFO_DIR = DATA_DIR / "info"

NOW = datetime.now(timezone.utc)
CURRENT_YEAR = NOW.year
# Necesitamos el cierre de fin del año CURRENT_YEAR-6 para calcular la
# rentabilidad anual de CURRENT_YEAR-5 (5 años completos + año en curso).
HISTORY_START = f"{CURRENT_YEAR - 6}-12-01"

COINGECKO_URL = "https://api.coingecko.com/api/v3/simple/price"


# ---------------------------------------------------------------- descarga

def download_all(tickers: list[str]) -> pd.DataFrame:
    """Descarga el histórico diario de todos los tickers en una sola llamada."""
    df = yf.download(
        tickers,
        start=HISTORY_START,
        interval="1d",
        auto_adjust=True,
        group_by="ticker",
        threads=True,
        progress=False,
    )
    return df


def extract_closes(batch: pd.DataFrame, ticker: str) -> pd.Series | None:
    """Serie de cierres ajustados de un ticker, sin NaN, indexada por fecha."""
    try:
        if isinstance(batch.columns, pd.MultiIndex):
            closes = batch[ticker]["Close"]
        else:  # un único ticker descargado
            closes = batch["Close"]
    except KeyError:
        return None
    closes = closes.dropna()
    if closes.empty:
        return None
    closes.index = pd.to_datetime(closes.index).tz_localize(None)
    return closes.sort_index()


def coingecko_spot_prices(ids: list[str]) -> dict[str, float]:
    """Precio spot EUR actual para las criptos (una llamada batch). Falla en silencio."""
    if not ids:
        return {}
    try:
        resp = requests.get(
            COINGECKO_URL,
            params={"ids": ",".join(ids), "vs_currencies": "eur"},
            timeout=15,
        )
        resp.raise_for_status()
        payload = resp.json()
        return {cid: float(v["eur"]) for cid, v in payload.items() if "eur" in v}
    except Exception as exc:  # noqa: BLE001 - el spot es opcional
        print(f"[warn] CoinGecko spot no disponible: {exc}")
        return {}


# ---------------------------------------------------------------- cálculos

def price_on_or_before(closes: pd.Series, target: datetime) -> float | None:
    """Último cierre disponible en la fecha objetivo o antes."""
    sub = closes.loc[:target]
    if sub.empty:
        return None
    return float(sub.iloc[-1])


def pct(a: float | None, b: float | None) -> float | None:
    """Retorno porcentual de b -> a (a = actual, b = base)."""
    if a is None or b is None or b == 0:
        return None
    return round((a / b - 1.0) * 100, 2)


def compute_returns(closes: pd.Series, last_price: float) -> dict:
    last_date = closes.index[-1].to_pydatetime()

    def back(days: int) -> float | None:
        return price_on_or_before(closes, last_date - timedelta(days=days))

    prev_close = float(closes.iloc[-2]) if len(closes) >= 2 else None
    ytd_base = price_on_or_before(closes, datetime(CURRENT_YEAR - 1, 12, 31))
    return {
        "d1": pct(last_price, prev_close),
        "w1": pct(last_price, back(7)),
        "m1": pct(last_price, back(30)),
        "m6": pct(last_price, back(182)),
        "y1": pct(last_price, back(365)),
        "ytd": pct(last_price, ytd_base),
    }


def compute_annual_returns(closes: pd.Series) -> dict[str, float | None]:
    """Rentabilidad de cada uno de los últimos 5 años naturales completos."""
    out: dict[str, float | None] = {}
    for year in range(CURRENT_YEAR - 5, CURRENT_YEAR):
        start = price_on_or_before(closes, datetime(year - 1, 12, 31))
        end = price_on_or_before(closes, datetime(year, 12, 31))
        # Evita valores engañosos si el activo no cotizaba aún ese año.
        first_available = closes.index[0].to_pydatetime()
        if first_available > datetime(year, 1, 31):
            out[str(year)] = None
        else:
            out[str(year)] = pct(end, start)
    return out


def rsi(closes: pd.Series, period: int = 14) -> float | None:
    if len(closes) < period + 1:
        return None
    delta = closes.diff()
    gain = delta.clip(lower=0).ewm(alpha=1 / period, adjust=False).mean()
    loss = (-delta.clip(upper=0)).ewm(alpha=1 / period, adjust=False).mean()
    last_loss = loss.iloc[-1]
    if last_loss == 0:
        return 100.0
    rs = gain.iloc[-1] / last_loss
    return round(100 - 100 / (1 + rs), 1)


def compute_signals(closes: pd.Series, last_price: float, returns: dict) -> dict:
    sma50 = float(closes.rolling(50).mean().iloc[-1]) if len(closes) >= 50 else None
    sma200 = float(closes.rolling(200).mean().iloc[-1]) if len(closes) >= 200 else None
    rsi14 = rsi(closes)

    mom3m = pct(last_price, price_on_or_before(closes, closes.index[-1].to_pydatetime() - timedelta(days=91)))

    vol30 = None
    if len(closes) >= 31:
        daily_ret = closes.pct_change().dropna().tail(30)
        if not daily_ret.empty:
            vol30 = round(float(daily_ret.std()) * math.sqrt(252) * 100, 1)

    window_max = float(closes.max())
    drawdown = round((last_price / window_max - 1.0) * 100, 1) if window_max else None

    # Puntuación agregada simple y transparente.
    score = 0
    if sma200 is not None:
        score += 1 if last_price > sma200 else -1
    if sma50 is not None and sma200 is not None:
        score += 1 if sma50 > sma200 else -1
    if mom3m is not None:
        score += 1 if mom3m > 0 else -1
    if rsi14 is not None:
        if rsi14 > 70:
            score -= 1  # sobrecompra
        elif rsi14 < 30:
            score += 1  # sobreventa: posible oportunidad de entrada

    label = "favorable" if score >= 2 else ("desfavorable" if score <= -2 else "neutral")

    return {
        "sma50": round(sma50, 2) if sma50 is not None else None,
        "sma200": round(sma200, 2) if sma200 is not None else None,
        "rsi14": rsi14,
        "mom3m": mom3m,
        "vol30": vol30,
        "drawdown": drawdown,
        "score": score,
        "label": label,
    }


def compute_track_record(closes: pd.Series, last_price: float) -> dict:
    """CAGR a 5 años y drawdown máximo del periodo, para la ficha informativa."""
    last_date = closes.index[-1].to_pydatetime()
    base = price_on_or_before(closes, last_date - timedelta(days=5 * 365))
    cagr5y = None
    if base and base > 0 and closes.index[0].to_pydatetime() <= last_date - timedelta(days=4 * 365):
        cagr5y = round(((last_price / base) ** (1 / 5) - 1) * 100, 2)
    max_dd = round(float((closes / closes.cummax() - 1.0).min()) * 100, 1)
    return {"cagr5y": cagr5y, "maxDrawdown": max_dd}


def sparkline(closes: pd.Series, points: int = 52) -> list[float]:
    """Últimos ~12 meses muestreados semanalmente para la mini-gráfica de la tabla."""
    last_date = closes.index[-1]
    year_ago = closes.loc[last_date - timedelta(days=365):]
    if year_ago.empty:
        year_ago = closes
    weekly = year_ago.resample("W").last().dropna()
    values = weekly.tail(points)
    return [round(float(v), 4) for v in values]


def history_records(closes: pd.Series) -> list[list]:
    return [[idx.strftime("%Y-%m-%d"), round(float(v), 4)] for idx, v in closes.items()]


# ---------------------------------------------------------------- fx

def build_fx(batch: pd.DataFrame) -> dict[str, list]:
    """Series diarias de tipos de cambio: unidades de divisa por 1 EUR."""
    fx = {}
    for cur in FX_CURRENCIES:
        closes = extract_closes(batch, f"EUR{cur}=X")
        if closes is None:
            print(f"[warn] sin tipo de cambio EUR/{cur}")
            continue
        fx[cur] = history_records(closes)
    return fx


# ---------------------------------------------------------------- noticias

NEWS_HEADERS = {"User-Agent": "Mozilla/5.0 (dashboard educativo)"}


def fetch_news(ticker: str, limit: int = 6) -> list[dict]:
    """Titulares recientes del ticker desde el RSS público de Yahoo Finance."""
    url = (
        "https://feeds.finance.yahoo.com/rss/2.0/headline"
        f"?s={ticker}&region=US&lang=en-US"
    )
    try:
        resp = requests.get(url, headers=NEWS_HEADERS, timeout=12)
        resp.raise_for_status()
        root = ET.fromstring(resp.content)
        items = []
        for item in root.iter("item"):
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            pub = (item.findtext("pubDate") or "").strip()
            if not title or not link:
                continue
            try:
                pub_iso = parsedate_to_datetime(pub).isoformat(timespec="seconds")
            except Exception:  # noqa: BLE001
                pub_iso = None
            items.append({"title": title, "link": link, "pubDate": pub_iso})
            if len(items) >= limit:
                break
        return items
    except Exception:  # noqa: BLE001 - las noticias son opcionales
        return []


# ---------------------------------------------------------------- ficha informativa

def fetch_composition(asset: dict) -> dict:
    """Composición (ETFs) o datos fundamentales (acciones) desde Yahoo. Opcional."""
    out: dict = {}
    try:
        ticker = yf.Ticker(asset["ticker"])
        if asset.get("kind") == "etf":
            fd = ticker.funds_data
            th = fd.top_holdings
            if th is not None and len(th):
                out["holdings"] = [
                    {"name": str(row.get("Name", idx)), "pct": round(float(row["Holding Percent"]) * 100, 2)}
                    for idx, row in th.iterrows()
                    if pd.notna(row.get("Holding Percent"))
                ]
            sw = fd.sector_weightings
            if sw:
                out["sectors"] = sorted(
                    ({"name": k, "pct": round(float(v) * 100, 2)} for k, v in sw.items() if v),
                    key=lambda s: -s["pct"],
                )
        elif asset.get("kind") == "stock":
            info = ticker.info or {}
            out["fundamentals"] = {
                "sector": info.get("sector"),
                "industry": info.get("industry"),
                "marketCap": info.get("marketCap"),
                "trailingPE": info.get("trailingPE"),
                "dividendYield": info.get("dividendYield"),
            }
    except Exception:  # noqa: BLE001 - la composición es opcional
        pass
    return out


# ---------------------------------------------------------------- principal

def build() -> int:
    DATA_DIR.mkdir(exist_ok=True)
    for d in (HISTORY_DIR, NEWS_DIR, INFO_DIR):
        d.mkdir(exist_ok=True)

    tickers = [a["ticker"] for a in ASSETS] + [f"EUR{c}=X" for c in FX_CURRENCIES]
    print(f"Descargando {len(tickers)} series (activos + FX) desde {HISTORY_START}...")
    batch = download_all(tickers)

    fx = build_fx(batch)
    (DATA_DIR / "fx.json").write_text(json.dumps(fx), encoding="utf-8")

    spot = coingecko_spot_prices([a["coingecko_id"] for a in ASSETS if a.get("coingecko_id")])

    # Noticias y composición en paralelo (opcionales, tolerantes a fallos).
    with ThreadPoolExecutor(max_workers=8) as pool:
        # news_ticker: equivalente cotizado en EE. UU. para activos cuyo RSS
        # europeo no devuelve titulares (UCITS).
        news_jobs = {a["id"]: pool.submit(fetch_news, a.get("news_ticker", a["ticker"])) for a in ASSETS}
        comp_jobs = {a["id"]: pool.submit(fetch_composition, a) for a in ASSETS if a.get("kind") in ("etf", "stock")}
        news = {aid: job.result() for aid, job in news_jobs.items()}
        composition = {aid: job.result() for aid, job in comp_jobs.items()}

    assets_out = []
    failures = []

    for asset in ASSETS:
        closes = extract_closes(batch, asset["ticker"])
        if closes is None or len(closes) < 30:
            print(f"[warn] sin datos para {asset['ticker']} ({asset['name']})")
            failures.append(asset["id"])
            continue

        last_price = float(closes.iloc[-1])
        cg_id = asset.get("coingecko_id")
        if cg_id and cg_id in spot:
            last_price = spot[cg_id]

        returns = compute_returns(closes, last_price)
        entry = {
            "id": asset["id"],
            "name": asset["name"],
            "ticker": asset["ticker"],
            "category": asset["category"],
            "currency": asset["currency"],
            "isYield": bool(asset.get("is_yield")),
            "price": round(last_price, 4),
            "asOf": closes.index[-1].strftime("%Y-%m-%d"),
            "returns": returns,
            "annual": compute_annual_returns(closes),
            "signals": compute_signals(closes, last_price, returns),
            "sparkline": sparkline(closes),
        }
        assets_out.append(entry)

        (HISTORY_DIR / f"{asset['id']}.json").write_text(
            json.dumps({"id": asset["id"], "series": history_records(closes)}),
            encoding="utf-8",
        )

        (NEWS_DIR / f"{asset['id']}.json").write_text(
            json.dumps({"id": asset["id"], "items": news.get(asset["id"], [])}, ensure_ascii=False),
            encoding="utf-8",
        )

        info = {
            "id": asset["id"],
            "name": asset["name"],
            "kind": asset.get("kind"),
            "category": asset["category"],
            "currency": asset["currency"],
            "description": asset.get("description", ""),
            "track": compute_track_record(closes, last_price),
            **composition.get(asset["id"], {}),
        }
        (INFO_DIR / f"{asset['id']}.json").write_text(
            json.dumps(info, ensure_ascii=False), encoding="utf-8"
        )

    summary = {
        "generatedAt": NOW.isoformat(timespec="seconds"),
        "categories": CATEGORIES,
        "assets": assets_out,
    }
    (DATA_DIR / "summary.json").write_text(
        json.dumps(summary, ensure_ascii=False), encoding="utf-8"
    )
    (DATA_DIR / "meta.json").write_text(
        json.dumps(
            {
                "generatedAt": NOW.isoformat(timespec="seconds"),
                "assetCount": len(assets_out),
                "failures": failures,
                "spotSource": "coingecko" if spot else "yahoo",
            }
        ),
        encoding="utf-8",
    )

    print(f"OK: {len(assets_out)} activos, {len(failures)} fallos {failures or ''}")
    # Solo fallamos el job si no hay datos suficientes para un dashboard útil.
    return 0 if len(assets_out) >= len(ASSETS) * 0.6 else 1


if __name__ == "__main__":
    start = time.time()
    code = build()
    print(f"Completado en {time.time() - start:.1f}s")
    sys.exit(code)
