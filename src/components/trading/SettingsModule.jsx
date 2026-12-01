import { Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useData } from '../../context/DataContext';

export default function SettingsModule() {
  const { tradingSettings, setTradingSettings } = useData();

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>Settings</Typography>
      <Card sx={{ maxWidth: 700 }}>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom>Trading defaults</Typography>
          <Stack spacing={1.2}>
            <TextField size="small" label="Default instrument" value={tradingSettings.defaultInstrument} onChange={(e) => setTradingSettings({ ...tradingSettings, defaultInstrument: e.target.value })} />
            <TextField size="small" type="number" label="Default quantity/lots" value={tradingSettings.defaultQuantity} onChange={(e) => setTradingSettings({ ...tradingSettings, defaultQuantity: Number(e.target.value) })} />
            <TextField size="small" type="number" label="Default costs per trade" value={tradingSettings.defaultCosts} onChange={(e) => setTradingSettings({ ...tradingSettings, defaultCosts: Number(e.target.value) })} />
            <TextField size="small" type="number" label="Default daily max risk (₹)" value={tradingSettings.dailyMaxRisk} onChange={(e) => setTradingSettings({ ...tradingSettings, dailyMaxRisk: Number(e.target.value) })} />
          </Stack>
          <Button sx={{ mt: 2 }} variant="contained" onClick={() => setTradingSettings({ ...tradingSettings })}>Save</Button>
        </CardContent>
      </Card>
    </Box>
  );
}
