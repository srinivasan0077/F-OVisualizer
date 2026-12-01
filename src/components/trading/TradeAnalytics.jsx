import { useMemo } from 'react';
import { Box, Card, CardContent, Grid, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useData } from '../../context/DataContext';
import { getAnalytics, toNumber } from '../../trading/utils';

function byGroup(trades, key) {
  const map = new Map();
  trades.forEach((t) => {
    const k = t[key] || 'Unknown';
    const arr = map.get(k) || [];
    arr.push(t);
    map.set(k, arr);
  });
  return map;
}

function metricsFor(items) {
  const pnl = items.map((t) => toNumber(t.netPnl ?? t.pnlNet ?? t.grossPnl));
  const wins = pnl.filter((x) => x > 0).length;
  const total = pnl.length;
  const net = pnl.reduce((a, b) => a + b, 0);
  const winRate = total ? (wins / total) * 100 : 0;
  const avg = total ? net / total : 0;
  const grossProfit = pnl.filter((x) => x > 0).reduce((a, b) => a + b, 0);
  const grossLoss = Math.abs(pnl.filter((x) => x < 0).reduce((a, b) => a + b, 0));
  const pf = grossLoss ? grossProfit / grossLoss : null;
  return { total, net, winRate, avg, pf };
}

function Stat({ label, value, color }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
        <Typography variant="h6" sx={{ fontWeight: 700, color }}>{value}</Typography>
      </CardContent>
    </Card>
  );
}

export default function TradeAnalytics() {
  const { trades } = useData();
  const summary = useMemo(() => getAnalytics(trades), [trades]);
  const setupRows = useMemo(() => {
    return [...byGroup(trades, 'setup').entries()].map(([setup, items]) => ({ setup, ...metricsFor(items) }));
  }, [trades]);
  const timeRows = useMemo(() => {
    const normalized = trades.map((t) => ({ ...t, hour: String(new Date(t.dateTime).getHours()).padStart(2, '0') }));
    return [...byGroup(normalized, 'hour').entries()].map(([hour, items]) => ({ bucket: `${hour}:00`, ...metricsFor(items) }));
  }, [trades]);
  const directionRows = useMemo(() => [...byGroup(trades, 'direction').entries()].map(([bucket, items]) => ({ bucket, ...metricsFor(items) })), [trades]);
  const conditionRows = useMemo(() => [...byGroup(trades, 'marketType').entries()].map(([bucket, items]) => ({ bucket, ...metricsFor(items) })), [trades]);
  const qualityRows = useMemo(() => [...byGroup(trades, 'entryQuality').entries()].map(([bucket, items]) => ({ bucket, ...metricsFor(items) })), [trades]);
  const ruleRows = useMemo(() => [...byGroup(trades, 'ruleFollowed').entries()].map(([bucket, items]) => ({ bucket, ...metricsFor(items) })), [trades]);

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>Trade Analytics</Typography>
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} md={3}><Stat label="Total trades" value={summary.totalTrades} /></Grid>
        <Grid item xs={6} md={3}><Stat label="Net P&L" value={`₹${summary.netPnl.toFixed(2)}`} color={summary.netPnl >= 0 ? 'success.main' : 'error.main'} /></Grid>
        <Grid item xs={6} md={3}><Stat label="Win rate" value={`${summary.winRate.toFixed(1)}%`} /></Grid>
        <Grid item xs={6} md={3}><Stat label="Avg winner" value={`₹${summary.avgWinner.toFixed(2)}`} color="success.main" /></Grid>
        <Grid item xs={6} md={3}><Stat label="Avg loser" value={`₹${summary.avgLoser.toFixed(2)}`} color="error.main" /></Grid>
        <Grid item xs={6} md={3}><Stat label="Profit factor" value={summary.profitFactor ? summary.profitFactor.toFixed(2) : '—'} /></Grid>
        <Grid item xs={6} md={3}><Stat label="Expectancy" value={`₹${summary.expectancy.toFixed(2)}`} /></Grid>
        <Grid item xs={6} md={3}><Stat label="Average R" value={summary.avgR ? summary.avgR.toFixed(2) : '—'} /></Grid>
        <Grid item xs={6} md={3}><Stat label="Cumulative P&L" value={`₹${summary.cumulativePnl.toFixed(2)}`} /></Grid>
        <Grid item xs={6} md={3}><Stat label="Max drawdown" value={`₹${summary.maxDrawdown.toFixed(2)}`} color="error.main" /></Grid>
      </Grid>
      <Grid container spacing={2}>
        <Grid item xs={12} lg={7}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>Setup analysis</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Setup</TableCell>
                    <TableCell align="right">Trades</TableCell>
                    <TableCell align="right">Win Rate</TableCell>
                    <TableCell align="right">Net P&L</TableCell>
                    <TableCell align="right">Expectancy</TableCell>
                    <TableCell align="right">Profit Factor</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {setupRows.map((r) => (
                    <TableRow key={r.setup}>
                      <TableCell>{r.setup}</TableCell>
                      <TableCell align="right">{r.total}</TableCell>
                      <TableCell align="right">{r.winRate.toFixed(1)}%</TableCell>
                      <TableCell align="right" sx={{ color: r.net >= 0 ? 'success.main' : 'error.main' }}>{r.net.toFixed(2)}</TableCell>
                      <TableCell align="right">{r.avg.toFixed(2)}</TableCell>
                      <TableCell align="right">{r.pf ? r.pf.toFixed(2) : '—'}</TableCell>
                    </TableRow>
                  ))}
                  {setupRows.length === 0 && <TableRow><TableCell colSpan={6}>No setup data yet.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={5}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>Time of day breakdown</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Time</TableCell>
                    <TableCell align="right">Trades</TableCell>
                    <TableCell align="right">Win Rate</TableCell>
                    <TableCell align="right">Net P&L</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {timeRows.map((r) => (
                    <TableRow key={r.bucket}>
                      <TableCell>{r.bucket}</TableCell>
                      <TableCell align="right">{r.total}</TableCell>
                      <TableCell align="right">{r.winRate.toFixed(1)}%</TableCell>
                      <TableCell align="right" sx={{ color: r.net >= 0 ? 'success.main' : 'error.main' }}>{r.net.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {timeRows.length === 0 && <TableRow><TableCell colSpan={4}>No trade data yet.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>Other breakdowns</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Dimension</TableCell>
                    <TableCell>Bucket</TableCell>
                    <TableCell align="right">Trades</TableCell>
                    <TableCell align="right">Win Rate</TableCell>
                    <TableCell align="right">Net P&L</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...directionRows.map((x) => ({ dim: 'Long vs Short', ...x })), ...conditionRows.map((x) => ({ dim: 'Market type', ...x })), ...qualityRows.map((x) => ({ dim: 'Entry quality', ...x })), ...ruleRows.map((x) => ({ dim: 'Rule-following', ...x }))].map((r, i) => (
                    <TableRow key={`${r.dim}_${r.bucket}_${i}`}>
                      <TableCell>{r.dim}</TableCell>
                      <TableCell>{r.bucket}</TableCell>
                      <TableCell align="right">{r.total}</TableCell>
                      <TableCell align="right">{r.winRate.toFixed(1)}%</TableCell>
                      <TableCell align="right" sx={{ color: r.net >= 0 ? 'success.main' : 'error.main' }}>{r.net.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
