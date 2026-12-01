import { useMemo, useState } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { AppBar, Box, IconButton, Tab, Tabs, Toolbar, Typography } from '@mui/material';
import {
  DarkMode, LightMode, Dashboard, MenuBook, Insights, CandlestickChart, Settings,
  Assessment, ShowChart, Compare, Timeline, Science, Star, Map, TipsAndUpdates, Public, OilBarrel, LinearScale, CloudUpload,
} from '@mui/icons-material';
import { createAppTheme } from './theme';
import { useData } from './context/DataContext';
import TradingDashboard from './components/trading/TradingDashboard';
import TradeJournalModule from './components/trading/TradeJournalModule';
import TradeAnalytics from './components/trading/TradeAnalytics';
import MarketDataModule from './components/trading/MarketDataModule';
import SettingsModule from './components/trading/SettingsModule';
import FileUpload from './components/FileUpload';
import ParticipantDashboard from './components/ParticipantDashboard';
import BhavcopyDashboard from './components/BhavcopyDashboard';
import ComparisonView from './components/ComparisonView';
import MultiDayTrend from './components/MultiDayTrend';
import AdvancedAnalysis from './components/AdvancedAnalysis';
import Watchlist from './components/Watchlist';
import SectorHeatmap from './components/SectorHeatmap';
import InsightsPanel from './components/InsightsPanel';
import GlobalMarketContext from './components/GlobalMarketContext';
import CommodityDashboard from './components/CommodityDashboard';
import PivotLevels from './components/PivotLevels';

const TRADING_OS_TABS = [
  { label: 'Trading Dashboard', icon: <Dashboard />, component: <TradingDashboard /> },
  { label: 'Trade Journal', icon: <MenuBook />, component: <TradeJournalModule /> },
  { label: 'Trade Analytics', icon: <Insights />, component: <TradeAnalytics /> },
  { label: 'Market Data', icon: <CandlestickChart />, component: <MarketDataModule /> },
  { label: 'Settings', icon: <Settings />, component: <SettingsModule /> },
];

const LEGACY_TABS = [
  { label: 'Upload', icon: <CloudUpload />, component: <FileUpload inline onDone={() => {}} /> },
  { label: 'Participant OI', icon: <Assessment />, component: <ParticipantDashboard /> },
  { label: 'Bhavcopy', icon: <ShowChart />, component: <BhavcopyDashboard /> },
  { label: 'Comparison', icon: <Compare />, component: <ComparisonView /> },
  { label: 'Trends', icon: <Timeline />, component: <MultiDayTrend /> },
  { label: 'Advanced', icon: <Science />, component: <AdvancedAnalysis /> },
  { label: 'Watchlist', icon: <Star />, component: <Watchlist /> },
  { label: 'Sectors', icon: <Map />, component: <SectorHeatmap /> },
  { label: 'Insights', icon: <TipsAndUpdates />, component: <InsightsPanel /> },
  { label: 'Global Context', icon: <Public />, component: <GlobalMarketContext /> },
  { label: 'Commodities', icon: <OilBarrel />, component: <CommodityDashboard /> },
  { label: 'Pivot Levels', icon: <LinearScale />, component: <PivotLevels /> },
];

export default function App() {
  const { darkMode, setDarkMode } = useData();
  const theme = useMemo(() => createAppTheme(darkMode), [darkMode]);
  const [section, setSection] = useState(0);
  const [tradingTab, setTradingTab] = useState(0);
  const [legacyTab, setLegacyTab] = useState(0);

  const activeTabs = section === 0 ? TRADING_OS_TABS : LEGACY_TABS;
  const activeTab = section === 0 ? tradingTab : legacyTab;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Toolbar>
            <Typography variant="h6" sx={{ fontWeight: 700, flexGrow: 1 }}>Trading Workspace</Typography>
            <IconButton onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? <LightMode sx={{ color: '#facc15' }} /> : <DarkMode />}
            </IconButton>
          </Toolbar>

          <Tabs value={section} onChange={(_, v) => setSection(v)} sx={{ px: 1, minHeight: 40 }}>
            <Tab label="Trading OS" sx={{ textTransform: 'none', minHeight: 40 }} />
            <Tab label="Legacy F&O Analytics" sx={{ textTransform: 'none', minHeight: 40 }} />
          </Tabs>

          <Tabs
            value={activeTab}
            onChange={(_, v) => (section === 0 ? setTradingTab(v) : setLegacyTab(v))}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ px: 1 }}
          >
            {activeTabs.map((t) => (
              <Tab key={t.label} icon={t.icon} iconPosition="start" label={t.label} sx={{ textTransform: 'none' }} />
            ))}
          </Tabs>
        </AppBar>

        <Box sx={{ p: { xs: 1.5, md: 2.5 } }}>
          {activeTabs[activeTab].component}
        </Box>
      </Box>
    </ThemeProvider>
  );
}
