import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { CandlestickSeries, ColorType, HistogramSeries, createChart } from 'lightweight-charts';

function parseLevel(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export default function LightweightCandleChart({ candles, levels, selectedTrade, darkMode }) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (!rootRef.current || !candles?.length) return undefined;
    const chart = createChart(rootRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: darkMode ? '#111827' : '#ffffff' },
        textColor: darkMode ? '#cbd5e1' : '#334155',
      },
      grid: {
        vertLines: { color: darkMode ? '#1f2937' : '#e5e7eb' },
        horzLines: { color: darkMode ? '#1f2937' : '#e5e7eb' },
      },
      crosshair: { mode: 0 },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, timeVisible: true },
      height: 440,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });
    candleSeries.setData(candles);

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volumeSeries.priceScale().applyOptions({ scaleMargins: { top: 0.78, bottom: 0 } });
    volumeSeries.setData(
      candles.map((c) => ({
        time: c.time,
        value: c.volume,
        color: c.close >= c.open ? 'rgba(34,197,94,0.5)' : 'rgba(239,68,68,0.5)',
      })),
    );

    const levelEntries = Object.entries(levels || {});
    levelEntries.forEach(([title, value]) => {
      const price = parseLevel(value);
      if (!price) return;
      candleSeries.createPriceLine({
        price,
        title,
        color: '#64748b',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
      });
    });

    if (selectedTrade) {
      const entry = parseLevel(selectedTrade.entry);
      const exit = parseLevel(selectedTrade.exit);
      const stopLoss = parseLevel(selectedTrade.stopLoss);
      if (entry) {
        candleSeries.createPriceLine({ price: entry, color: '#3b82f6', lineWidth: 2, title: 'Entry' });
      }
      if (exit) {
        candleSeries.createPriceLine({ price: exit, color: '#22c55e', lineWidth: 2, title: 'Exit' });
      }
      if (stopLoss) {
        candleSeries.createPriceLine({ price: stopLoss, color: '#ef4444', lineWidth: 2, title: 'SL' });
      }
    }

    chart.timeScale().fitContent();
    const resizeObs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect?.width) chart.applyOptions({ width: rect.width });
    });
    resizeObs.observe(rootRef.current);
    return () => {
      resizeObs.disconnect();
      chart.remove();
    };
  }, [candles, levels, selectedTrade, darkMode]);

  return (
    <Box>
      <Box ref={rootRef} sx={{ width: '100%', minHeight: 440 }} />
      {!candles?.length && <Typography color="text.secondary">No candle data available.</Typography>}
    </Box>
  );
}
