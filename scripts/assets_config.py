"""Universo de activos del dashboard.

Cada activo: id (slug usado en data/history/<id>.json), nombre legible,
ticker de Yahoo Finance (o id de CoinGecko para cripto), categoría y divisa
en la que cotiza. Para ampliar el dashboard basta con añadir entradas aquí.
"""

# Categorías mostradas como tabs en el dashboard, en este orden.
CATEGORIES = {
    "indices": "Índices globales",
    "etfs": "ETFs UCITS",
    "renta_fija": "Renta fija",
    "acciones": "Acciones",
    "cripto": "Criptoactivos",
    "emergentes": "Emergentes y sectoriales",
    "materias_primas": "Materias primas",
}

# source: "yahoo" | "coingecko"
ASSETS = [
    # --- Índices globales ---
    {"id": "sp500", "name": "S&P 500", "ticker": "^GSPC", "category": "indices", "currency": "USD", "source": "yahoo"},
    {"id": "nasdaq100", "name": "Nasdaq 100", "ticker": "^NDX", "category": "indices", "currency": "USD", "source": "yahoo"},
    {"id": "msci-world", "name": "MSCI World (URTH)", "ticker": "URTH", "category": "indices", "currency": "USD", "source": "yahoo"},
    {"id": "eurostoxx50", "name": "Euro Stoxx 50", "ticker": "^STOXX50E", "category": "indices", "currency": "EUR", "source": "yahoo"},
    {"id": "nikkei225", "name": "Nikkei 225", "ticker": "^N225", "category": "indices", "currency": "JPY", "source": "yahoo"},

    # --- ETFs UCITS (renta variable, acumulación) ---
    {"id": "vwce", "name": "Vanguard FTSE All-World (VWCE)", "ticker": "VWCE.DE", "category": "etfs", "currency": "EUR", "source": "yahoo"},
    {"id": "sxr8", "name": "iShares Core S&P 500 (SXR8)", "ticker": "SXR8.DE", "category": "etfs", "currency": "EUR", "source": "yahoo"},
    {"id": "exsa", "name": "iShares Stoxx Europe 600 (EXSA)", "ticker": "EXSA.DE", "category": "etfs", "currency": "EUR", "source": "yahoo"},

    # --- Renta fija ---
    {"id": "vagf", "name": "Vanguard Global Aggregate Bond (VAGF)", "ticker": "VAGF.DE", "category": "renta_fija", "currency": "EUR", "source": "yahoo"},
    {"id": "sxrq", "name": "iShares EUR Govt Bond 7-10y (SXRQ)", "ticker": "SXRQ.DE", "category": "renta_fija", "currency": "EUR", "source": "yahoo"},
    {"id": "tlt", "name": "iShares US Treasury 20y+ (TLT)", "ticker": "TLT", "category": "renta_fija", "currency": "USD", "source": "yahoo"},
    {"id": "xeon", "name": "Xtrackers Overnight EUR (XEON, monetario)", "ticker": "XEON.DE", "category": "renta_fija", "currency": "EUR", "source": "yahoo"},
    {"id": "us10y", "name": "Bono USA 10 años (rendimiento %)", "ticker": "^TNX", "category": "renta_fija", "currency": "%", "source": "yahoo", "is_yield": True},
    {"id": "tbill13w", "name": "Letra USA 13 semanas (rendimiento %)", "ticker": "^IRX", "category": "renta_fija", "currency": "%", "source": "yahoo", "is_yield": True},

    # --- Acciones relevantes ---
    {"id": "apple", "name": "Apple", "ticker": "AAPL", "category": "acciones", "currency": "USD", "source": "yahoo"},
    {"id": "microsoft", "name": "Microsoft", "ticker": "MSFT", "category": "acciones", "currency": "USD", "source": "yahoo"},
    {"id": "nvidia", "name": "Nvidia", "ticker": "NVDA", "category": "acciones", "currency": "USD", "source": "yahoo"},
    {"id": "alphabet", "name": "Alphabet (Google)", "ticker": "GOOGL", "category": "acciones", "currency": "USD", "source": "yahoo"},
    {"id": "amazon", "name": "Amazon", "ticker": "AMZN", "category": "acciones", "currency": "USD", "source": "yahoo"},
    {"id": "asml", "name": "ASML", "ticker": "ASML.AS", "category": "acciones", "currency": "EUR", "source": "yahoo"},
    {"id": "novo-nordisk", "name": "Novo Nordisk", "ticker": "NOVO-B.CO", "category": "acciones", "currency": "DKK", "source": "yahoo"},
    {"id": "tsmc", "name": "TSMC (ADR)", "ticker": "TSM", "category": "acciones", "currency": "USD", "source": "yahoo"},

    # --- Criptoactivos ---
    # Histórico vía Yahoo (5+ años); el precio spot se refresca con una llamada
    # batch a CoinGecko usando coingecko_id (mercado 24/7, dato más fresco).
    {"id": "bitcoin", "name": "Bitcoin", "ticker": "BTC-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "bitcoin"},
    {"id": "ethereum", "name": "Ethereum", "ticker": "ETH-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "ethereum"},
    {"id": "solana", "name": "Solana", "ticker": "SOL-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "solana"},
    {"id": "bnb", "name": "BNB", "ticker": "BNB-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "binancecoin"},
    {"id": "xrp", "name": "XRP", "ticker": "XRP-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "ripple"},

    # --- Emergentes y sectoriales ---
    {"id": "em-global", "name": "iShares Core MSCI EM (EIMI)", "ticker": "EIMI.L", "category": "emergentes", "currency": "USD", "source": "yahoo"},
    {"id": "india", "name": "iShares MSCI India (INDA)", "ticker": "INDA", "category": "emergentes", "currency": "USD", "source": "yahoo"},
    {"id": "china", "name": "iShares MSCI China (MCHI)", "ticker": "MCHI", "category": "emergentes", "currency": "USD", "source": "yahoo"},
    {"id": "china-tech", "name": "KraneShares China Internet (KWEB)", "ticker": "KWEB", "category": "emergentes", "currency": "USD", "source": "yahoo"},
    {"id": "brasil", "name": "iShares MSCI Brazil (EWZ)", "ticker": "EWZ", "category": "emergentes", "currency": "USD", "source": "yahoo"},
    {"id": "semiconductores", "name": "VanEck Semiconductor (SMH)", "ticker": "SMH", "category": "emergentes", "currency": "USD", "source": "yahoo"},
    {"id": "energia-limpia", "name": "iShares Clean Energy (ICLN)", "ticker": "ICLN", "category": "emergentes", "currency": "USD", "source": "yahoo"},
    {"id": "salud", "name": "Health Care SPDR (XLV)", "ticker": "XLV", "category": "emergentes", "currency": "USD", "source": "yahoo"},

    # --- Materias primas ---
    {"id": "oro", "name": "Oro (GLD)", "ticker": "GLD", "category": "materias_primas", "currency": "USD", "source": "yahoo"},
    {"id": "plata", "name": "Plata (SLV)", "ticker": "SLV", "category": "materias_primas", "currency": "USD", "source": "yahoo"},
]
