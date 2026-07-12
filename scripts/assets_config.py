"""Universo de activos del dashboard.

Cada activo: id (slug usado en data/history/<id>.json), nombre legible,
ticker de Yahoo Finance, categoría, divisa en la que cotiza, kind
(etf | stock | index | crypto | yield) y una descripción en español que
alimenta la ficha informativa. Para ampliar el dashboard basta con añadir
entradas aquí.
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

# Divisas (además de EUR) presentes en el universo; se descarga su histórico
# frente al euro para el selector de divisa. Ticker Yahoo: EUR<XXX>=X.
FX_CURRENCIES = ["USD", "JPY", "DKK"]

ASSETS = [
    # --- Índices globales ---
    {"id": "sp500", "name": "S&P 500", "ticker": "^GSPC", "category": "indices", "currency": "USD", "source": "yahoo", "kind": "index",
     "description": "Índice de las 500 mayores empresas cotizadas de Estados Unidos, ponderado por capitalización. Es la referencia mundial de la renta variable: representa en torno al 80 % del mercado bursátil estadounidense. No se puede comprar directamente, pero multitud de fondos y ETFs lo replican a bajo coste."},
    {"id": "nasdaq100", "name": "Nasdaq 100", "ticker": "^NDX", "category": "indices", "currency": "USD", "source": "yahoo", "kind": "index",
     "description": "Índice de las 100 mayores empresas no financieras del Nasdaq, dominado por tecnología (Apple, Microsoft, Nvidia…). Históricamente más rentable que el S&P 500 a largo plazo, pero también notablemente más volátil: sus caídas en mercados bajistas suelen ser más profundas."},
    {"id": "msci-world", "name": "MSCI World (URTH)", "ticker": "URTH", "category": "indices", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF de iShares que replica el índice MSCI World: unas 1.400 empresas de gran y mediana capitalización de 23 países desarrollados. Es la forma más sencilla de seguir la bolsa mundial desarrollada en un solo instrumento; EE. UU. pesa alrededor del 70 %."},
    {"id": "eurostoxx50", "name": "Euro Stoxx 50", "ticker": "^STOXX50E", "category": "indices", "currency": "EUR", "source": "yahoo", "kind": "index",
     "description": "Índice de las 50 mayores empresas de la zona euro (ASML, LVMH, SAP, Iberdrola…). Es la referencia de la bolsa europea en euros, sin riesgo de divisa para un inversor español. Más concentrado sectorialmente que los índices globales."},
    {"id": "nikkei225", "name": "Nikkei 225", "ticker": "^N225", "category": "indices", "currency": "JPY", "source": "yahoo", "kind": "index",
     "description": "Principal índice de la bolsa japonesa: 225 grandes compañías cotizadas en Tokio (Toyota, Sony, SoftBank…). Cotiza en yenes, por lo que para un inversor en euros el tipo de cambio puede sumar o restar de forma apreciable a la rentabilidad."},

    # --- ETFs UCITS (renta variable, acumulación) ---
    {"id": "vwce", "news_ticker": "VT", "name": "Vanguard FTSE All-World (VWCE)", "ticker": "VWCE.DE", "category": "etfs", "currency": "EUR", "source": "yahoo", "kind": "etf",
     "description": "ETF UCITS de acumulación que replica el índice FTSE All-World: más de 3.500 empresas de países desarrollados y emergentes, todo el mercado mundial en un solo fondo. Es uno de los pilares clásicos de las carteras indexadas europeas por su diversificación máxima y coste bajo (TER 0,22 %)."},
    {"id": "sxr8", "news_ticker": "VOO", "name": "iShares Core S&P 500 (SXR8)", "ticker": "SXR8.DE", "category": "etfs", "currency": "EUR", "source": "yahoo", "kind": "etf",
     "description": "ETF UCITS de acumulación que replica el S&P 500 con un coste mínimo (TER 0,07 %). Permite a un inversor europeo exponerse a las 500 grandes de EE. UU. cotizando en euros, aunque el riesgo dólar/euro sigue presente porque los activos subyacentes están en dólares."},
    {"id": "exsa", "news_ticker": "IEUR", "name": "iShares Stoxx Europe 600 (EXSA)", "ticker": "EXSA.DE", "category": "etfs", "currency": "EUR", "source": "yahoo", "kind": "etf",
     "description": "ETF UCITS que replica el Stoxx Europe 600: 600 empresas grandes, medianas y pequeñas de 17 países europeos. Es la exposición amplia a Europa (incluye Reino Unido y Suiza, no solo zona euro), con reparto de dividendos."},

    # --- Renta fija ---
    {"id": "vagf", "news_ticker": "BNDW", "name": "Vanguard Global Aggregate Bond (VAGF)", "ticker": "VAGF.DE", "category": "renta_fija", "currency": "EUR", "source": "yahoo", "kind": "etf",
     "description": "ETF UCITS de bonos globales de alta calidad (gobiernos y empresas investment grade de todo el mundo), con la divisa cubierta a euros. Es el bloque de renta fija \"todo en uno\" típico de una cartera indexada: amortigua las caídas de la bolsa a cambio de menor rentabilidad esperada."},
    {"id": "sxrq", "news_ticker": "IEF", "name": "iShares EUR Govt Bond 7-10y (SXRQ)", "ticker": "SXRQ.DE", "category": "renta_fija", "currency": "EUR", "source": "yahoo", "kind": "etf",
     "description": "ETF UCITS de deuda pública de la zona euro con vencimientos de 7 a 10 años (Alemania, Francia, Italia, España…). Sensibilidad media-alta a los tipos de interés: sube cuando los tipos bajan y viceversa. Sin riesgo de divisa para un inversor en euros."},
    {"id": "tlt", "name": "iShares US Treasury 20y+ (TLT)", "ticker": "TLT", "category": "renta_fija", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF estadounidense de bonos del Tesoro de EE. UU. a más de 20 años. Al ser deuda de muy largo plazo, es extremadamente sensible a los tipos de interés: puede moverse como una acción volátil. Se usa como apuesta a bajadas de tipos o como refugio en recesiones."},
    {"id": "xeon", "news_ticker": "BIL", "name": "Xtrackers Overnight EUR (XEON, monetario)", "ticker": "XEON.DE", "category": "renta_fija", "currency": "EUR", "source": "yahoo", "kind": "etf",
     "description": "ETF monetario que replica el tipo de interés a un día de la zona euro (€STR). Es el equivalente en ETF a tener el dinero \"aparcado\" cobrando el tipo del BCE: volatilidad casi nula, la alternativa líquida a letras y depósitos."},
    {"id": "us10y", "name": "Bono USA 10 años (rendimiento %)", "ticker": "^TNX", "category": "renta_fija", "currency": "%", "source": "yahoo", "kind": "yield",
     "description": "Rendimiento (TIR) del bono del Tesoro de EE. UU. a 10 años, expresado en porcentaje. No es un activo comprable, sino la referencia mundial del precio del dinero a largo plazo: cuando sube, la renta fija existente baja de precio y las bolsas suelen sufrir; cuando baja, ocurre lo contrario."},
    {"id": "tbill13w", "news_ticker": "BIL", "name": "Letra USA 13 semanas (rendimiento %)", "ticker": "^IRX", "category": "renta_fija", "currency": "%", "source": "yahoo", "kind": "yield",
     "description": "Rendimiento de las letras del Tesoro de EE. UU. a 13 semanas, en porcentaje. Sirve como proxy del tipo de interés a corto plazo (muy ligado a la Fed) y como referencia de lo que renta el efectivo sin riesgo en dólares — el análogo americano de nuestras letras del Tesoro."},

    # --- Acciones relevantes ---
    {"id": "apple", "name": "Apple", "ticker": "AAPL", "category": "acciones", "currency": "USD", "source": "yahoo", "kind": "stock",
     "description": "La mayor empresa de consumo tecnológico del mundo: iPhone, Mac, iPad y un ecosistema de servicios (App Store, iCloud) de márgenes crecientes. Su foso competitivo es la fidelidad a su ecosistema; su riesgo, la dependencia del iPhone y de la cadena de suministro asiática."},
    {"id": "microsoft", "name": "Microsoft", "ticker": "MSFT", "category": "acciones", "currency": "USD", "source": "yahoo", "kind": "stock",
     "description": "Gigante del software empresarial: Windows, Office 365, la nube Azure (n.º 2 mundial) y una posición de liderazgo en IA por su alianza con OpenAI. Negocio muy diversificado y recurrente por suscripciones, considerado uno de los valores de mayor calidad del mercado."},
    {"id": "nvidia", "name": "Nvidia", "ticker": "NVDA", "category": "acciones", "currency": "USD", "source": "yahoo", "kind": "stock",
     "description": "Diseñador de las GPUs que dominan la computación de inteligencia artificial (más del 80 % del mercado de chips de IA). Ha sido la gran beneficiada del boom de la IA generativa. Crecimiento explosivo pero valoración exigente y alta sensibilidad al ciclo de inversión en centros de datos."},
    {"id": "alphabet", "name": "Alphabet (Google)", "ticker": "GOOGL", "category": "acciones", "currency": "USD", "source": "yahoo", "kind": "stock",
     "description": "Matriz de Google: buscador, YouTube, Android, la nube Google Cloud y los modelos de IA Gemini. Su negocio principal sigue siendo la publicidad digital (~75 % de ingresos). Riesgos: presión regulatoria antimonopolio y la competencia de la IA en la búsqueda."},
    {"id": "amazon", "name": "Amazon", "ticker": "AMZN", "category": "acciones", "currency": "USD", "source": "yahoo", "kind": "stock",
     "description": "Líder mundial del comercio electrónico y, sobre todo, de la nube: AWS es el mayor proveedor cloud del mundo y genera la mayor parte del beneficio. También crece en publicidad y logística. Acción cíclica ligada al consumo y a la inversión tecnológica de las empresas."},
    {"id": "asml", "name": "ASML", "ticker": "ASML.AS", "category": "acciones", "currency": "EUR", "source": "yahoo", "kind": "stock",
     "description": "Empresa neerlandesa con el monopolio mundial de la litografía EUV, la máquina imprescindible para fabricar los chips más avanzados (TSMC, Samsung e Intel son sus clientes). Es la joya tecnológica europea; su riesgo principal son las restricciones de exportación a China y el ciclo de semiconductores."},
    {"id": "novo-nordisk", "name": "Novo Nordisk", "ticker": "NOVO-B.CO", "category": "acciones", "currency": "DKK", "source": "yahoo", "kind": "stock",
     "description": "Farmacéutica danesa líder mundial en diabetes y obesidad, creadora de Ozempic y Wegovy (semaglutida). El éxito de los fármacos GLP-1 la convirtió en la mayor empresa de Europa por capitalización. Riesgos: competencia de Eli Lilly, presión de precios y expiración de patentes."},
    {"id": "tsmc", "name": "TSMC (ADR)", "ticker": "TSM", "category": "acciones", "currency": "USD", "source": "yahoo", "kind": "stock",
     "description": "Taiwan Semiconductor, el mayor fabricante de chips por encargo del mundo: produce los procesadores de Apple, Nvidia y AMD, con más del 60 % de cuota en fabricación avanzada. Pieza crítica de la economía global; su riesgo singular es la tensión geopolítica en torno a Taiwán. Cotiza aquí vía ADR en dólares."},

    # --- Criptoactivos ---
    # Histórico vía Yahoo (5+ años); el precio spot se refresca con una llamada
    # batch a CoinGecko usando coingecko_id (mercado 24/7, dato más fresco).
    {"id": "bitcoin", "name": "Bitcoin", "ticker": "BTC-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "bitcoin", "kind": "crypto",
     "description": "La primera y mayor criptomoneda, creada en 2009 con una oferta limitada a 21 millones de unidades. Muchos inversores la tratan como \"oro digital\" o cobertura monetaria. Volatilidad extrema: caídas superiores al 50 % han sido históricamente normales dentro de sus ciclos."},
    {"id": "ethereum", "name": "Ethereum", "ticker": "ETH-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "ethereum", "kind": "crypto",
     "description": "La segunda criptomoneda por tamaño y la principal plataforma de contratos inteligentes: sobre ella funcionan las finanzas descentralizadas (DeFi), los NFT y miles de aplicaciones. Desde 2022 usa proof-of-stake, que permite obtener rendimiento por staking. Alta volatilidad."},
    {"id": "solana", "name": "Solana", "ticker": "SOL-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "solana", "kind": "crypto",
     "description": "Blockchain de alto rendimiento (miles de transacciones por segundo con comisiones ínfimas) que compite con Ethereum en aplicaciones descentralizadas y pagos. De las grandes criptos, una de las más volátiles: llegó a caer más del 95 % en 2022 y multiplicarse después."},
    {"id": "bnb", "name": "BNB", "ticker": "BNB-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "binancecoin", "kind": "crypto",
     "description": "Token del ecosistema Binance, el mayor exchange de criptomonedas del mundo: da descuentos en comisiones y alimenta la cadena BNB Chain. Su valor está muy ligado a la salud del negocio de Binance, lo que añade riesgo regulatorio específico al riesgo cripto general."},
    {"id": "xrp", "name": "XRP", "ticker": "XRP-EUR", "category": "cripto", "currency": "EUR", "source": "yahoo", "coingecko_id": "ripple", "kind": "crypto",
     "description": "Criptomoneda de la red Ripple, orientada a pagos y transferencias internacionales entre entidades financieras, con liquidación en segundos. Su cotización ha estado históricamente muy marcada por su litigio con la SEC estadounidense, resuelto en gran parte a su favor."},

    # --- Emergentes y sectoriales ---
    {"id": "em-global", "news_ticker": "EEM", "name": "iShares Core MSCI EM (EIMI)", "ticker": "EIMI.L", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF UCITS que replica el MSCI Emerging Markets IMI: más de 3.000 empresas de una veintena de países emergentes (China, India, Taiwán, Brasil…). Es la forma estándar de añadir emergentes a una cartera indexada. Mayor potencial de crecimiento a cambio de más volatilidad y riesgo político."},
    {"id": "india", "name": "iShares MSCI India (INDA)", "ticker": "INDA", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF que replica el MSCI India: las mayores empresas del país (Reliance, HDFC Bank, Infosys…). India es la gran apuesta demográfica y de crecimiento estructural entre los emergentes, aunque su bolsa suele cotizar a valoraciones exigentes."},
    {"id": "china", "name": "iShares MSCI China (MCHI)", "ticker": "MCHI", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF que replica el MSCI China: grandes cotizadas chinas accesibles a inversores extranjeros (Tencent, Alibaba, Meituan…). La segunda economía mundial cotiza con fuerte descuento por el riesgo regulatorio interno y la tensión con EE. UU.; es una posición de alto riesgo/recompensa."},
    {"id": "china-tech", "name": "KraneShares China Internet (KWEB)", "ticker": "KWEB", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF centrado exclusivamente en las tecnológicas de internet chinas (Tencent, Alibaba, PDD, Meituan…). Es la versión concentrada y más volátil de la apuesta por China: llegó a caer más de un 80 % entre 2021 y 2022 durante la ofensiva regulatoria de Pekín."},
    {"id": "brasil", "name": "iShares MSCI Brazil (EWZ)", "ticker": "EWZ", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF que replica el MSCI Brazil: las mayores empresas brasileñas (Petrobras, Vale, Itaú…), con fuerte peso de materias primas y banca. Muy sensible al precio de las commodities, al real brasileño y a la política doméstica — típico mercado emergente cíclico."},
    {"id": "semiconductores", "name": "VanEck Semiconductor (SMH)", "ticker": "SMH", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF sectorial de los 25 mayores fabricantes y diseñadores de semiconductores del mundo (Nvidia, TSMC, ASML, Broadcom…). Concentra la cadena de valor del chip, el sector estrella de la era de la IA. Alto crecimiento histórico con ciclos muy pronunciados."},
    {"id": "energia-limpia", "name": "iShares Clean Energy (ICLN)", "ticker": "ICLN", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF global de energías limpias: solar, eólica, hidrógeno y utilities renovables (First Solar, Enphase, Iberdrola, Vestas…). Sector muy dependiente de los tipos de interés (proyectos intensivos en capital) y del apoyo regulatorio; ha alternado años espectaculares con caídas prolongadas."},
    {"id": "salud", "name": "Health Care SPDR (XLV)", "ticker": "XLV", "category": "emergentes", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF del sector salud estadounidense: farmacéuticas, aseguradoras médicas y tecnología sanitaria (Eli Lilly, UnitedHealth, Johnson & Johnson…). Sector tradicionalmente defensivo — la demanda sanitaria no depende del ciclo económico — con el envejecimiento poblacional como viento de cola."},

    # --- Materias primas ---
    {"id": "oro", "name": "Oro (GLD)", "ticker": "GLD", "category": "materias_primas", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF respaldado por lingotes de oro físico custodiados en bóvedas: cada participación representa una fracción de onza. El oro es el activo refugio clásico: protege históricamente frente a inflación, crisis y debilidad del dólar, aunque no genera rentas y puede pasar décadas plano."},
    {"id": "plata", "name": "Plata (SLV)", "ticker": "SLV", "category": "materias_primas", "currency": "USD", "source": "yahoo", "kind": "etf",
     "description": "ETF respaldado por plata física. La plata combina un papel de metal precioso refugio con una fuerte demanda industrial (paneles solares, electrónica), lo que la hace bastante más volátil que el oro: sube y baja con más violencia en ambos sentidos."},
]
