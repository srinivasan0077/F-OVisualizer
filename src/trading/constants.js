export const SETUP_TAGS = [
  'ORB Breakout',
  'ORB Retest',
  'Value Area Rejection',
  'Value Area Breakout',
  'LVN Continuation',
  'HVN Reversal',
  'Failed Breakout',
  'Trend Continuation',
  'Other',
];

export const LOCATION_TAGS = ['Inside Value', 'Above Value', 'Below Value', 'At HVN', 'At LVN', 'Other'];
export const MARKET_TYPES = ['Trending', 'Range', 'Choppy'];
export const ENTRY_QUALITIES = ['Good', 'Average', 'Poor'];
export const RULE_STATUSES = ['Yes', 'Partially', 'No'];
export const BIASES = ['Bullish', 'Neutral', 'Bearish'];

export const OBSERVATION_TAGS = [
  'Absorption',
  'Failed breakout',
  'Aggressive buying',
  'Aggressive selling',
  'Acceptance',
  'Rejection',
  'Delta divergence',
  'Trend continuation',
  'Liquidity sweep',
  'Volatility expansion',
];

export const KEY_LEVEL_FIELDS = [
  { key: 'prevVah', label: 'Prev VAH' },
  { key: 'prevVal', label: 'Prev VAL' },
  { key: 'prevPoc', label: 'Prev POC' },
  { key: 'hvns', label: 'HVNs' },
  { key: 'lvns', label: 'LVNs' },
  { key: 'prevHigh', label: 'Prev High' },
  { key: 'prevLow', label: 'Prev Low' },
  { key: 'openingRangeHigh', label: '5m OR High' },
  { key: 'openingRangeLow', label: '5m OR Low' },
  { key: 'gammaFlip', label: 'Gamma Flip' },
  { key: 'callResistance', label: 'Call Resistance' },
  { key: 'putSupport', label: 'Put Support' },
];
