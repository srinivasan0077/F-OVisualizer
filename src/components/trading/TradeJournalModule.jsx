import { useMemo, useState } from 'react';
import {
  Box, Button, Card, CardContent, Chip, Dialog, DialogContent, DialogTitle, Grid, IconButton,
  MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import { useData } from '../../context/DataContext';
import { RULE_STATUSES, SETUP_TAGS } from '../../trading/constants';
import { computeRMultiple, getTradeDate, getWinLoss, toNumber } from '../../trading/utils';
import QuickTradeDialog from './QuickTradeDialog';

function defaultFilters() {
  return {
    fromDate: '',
    toDate: '',
    setup: '',
    direction: '',
    outcome: '',
    ruleFollowed: '',
  };
}

export default function TradeJournalModule() {
  const { trades, deleteTrade } = useData();
  const [filters, setFilters] = useState(defaultFilters());
  const [quickOpen, setQuickOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    return [...trades]
      .sort((a, b) => (b.dateTime || '').localeCompare(a.dateTime || ''))
      .filter((t) => {
        const d = getTradeDate(t);
        if (filters.fromDate && d < filters.fromDate) return false;
        if (filters.toDate && d > filters.toDate) return false;
        if (filters.setup && t.setup !== filters.setup) return false;
        if (filters.direction && t.direction !== filters.direction) return false;
        if (filters.ruleFollowed && t.ruleFollowed !== filters.ruleFollowed) return false;
        if (filters.outcome) {
          const wl = getWinLoss(t);
          if (filters.outcome === 'Winning' && wl !== 'Win') return false;
          if (filters.outcome === 'Losing' && wl !== 'Loss') return false;
        }
        return true;
      });
  }, [trades, filters]);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Trade Journal</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditing(null); setQuickOpen(true); }}>Log Trade</Button>
      </Box>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Filters</Typography>
          <Grid container spacing={1}>
            <Grid item xs={6} sm={2}><TextField size="small" type="date" InputLabelProps={{ shrink: true }} label="From" fullWidth value={filters.fromDate} onChange={(e) => setFilters((p) => ({ ...p, fromDate: e.target.value }))} /></Grid>
            <Grid item xs={6} sm={2}><TextField size="small" type="date" InputLabelProps={{ shrink: true }} label="To" fullWidth value={filters.toDate} onChange={(e) => setFilters((p) => ({ ...p, toDate: e.target.value }))} /></Grid>
            <Grid item xs={6} sm={2}><TextField size="small" select label="Setup" fullWidth value={filters.setup} onChange={(e) => setFilters((p) => ({ ...p, setup: e.target.value }))}><MenuItem value="">All</MenuItem>{SETUP_TAGS.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField></Grid>
            <Grid item xs={6} sm={2}><TextField size="small" select label="Direction" fullWidth value={filters.direction} onChange={(e) => setFilters((p) => ({ ...p, direction: e.target.value }))}><MenuItem value="">All</MenuItem><MenuItem value="Long">Long</MenuItem><MenuItem value="Short">Short</MenuItem></TextField></Grid>
            <Grid item xs={6} sm={2}><TextField size="small" select label="Outcome" fullWidth value={filters.outcome} onChange={(e) => setFilters((p) => ({ ...p, outcome: e.target.value }))}><MenuItem value="">All</MenuItem><MenuItem value="Winning">Winning</MenuItem><MenuItem value="Losing">Losing</MenuItem></TextField></Grid>
            <Grid item xs={6} sm={2}><TextField size="small" select label="Rule" fullWidth value={filters.ruleFollowed} onChange={(e) => setFilters((p) => ({ ...p, ruleFollowed: e.target.value }))}><MenuItem value="">All</MenuItem>{RULE_STATUSES.map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}</TextField></Grid>
          </Grid>
        </CardContent>
      </Card>
      <TableContainer component={Card}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Setup</TableCell>
              <TableCell>Dir</TableCell>
              <TableCell>Entry</TableCell>
              <TableCell>Exit</TableCell>
              <TableCell align="right">P&L</TableCell>
              <TableCell align="right">R</TableCell>
              <TableCell>Shot</TableCell>
              <TableCell>Note</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((t) => {
              const pnl = toNumber(t.netPnl ?? t.pnlNet ?? t.grossPnl);
              const r = computeRMultiple(t);
              return (
                <TableRow key={t.id} hover sx={{ cursor: 'pointer' }} onClick={() => setSelected(t)}>
                  <TableCell>{new Date(t.dateTime).toLocaleString('en-IN')}</TableCell>
                  <TableCell>{t.setup}</TableCell>
                  <TableCell>{t.direction}</TableCell>
                  <TableCell>{t.entry}</TableCell>
                  <TableCell>{t.exit}</TableCell>
                  <TableCell align="right" sx={{ color: pnl >= 0 ? 'success.main' : 'error.main', fontWeight: 700 }}>{pnl.toFixed(2)}</TableCell>
                  <TableCell align="right">{r !== null ? r.toFixed(2) : '—'}</TableCell>
                  <TableCell>{t.screenshot ? '📎' : '—'}</TableCell>
                  <TableCell>{t.note || '—'}</TableCell>
                  <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                    <IconButton size="small" onClick={() => { setEditing(t); setQuickOpen(true); }}><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" color="error" onClick={() => deleteTrade(t.id)}><DeleteOutlineIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={10}>
                  <Typography color="text.secondary">No trades found for the selected filters.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} maxWidth="md" fullWidth>
        <DialogTitle>Trade detail</DialogTitle>
        <DialogContent>
          {selected && (
            <Stack spacing={1.5}>
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Chip label={selected.setup} />
                <Chip label={selected.direction} color={selected.direction === 'Long' ? 'success' : 'error'} />
                <Chip label={selected.ruleFollowed ? `Rule: ${selected.ruleFollowed}` : 'Rule: —'} />
              </Stack>
              <Typography variant="body2">{`Entry ${selected.entry} • Exit ${selected.exit} • SL ${selected.stopLoss || '—'} • Qty ${selected.quantity}`}</Typography>
              <Typography variant="body2" sx={{ color: toNumber(selected.netPnl) >= 0 ? 'success.main' : 'error.main', fontWeight: 700 }}>
                {`Net P&L: ₹${toNumber(selected.netPnl).toFixed(2)} • R: ${computeRMultiple(selected)?.toFixed(2) ?? '—'}`}
              </Typography>
              {selected.note && <Typography variant="body2">{selected.note}</Typography>}
              {(selected.reviewWell || selected.reviewMistake || selected.didFollowPlan || selected.reviewImprove) && (
                <Card variant="outlined"><CardContent>
                  <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Post-market reflection</Typography>
                  <Typography variant="body2">{`Did I follow my plan? ${selected.didFollowPlan || '—'}`}</Typography>
                  <Typography variant="body2">{`What did I do well? ${selected.reviewWell || '—'}`}</Typography>
                  <Typography variant="body2">{`Mistake: ${selected.reviewMistake || '—'}`}</Typography>
                  <Typography variant="body2">{`Improve: ${selected.reviewImprove || '—'}`}</Typography>
                </CardContent></Card>
              )}
              {selected.screenshot && (
                <Box component="img" src={selected.screenshot} alt="Trade screenshot" sx={{ width: '100%', maxHeight: 420, objectFit: 'contain', borderRadius: 1, border: 1, borderColor: 'divider' }} />
              )}
            </Stack>
          )}
        </DialogContent>
      </Dialog>

      <QuickTradeDialog open={quickOpen} onClose={() => setQuickOpen(false)} editTrade={editing} />
    </Box>
  );
}
