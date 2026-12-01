import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, Grid, Stack, TextField, Typography,
  ToggleButton, ToggleButtonGroup,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useData } from '../../context/DataContext';
import { BIASES, KEY_LEVEL_FIELDS } from '../../trading/constants';
import { marketDataProvider } from '../../services/marketDataProvider';
import QuickTradeDialog from './QuickTradeDialog';

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function emptyPlan(date, maxRisk) {
  return {
    date,
    bias: 'Neutral',
    importantLevels: '',
    scenario: '',
    entryConditions: '',
    invalidation: '',
    maxRisk: maxRisk || 10000,
    notes: '',
    keyLevels: {},
  };
}

export default function TradingDashboard() {
  const { dailyPlans, upsertDailyPlan, tradingSettings } = useData();
  const [overview, setOverview] = useState(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const today = todayDate();
  const activePlan = useMemo(() => dailyPlans.find((p) => p.date === today) || emptyPlan(today, tradingSettings.dailyMaxRisk), [dailyPlans, today, tradingSettings.dailyMaxRisk]);
  const [plan, setPlan] = useState(activePlan);

  useEffect(() => setPlan(activePlan), [activePlan]);

  useEffect(() => {
    marketDataProvider.getMarketOverview().then(setOverview).catch(() => setOverview(null));
  }, []);

  const savePlan = () => upsertDailyPlan(plan);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Trading Dashboard</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setQuickOpen(true)}>Log Trade</Button>
      </Box>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>Market overview</Typography>
              {overview ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} flexWrap="wrap">
                  <Chip label={`${overview.instrument}`} />
                  <Chip label={`Price: ${overview.price}`} color="primary" />
                  <Chip label={`Day: ${overview.dayChangePct > 0 ? '+' : ''}${overview.dayChangePct}%`} color={overview.dayChangePct >= 0 ? 'success' : 'error'} />
                  <Chip label={`Volume: ${overview.volume.toLocaleString('en-IN')}`} />
                  <Chip label={`OI: ${overview.openInterest ?? 'N/A'}`} />
                  <Chip label={`Session: ${overview.sessionStatus}`} color={overview.sessionStatus === 'Open' ? 'success' : 'default'} />
                  <Chip label={overview.source} variant="outlined" />
                </Stack>
              ) : <Alert severity="info">Market data not connected.</Alert>}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>Key levels (manual)</Typography>
              <Grid container spacing={1}>
                {KEY_LEVEL_FIELDS.map((f) => (
                  <Grid item xs={6} sm={4} key={f.key}>
                    <TextField
                      size="small"
                      fullWidth
                      label={f.label}
                      value={plan.keyLevels?.[f.key] || ''}
                      onChange={(e) => setPlan((p) => ({ ...p, keyLevels: { ...(p.keyLevels || {}), [f.key]: e.target.value } }))}
                    />
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>Daily trading plan</Typography>
              <Stack spacing={1.2}>
                <ToggleButtonGroup exclusive size="small" value={plan.bias} onChange={(_, v) => v && setPlan((p) => ({ ...p, bias: v }))}>
                  {BIASES.map((b) => <ToggleButton key={b} value={b}>{b}</ToggleButton>)}
                </ToggleButtonGroup>
                <TextField size="small" label="Important levels" value={plan.importantLevels} onChange={(e) => setPlan((p) => ({ ...p, importantLevels: e.target.value }))} />
                <TextField size="small" label="Scenario I am looking for" value={plan.scenario} onChange={(e) => setPlan((p) => ({ ...p, scenario: e.target.value }))} />
                <TextField size="small" label="Conditions for entry" value={plan.entryConditions} onChange={(e) => setPlan((p) => ({ ...p, entryConditions: e.target.value }))} />
                <TextField size="small" label="Invalidation conditions" value={plan.invalidation} onChange={(e) => setPlan((p) => ({ ...p, invalidation: e.target.value }))} />
                <TextField size="small" type="number" label="Today's maximum risk (₹)" value={plan.maxRisk} onChange={(e) => setPlan((p) => ({ ...p, maxRisk: Number(e.target.value) }))} />
                <TextField size="small" label="Notes" value={plan.notes} onChange={(e) => setPlan((p) => ({ ...p, notes: e.target.value }))} />
                <Box>
                  <Button variant="contained" onClick={savePlan}>Save Plan</Button>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <QuickTradeDialog open={quickOpen} onClose={() => setQuickOpen(false)} />
    </Box>
  );
}
