import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Grid, MenuItem, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { useData } from '../../context/DataContext';
import { OBSERVATION_TAGS } from '../../trading/constants';
import { marketDataProvider } from '../../services/marketDataProvider';
import LightweightCandleChart from './LightweightCandleChart';

function nowDateTime() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(Date.now() - tz).toISOString().slice(0, 16);
}

async function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function MarketDataModule() {
  const { darkMode, dailyPlans, trades, observations, upsertObservation, deleteObservation } = useData();
  const [timeframe, setTimeframe] = useState('5m');
  const [candles, setCandles] = useState([]);
  const [selectedTradeId, setSelectedTradeId] = useState('');
  const [obsTagFilter, setObsTagFilter] = useState('');
  const [obs, setObs] = useState({ dateTime: nowDateTime(), price: '', tag: 'Absorption', note: '', screenshot: '' });

  useEffect(() => {
    marketDataProvider.getCandles({ instrument: 'NIFTY FUT', timeframe }).then(setCandles).catch(() => setCandles([]));
  }, [timeframe]);

  const today = new Date().toISOString().slice(0, 10);
  const activePlan = dailyPlans.find((p) => p.date === today);
  const keyLevels = activePlan?.keyLevels || {};
  const tradeOptions = [...trades].sort((a, b) => (b.dateTime || '').localeCompare(a.dateTime || ''));
  const selectedTrade = tradeOptions.find((t) => t.id === selectedTradeId);
  const filteredObs = useMemo(
    () => [...observations]
      .sort((a, b) => (b.dateTime || '').localeCompare(a.dateTime || ''))
      .filter((o) => !obsTagFilter || o.tag === obsTagFilter),
    [observations, obsTagFilter],
  );

  const saveObs = () => {
    upsertObservation({ ...obs, id: undefined });
    setObs({ dateTime: nowDateTime(), price: '', tag: obs.tag, note: '', screenshot: '' });
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>Market Data</Typography>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField select size="small" label="Timeframe" value={timeframe} onChange={(e) => setTimeframe(e.target.value)} sx={{ minWidth: 140 }}>
              <MenuItem value="1m">1m</MenuItem>
              <MenuItem value="5m">5m</MenuItem>
              <MenuItem value="15m">15m</MenuItem>
            </TextField>
            <TextField select size="small" label="Show trade markers" value={selectedTradeId} onChange={(e) => setSelectedTradeId(e.target.value)} sx={{ minWidth: 260 }}>
              <MenuItem value="">None</MenuItem>
              {tradeOptions.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {`${new Date(t.dateTime).toLocaleString('en-IN')} • ${t.setup} • ${t.direction}`}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
          <Box sx={{ mt: 1 }}>
            {!marketDataProvider.isConnected && (
              <Alert severity="info">Market data provider is not connected to a live broker/API. Showing mock candles only.</Alert>
            )}
          </Box>
        </CardContent>
      </Card>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <LightweightCandleChart candles={candles} levels={keyLevels} selectedTrade={selectedTrade} darkMode={darkMode} />
        </CardContent>
      </Card>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle2">Options/F&O integration boundary</Typography>
          <Typography variant="body2" color="text.secondary">
            Option chain, strike-wise OI, IV, greeks, call resistance/put support and gamma flip are not connected yet.
            The market data provider layer is ready for broker/API integration.
          </Typography>
        </CardContent>
      </Card>
      <Grid container spacing={2}>
        <Grid item xs={12} lg={5}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>Quick observation</Typography>
              <Stack spacing={1.2}>
                <TextField size="small" type="datetime-local" label="Timestamp" InputLabelProps={{ shrink: true }} value={obs.dateTime} onChange={(e) => setObs((p) => ({ ...p, dateTime: e.target.value }))} />
                <TextField size="small" type="number" label="Price" value={obs.price} onChange={(e) => setObs((p) => ({ ...p, price: e.target.value }))} />
                <TextField select size="small" label="Observation tag" value={obs.tag} onChange={(e) => setObs((p) => ({ ...p, tag: e.target.value }))}>
                  {OBSERVATION_TAGS.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </TextField>
                <TextField size="small" label="Short note" value={obs.note} onChange={(e) => setObs((p) => ({ ...p, note: e.target.value }))} />
                <Button component="label" variant="outlined" size="small">
                  Attach screenshot
                  <input hidden type="file" accept="image/*" onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const screenshot = await toDataUrl(file);
                    setObs((p) => ({ ...p, screenshot }));
                  }} />
                </Button>
                <Button variant="contained" onClick={saveObs} disabled={!obs.dateTime || !obs.tag}>Save observation</Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={7}>
          <Card>
            <CardContent>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" sx={{ mb: 1 }}>
                <Typography variant="subtitle1">Observation log</Typography>
                <TextField select size="small" label="Filter tag" value={obsTagFilter} onChange={(e) => setObsTagFilter(e.target.value)} sx={{ minWidth: 200 }}>
                  <MenuItem value="">All tags</MenuItem>
                  {OBSERVATION_TAGS.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </TextField>
              </Stack>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Time</TableCell>
                    <TableCell>Price</TableCell>
                    <TableCell>Tag</TableCell>
                    <TableCell>Note</TableCell>
                    <TableCell>Shot</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredObs.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>{new Date(o.dateTime).toLocaleString('en-IN')}</TableCell>
                      <TableCell>{o.price || '—'}</TableCell>
                      <TableCell>{o.tag}</TableCell>
                      <TableCell>{o.note || '—'}</TableCell>
                      <TableCell>{o.screenshot ? '📎' : '—'}</TableCell>
                      <TableCell align="right"><Button size="small" color="error" onClick={() => deleteObservation(o.id)}>Delete</Button></TableCell>
                    </TableRow>
                  ))}
                  {filteredObs.length === 0 && <TableRow><TableCell colSpan={6}>No observations yet.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
