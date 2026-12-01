export function toNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function computePnL(trade) {
  const entry = toNumber(trade.entry);
  const exit = toNumber(trade.exit);
  const qty = toNumber(trade.quantity);
  const costs = toNumber(trade.costs);
  if (!entry || !exit || !qty) return { gross: 0, net: 0 };
  const points = trade.direction === 'Short' ? (entry - exit) : (exit - entry);
  const gross = points * qty;
  return { gross, net: gross - costs };
}

export function computeRMultiple(trade) {
  const entry = toNumber(trade.entry);
  const exit = toNumber(trade.exit);
  const stop = toNumber(trade.stopLoss);
  if (!entry || !exit || !stop) return null;
  const risk = Math.abs(entry - stop);
  if (!risk) return null;
  const reward = trade.direction === 'Short' ? (entry - exit) : (exit - entry);
  return reward / risk;
}

export function formatMoney(v) {
  const n = toNumber(v);
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function getTradeDate(trade) {
  return (trade.dateTime || '').slice(0, 10);
}

export function getWinLoss(trade) {
  const pnl = toNumber(trade.netPnl ?? trade.pnlNet ?? trade.grossPnl);
  return pnl > 0 ? 'Win' : pnl < 0 ? 'Loss' : 'Flat';
}

export function getAnalytics(trades) {
  const ordered = [...trades].sort((a, b) => (a.dateTime || '').localeCompare(b.dateTime || ''));
  const pnl = ordered.map((t) => toNumber(t.netPnl ?? t.pnlNet ?? t.grossPnl));
  const wins = pnl.filter((x) => x > 0);
  const losses = pnl.filter((x) => x < 0);
  const total = pnl.length;
  const net = pnl.reduce((a, b) => a + b, 0);
  const grossProfit = wins.reduce((a, b) => a + b, 0);
  const grossLossAbs = Math.abs(losses.reduce((a, b) => a + b, 0));
  const avgWinner = wins.length ? grossProfit / wins.length : 0;
  const avgLoser = losses.length ? losses.reduce((a, b) => a + b, 0) / losses.length : 0;
  const winRate = total ? (wins.length / total) * 100 : 0;
  const profitFactor = grossLossAbs ? grossProfit / grossLossAbs : null;
  const expectancy = total ? net / total : 0;
  const rValues = ordered.map(computeRMultiple).filter((x) => x !== null);
  const avgR = rValues.length ? rValues.reduce((a, b) => a + b, 0) / rValues.length : 0;
  let cumulative = 0;
  const equity = ordered.map((t) => {
    cumulative += toNumber(t.netPnl ?? t.pnlNet ?? t.grossPnl);
    return { x: t.dateTime, y: cumulative };
  });
  let peak = -Infinity;
  let maxDD = 0;
  equity.forEach((p) => {
    peak = Math.max(peak, p.y);
    maxDD = Math.max(maxDD, peak - p.y);
  });
  return {
    totalTrades: total,
    netPnl: net,
    winRate,
    avgWinner,
    avgLoser,
    profitFactor,
    expectancy,
    avgR,
    cumulativePnl: cumulative,
    maxDrawdown: maxDD,
    equity,
  };
}
