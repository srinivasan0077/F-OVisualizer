import { useMemo, useState } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { AppBar, Box, IconButton, Tab, Tabs, Toolbar, Typography } from '@mui/material';
import { DarkMode, LightMode } from '@mui/icons-material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import InsightsIcon from '@mui/icons-material/Insights';
import CandlestickChartIcon from '@mui/icons-material/CandlestickChart';
import SettingsIcon from '@mui/icons-material/Settings';
import { createAppTheme } from './theme';
import { useData } from './context/DataContext';
import TradingDashboard from './components/trading/TradingDashboard';
import TradeJournalModule from './components/trading/TradeJournalModule';
import TradeAnalytics from './components/trading/TradeAnalytics';
import MarketDataModule from './components/trading/MarketDataModule';
import SettingsModule from './components/trading/SettingsModule';

const TABS = [
  { label: 'Trading Dashboard', icon: <DashboardIcon />, component: <TradingDashboard /> },
  { label: 'Trade Journal', icon: <MenuBookIcon />, component: <TradeJournalModule /> },
  { label: 'Trade Analytics', icon: <InsightsIcon />, component: <TradeAnalytics /> },
  { label: 'Market Data', icon: <CandlestickChartIcon />, component: <MarketDataModule /> },
  { label: 'Settings', icon: <SettingsIcon />, component: <SettingsModule /> },
];

export default function App() {
  const { darkMode, setDarkMode } = useData();
  const theme = useMemo(() => createAppTheme(darkMode), [darkMode]);
  const [tab, setTab] = useState(0);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Toolbar>
            <Typography variant="h6" sx={{ fontWeight: 700, flexGrow: 1 }}>Trading OS</Typography>
            <IconButton onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? <LightMode sx={{ color: '#facc15' }} /> : <DarkMode />}
            </IconButton>
          </Toolbar>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ px: 1 }}
          >
            {TABS.map((t) => (
              <Tab key={t.label} icon={t.icon} iconPosition="start" label={t.label} sx={{ textTransform: 'none' }} />
            ))}
          </Tabs>
        </AppBar>
        <Box sx={{ p: { xs: 1.5, md: 2.5 } }}>
          {TABS[tab].component}
        </Box>
      </Box>
    </ThemeProvider>
  );
}
