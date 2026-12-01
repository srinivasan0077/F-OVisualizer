function toTs(ms) {
  return Math.floor(ms / 1000);
}

function seeded(index) {
  const x = Math.sin(index * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function buildCandles({ startMs, points, stepMs, basePrice }) {
  const candles = [];
  let prevClose = basePrice;
  for (let i = 0; i < points; i += 1) {
    const time = startMs + i * stepMs;
    const drift = (seeded(i + 1) - 0.5) * 12;
    const open = prevClose;
    const close = Math.max(100, open + drift);
    const high = Math.max(open, close) + seeded(i + 11) * 8;
    const low = Math.min(open, close) - seeded(i + 29) * 8;
    const volume = Math.round(200 + seeded(i + 47) * 1200);
    candles.push({
      time: toTs(time),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume,
      oi: null,
    });
    prevClose = close;
  }
  return candles;
}

class MockMarketDataProvider {
  constructor() {
    this.isConnected = false;
    this.source = 'Mock data (not live)';
  }

  async getMarketOverview() {
    const now = new Date();
    const sessionOpen = new Date(now);
    sessionOpen.setHours(9, 15, 0, 0);
    const sessionClose = new Date(now);
    sessionClose.setHours(15, 30, 0, 0);
    const status = now < sessionOpen ? 'Pre-open' : now > sessionClose ? 'Closed' : 'Open';
    const base = 24750;
    const change = Number((((seeded(now.getHours() + now.getDate()) - 0.5) * 1.4)).toFixed(2));
    const price = Number((base * (1 + change / 100)).toFixed(2));
    return {
      instrument: 'NIFTY FUT',
      price,
      dayChangePct: change,
      volume: Math.round(1_200_000 + seeded(now.getDate()) * 900_000),
      openInterest: null,
      sessionStatus: status,
      source: this.source,
    };
  }

  async getCandles({ timeframe = '5m' }) {
    const tfMs = { '1m': 60_000, '5m': 300_000, '15m': 900_000 }[timeframe] || 300_000;
    const points = timeframe === '1m' ? 350 : 280;
    const end = Date.now();
    const start = end - points * tfMs;
    return buildCandles({ startMs: start, points, stepMs: tfMs, basePrice: 24740 });
  }
}

export const marketDataProvider = new MockMarketDataProvider();
