import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  saveParticipantData, loadAllParticipantData, loadParticipantDataByRange, deleteParticipantData,
  saveBhavcopyData, loadAllBhavcopyData, loadBhavcopyDataByRange, deleteBhavcopyData,
  saveSetting, loadSetting,
  saveWatchlistSymbol, removeWatchlistSymbol as removeWatchlistDB, loadWatchlist,
  saveMarketContext, loadAllMarketContext, deleteMarketContext,
  saveCommodityData, loadAllCommodityData, deleteCommodityData,
  saveJournalEntry, loadAllJournalEntries, deleteJournalEntry,
  clearAllData,
} from '../utils/storage';

const DataContext = createContext();

const TRADING_DEFAULTS = {
  defaultInstrument: 'NIFTY FUT',
  defaultQuantity: 1,
  defaultCosts: 0,
  dailyMaxRisk: 10000,
};

const ANALYTICS_WINDOW_DEFAULT = {
  mode: '30d',
  startDate: '',
  endDate: '',
};

function isoDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function resolveWindow(windowConfig) {
  if (windowConfig?.mode === '60d') return { startDate: isoDaysAgo(60), endDate: new Date().toISOString().slice(0, 10) };
  if (windowConfig?.mode === 'custom') return { startDate: windowConfig.startDate || '', endDate: windowConfig.endDate || '' };
  return { startDate: isoDaysAgo(30), endDate: new Date().toISOString().slice(0, 10) };
}

export function DataProvider({ children }) {
  const [participantData, setParticipantData] = useState([]);
  const [bhavcopyData, setBhavcopyData] = useState([]);
  const [darkMode, setDarkMode] = useState(true);
  const [watchlist, setWatchlist] = useState([]);
  const [marketContextData, setMarketContextData] = useState([]);
  const [commodityData, setCommodityData] = useState([]);
  const [journalData, setJournalData] = useState([]);
  const [analyticsWindow, setAnalyticsWindow] = useState(ANALYTICS_WINDOW_DEFAULT);

  const [trades, setTrades] = useState([]);
  const [dailyPlans, setDailyPlans] = useState([]);
  const [observations, setObservations] = useState([]);
  const [tradingSettings, setTradingSettings] = useState(TRADING_DEFAULTS);

  const [storageReady, setStorageReady] = useState(false);

  const loadLargeDataWindow = useCallback(async (windowConfig) => {
    const { startDate, endDate } = resolveWindow(windowConfig);
    if (startDate && endDate) {
      const [pData, bData] = await Promise.all([
        loadParticipantDataByRange(startDate, endDate),
        loadBhavcopyDataByRange(startDate, endDate),
      ]);
      setParticipantData(pData);
      setBhavcopyData(bData);
      return;
    }
    const [pData, bData] = await Promise.all([loadAllParticipantData(), loadAllBhavcopyData()]);
    setParticipantData(pData);
    setBhavcopyData(bData);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [dm, wl, mc, cd, jd, tTrades, tPlans, tObs, tSettings, savedWindow] = await Promise.all([
          loadSetting('darkMode', true),
          loadWatchlist(),
          loadAllMarketContext(),
          loadAllCommodityData(),
          loadAllJournalEntries(),
          loadSetting('tradingOsTrades', []),
          loadSetting('tradingOsDailyPlans', []),
          loadSetting('tradingOsObservations', []),
          loadSetting('tradingOsSettings', TRADING_DEFAULTS),
          loadSetting('analyticsDataWindow', ANALYTICS_WINDOW_DEFAULT),
        ]);
        const normalizedWindow = { ...ANALYTICS_WINDOW_DEFAULT, ...savedWindow };
        setAnalyticsWindow(normalizedWindow);
        await loadLargeDataWindow(normalizedWindow);
        setDarkMode(dm);
        setWatchlist(wl);
        if (mc.length) setMarketContextData(mc);
        if (cd.length) setCommodityData(cd);
        if (jd.length) setJournalData(jd);
        if (tTrades.length) setTrades(tTrades);
        if (tPlans.length) setDailyPlans(tPlans);
        if (tObs.length) setObservations(tObs);
        setTradingSettings({ ...TRADING_DEFAULTS, ...tSettings });
      } catch (e) {
        console.warn('Failed to load persisted data:', e);
      }
      setStorageReady(true);
    })();
  }, [loadLargeDataWindow]);

  useEffect(() => {
    if (storageReady) saveSetting('darkMode', darkMode).catch(() => {});
  }, [darkMode, storageReady]);

  const addParticipantData = useCallback((entry) => {
    setParticipantData((prev) => {
      const idx = prev.findIndex((f) => f.date === entry.date);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [...prev, entry].sort((a, b) => a.date.localeCompare(b.date));
    });
    return saveParticipantData(entry).catch(e => console.warn('Save participant failed:', e));
  }, []);

  const addBhavcopyData = useCallback((entry) => {
    setBhavcopyData((prev) => {
      const idx = prev.findIndex((f) => f.date === entry.date && f.type === entry.type);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [...prev, entry].sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));
    });
    return saveBhavcopyData(entry).catch(e => console.warn('Save bhavcopy failed:', e));
  }, []);

  const removeParticipantData = useCallback((date) => {
    setParticipantData((prev) => prev.filter((f) => f.date !== date));
    deleteParticipantData(date).catch(() => {});
  }, []);

  const removeBhavcopyData = useCallback((date, type) => {
    setBhavcopyData((prev) => prev.filter((f) => !(f.date === date && f.type === type)));
    deleteBhavcopyData(date, type).catch(() => {});
  }, []);

  const clearAll = useCallback(async () => {
    setParticipantData([]);
    setBhavcopyData([]);
    setCommodityData([]);
    setMarketContextData([]);
    setJournalData([]);
    setTrades([]);
    setDailyPlans([]);
    setObservations([]);
    await Promise.all([
      clearAllData().catch(() => {}),
      saveSetting('tradingOsTrades', []).catch(() => {}),
      saveSetting('tradingOsDailyPlans', []).catch(() => {}),
      saveSetting('tradingOsObservations', []).catch(() => {}),
    ]);
  }, []);

  const addToWatchlist = useCallback((symbol) => {
    setWatchlist((prev) => {
      if (prev.includes(symbol)) return prev;
      return [...prev, symbol].sort();
    });
    saveWatchlistSymbol(symbol).catch(() => {});
  }, []);

  const removeFromWatchlist = useCallback((symbol) => {
    setWatchlist((prev) => prev.filter((s) => s !== symbol));
    removeWatchlistDB(symbol).catch(() => {});
  }, []);

  const addCommodityData = useCallback((entry) => {
    setCommodityData((prev) => {
      const idx = prev.findIndex((f) => f.date === entry.date);
      if (idx >= 0) {
        const existing = prev[idx];
        const merged = {
          ...existing,
          ...entry,
          futuresRecords: [
            ...(entry.futuresRecords.length ? entry.futuresRecords : existing.futuresRecords || []),
          ],
          optionsRecords: [
            ...(entry.optionsRecords.length ? entry.optionsRecords : existing.optionsRecords || []),
          ],
        };
        merged.totalFutures = merged.futuresRecords.length;
        merged.totalOptions = merged.optionsRecords.length;
        const next = [...prev];
        next[idx] = merged;
        return next;
      }
      return [...prev, entry].sort((a, b) => a.date.localeCompare(b.date));
    });
    return saveCommodityData(entry).catch(e => console.warn('Save commodity failed:', e));
  }, []);

  const removeCommodityData = useCallback((date) => {
    setCommodityData((prev) => prev.filter((f) => f.date !== date));
    deleteCommodityData(date).catch(() => {});
  }, []);

  const addMarketContext = useCallback((entry) => {
    setMarketContextData((prev) => {
      const idx = prev.findIndex((e) => e.date === entry.date);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [...prev, entry].sort((a, b) => a.date.localeCompare(b.date));
    });
    saveMarketContext(entry).catch(() => {});
  }, []);

  const removeMarketContext = useCallback((date) => {
    setMarketContextData((prev) => prev.filter((e) => e.date !== date));
    deleteMarketContext(date).catch(() => {});
  }, []);

  const addJournalEntry = useCallback((entry) => {
    setJournalData((prev) => {
      const idx = prev.findIndex((e) => e.date === entry.date);
      if (idx >= 0) { const next = [...prev]; next[idx] = entry; return next; }
      return [...prev, entry].sort((a, b) => a.date.localeCompare(b.date));
    });
    saveJournalEntry(entry).catch(() => {});
  }, []);

  const removeJournalEntry = useCallback((date) => {
    setJournalData((prev) => prev.filter((e) => e.date !== date));
    deleteJournalEntry(date).catch(() => {});
  }, []);

  const persistTrades = useCallback((next) => {
    setTrades(next);
    saveSetting('tradingOsTrades', next).catch(() => {});
  }, []);
  const persistDailyPlans = useCallback((next) => {
    setDailyPlans(next);
    saveSetting('tradingOsDailyPlans', next).catch(() => {});
  }, []);
  const persistObservations = useCallback((next) => {
    setObservations(next);
    saveSetting('tradingOsObservations', next).catch(() => {});
  }, []);
  const persistTradingSettings = useCallback((next) => {
    setTradingSettings(next);
    saveSetting('tradingOsSettings', next).catch(() => {});
  }, []);

  const applyAnalyticsWindow = useCallback(async (nextWindow) => {
    const normalized = { ...ANALYTICS_WINDOW_DEFAULT, ...nextWindow };
    setAnalyticsWindow(normalized);
    await loadLargeDataWindow(normalized);
    saveSetting('analyticsDataWindow', normalized).catch(() => {});
  }, [loadLargeDataWindow]);

  const upsertTrade = useCallback((trade) => {
    const id = trade.id || `tr_${Date.now()}`;
    setTrades((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      const next = idx >= 0
        ? prev.map((t) => (t.id === id ? { ...trade, id } : t))
        : [...prev, { ...trade, id }];
      saveSetting('tradingOsTrades', next).catch(() => {});
      return next.sort((a, b) => (a.dateTime || '').localeCompare(b.dateTime || ''));
    });
    return id;
  }, []);

  const deleteTrade = useCallback((id) => {
    setTrades((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveSetting('tradingOsTrades', next).catch(() => {});
      return next;
    });
  }, []);

  const upsertDailyPlan = useCallback((plan) => {
    const date = plan.date;
    if (!date) return;
    setDailyPlans((prev) => {
      const idx = prev.findIndex((p) => p.date === date);
      const next = idx >= 0
        ? prev.map((p) => (p.date === date ? { ...p, ...plan } : p))
        : [...prev, plan];
      saveSetting('tradingOsDailyPlans', next).catch(() => {});
      return next.sort((a, b) => a.date.localeCompare(b.date));
    });
  }, []);

  const deleteDailyPlan = useCallback((date) => {
    setDailyPlans((prev) => {
      const next = prev.filter((p) => p.date !== date);
      saveSetting('tradingOsDailyPlans', next).catch(() => {});
      return next;
    });
  }, []);

  const upsertObservation = useCallback((entry) => {
    const id = entry.id || `obs_${Date.now()}`;
    setObservations((prev) => {
      const idx = prev.findIndex((o) => o.id === id);
      const next = idx >= 0
        ? prev.map((o) => (o.id === id ? { ...entry, id } : o))
        : [...prev, { ...entry, id }];
      saveSetting('tradingOsObservations', next).catch(() => {});
      return next.sort((a, b) => (a.dateTime || '').localeCompare(b.dateTime || ''));
    });
    return id;
  }, []);

  const deleteObservation = useCallback((id) => {
    setObservations((prev) => {
      const next = prev.filter((o) => o.id !== id);
      saveSetting('tradingOsObservations', next).catch(() => {});
      return next;
    });
  }, []);

  return (
    <DataContext.Provider
      value={{
        participantData,
        bhavcopyData,
        addParticipantData,
        addBhavcopyData,
        removeParticipantData,
        removeBhavcopyData,
        clearAll,
        darkMode,
        setDarkMode,
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        commodityData,
        addCommodityData,
        removeCommodityData,
        marketContextData,
        addMarketContext,
        removeMarketContext,
        journalData,
        addJournalEntry,
        removeJournalEntry,
        storageReady,
        trades,
        upsertTrade,
        deleteTrade,
        dailyPlans,
        upsertDailyPlan,
        deleteDailyPlan,
        observations,
        upsertObservation,
        deleteObservation,
        tradingSettings,
        setTradingSettings: persistTradingSettings,
        analyticsWindow,
        applyAnalyticsWindow,
        setTrades: persistTrades,
        setDailyPlans: persistDailyPlans,
        setObservations: persistObservations,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
