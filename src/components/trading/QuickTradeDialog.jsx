import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem,
  Select, FormControl, InputLabel, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import { useData } from '../../context/DataContext';
import { ENTRY_QUALITIES, LOCATION_TAGS, MARKET_TYPES, RULE_STATUSES, SETUP_TAGS } from '../../trading/constants';
import { computePnL } from '../../trading/utils';

function nowDateTime() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(Date.now() - tz).toISOString().slice(0, 16);
}

function defaultTrade(settings) {
  return {
    instrument: settings.defaultInstrument || 'NIFTY FUT',
    dateTime: nowDateTime(),
    direction: 'Long',
    entry: '',
    exit: '',
    stopLoss: '',
    quantity: settings.defaultQuantity || 1,
    setup: 'ORB Breakout',
    costs: settings.defaultCosts || 0,
    screenshot: '',
    note: '',
    location: '',
    marketType: '',
    entryQuality: '',
    ruleFollowed: '',
    didFollowPlan: '',
    reviewWell: '',
    reviewMistake: '',
    reviewImprove: '',
  };
}

async function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function QuickTradeDialog({ open, onClose, editTrade }) {
  const { tradingSettings, upsertTrade } = useData();
  const [form, setForm] = useState(defaultTrade(tradingSettings));

  useEffect(() => {
    if (!open) return;
    setForm(editTrade ? { ...defaultTrade(tradingSettings), ...editTrade } : defaultTrade(tradingSettings));
  }, [open, editTrade, tradingSettings]);

  const pnl = useMemo(() => computePnL(form), [form]);
  const save = () => {
    upsertTrade({
      ...form,
      grossPnl: pnl.gross,
      netPnl: pnl.net,
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{editTrade ? 'Edit Trade' : 'Log Trade'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={1.5} sx={{ mt: 0.2 }}>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth size="small" label="Instrument" value={form.instrument} onChange={(e) => setForm((p) => ({ ...p, instrument: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth size="small" type="datetime-local" label="Date & Time" InputLabelProps={{ shrink: true }} value={form.dateTime} onChange={(e) => setForm((p) => ({ ...p, dateTime: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <ToggleButtonGroup exclusive fullWidth size="small" value={form.direction} onChange={(_, v) => v && setForm((p) => ({ ...p, direction: v }))}>
              <ToggleButton value="Long">Long</ToggleButton>
              <ToggleButton value="Short">Short</ToggleButton>
            </ToggleButtonGroup>
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField fullWidth size="small" type="number" label="Entry" value={form.entry} onChange={(e) => setForm((p) => ({ ...p, entry: e.target.value }))} />
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField fullWidth size="small" type="number" label="Exit" value={form.exit} onChange={(e) => setForm((p) => ({ ...p, exit: e.target.value }))} />
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField fullWidth size="small" type="number" label="Stop Loss (optional)" value={form.stopLoss} onChange={(e) => setForm((p) => ({ ...p, stopLoss: e.target.value }))} />
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField fullWidth size="small" type="number" label="Qty/Lots" value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Primary Setup</InputLabel>
              <Select label="Primary Setup" value={form.setup} onChange={(e) => setForm((p) => ({ ...p, setup: e.target.value }))}>
                {SETUP_TAGS.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField fullWidth size="small" type="number" label="Costs" value={form.costs} onChange={(e) => setForm((p) => ({ ...p, costs: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
              <Typography variant="caption" color="text.secondary">Calculated P&L</Typography>
              <Typography variant="subtitle2" sx={{ color: pnl.net >= 0 ? 'success.main' : 'error.main' }}>{`Gross ₹${pnl.gross.toFixed(2)} | Net ₹${pnl.net.toFixed(2)}`}</Typography>
            </Box>
          </Grid>
          <Grid item xs={12}>
            <TextField fullWidth size="small" label="Short note (optional)" value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField select size="small" fullWidth label="Location (optional)" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}>
              <MenuItem value="">—</MenuItem>
              {LOCATION_TAGS.map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField select size="small" fullWidth label="Market type (optional)" value={form.marketType} onChange={(e) => setForm((p) => ({ ...p, marketType: e.target.value }))}>
              <MenuItem value="">—</MenuItem>
              {MARKET_TYPES.map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField select size="small" fullWidth label="Entry quality (optional)" value={form.entryQuality} onChange={(e) => setForm((p) => ({ ...p, entryQuality: e.target.value }))}>
              <MenuItem value="">—</MenuItem>
              {ENTRY_QUALITIES.map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField select size="small" fullWidth label="Rule followed (optional)" value={form.ruleFollowed} onChange={(e) => setForm((p) => ({ ...p, ruleFollowed: e.target.value }))}>
              <MenuItem value="">—</MenuItem>
              {RULE_STATUSES.map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12}>
            <Typography variant="caption" color="text.secondary">Optional post-market reflection</Typography>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="What did I do well?" value={form.reviewWell} onChange={(e) => setForm((p) => ({ ...p, reviewWell: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="What was my mistake?" value={form.reviewMistake} onChange={(e) => setForm((p) => ({ ...p, reviewMistake: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="Did I follow my plan?" value={form.didFollowPlan} onChange={(e) => setForm((p) => ({ ...p, didFollowPlan: e.target.value }))} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="What to improve next time?" value={form.reviewImprove} onChange={(e) => setForm((p) => ({ ...p, reviewImprove: e.target.value }))} />
          </Grid>
          <Grid item xs={12}>
            <Button component="label" variant="outlined" size="small">
              Attach screenshot
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const screenshot = await toDataUrl(file);
                  setForm((p) => ({ ...p, screenshot }));
                }}
              />
            </Button>
            {form.screenshot && <Chip size="small" sx={{ ml: 1 }} color="success" label="Screenshot attached" />}
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={save}
          disabled={!form.entry || !form.exit || !form.quantity || !form.setup}
        >
          Save Trade
        </Button>
      </DialogActions>
    </Dialog>
  );
}
