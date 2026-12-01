import { createClient } from '@supabase/supabase-js';
import { gzipSync } from 'node:zlib';
import { strFromU8, unzipSync } from 'fflate';
import {
  parseBhavcopyFutures,
  parseBhavcopyOptions,
  parseParticipantOI,
} from '../src/utils/parsers.js';

const BUCKET = 'fno-data';

function assertEnv(name) {
  const val = process.env[name];
  if (!val) throw new Error(`Missing env ${name}`);
  return val;
}

function formatDateParts(inputDate) {
  const d = new Date(`${inputDate}T00:00:00`);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  const yy = yyyy.slice(-2);
  const monthShort = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  return { dd, mm, yyyy, yy, monthShort, iso: `${yyyy}-${mm}-${dd}` };
}

function urlCandidates(dateIso) {
  const { dd, mm, yyyy, yy, monthShort } = formatDateParts(dateIso);
  return {
    participant: [
      `https://nsearchives.nseindia.com/content/nsccl/fao_participant_oi_${dd}${mm}${yyyy}.csv`,
    ],
    foZip: [
      `https://nsearchives.nseindia.com/content/historical/DERIVATIVES/${yyyy}/${monthShort}/fo${dd}${monthShort}${yyyy}bhav.csv.zip`,
      `https://nsearchives.nseindia.com/content/historical/DERIVATIVES/${yyyy}/${monthShort}/fo${dd}${monthShort}${yyyy}bhav.csv.ZIP`,
    ],
    foCsvFallback: [
      `https://nsearchives.nseindia.com/content/fo/fo${dd}${mm}${yy}.csv`,
      `https://nsearchives.nseindia.com/content/fo/op${dd}${mm}${yy}.csv`,
    ],
  };
}

async function fetchWithTimeout(url, timeoutMs = 25000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        accept: '*/*',
        referer: 'https://www.nseindia.com/',
        origin: 'https://www.nseindia.com',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } finally {
    clearTimeout(t);
  }
}

async function fetchFirstText(urls) {
  const errors = [];
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url);
      return { text: await res.text(), url };
    } catch (e) {
      errors.push(`${url}: ${e.message}`);
    }
  }
  throw new Error(`All URLs failed.\n${errors.join('\n')}`);
}

async function fetchFirstBinary(urls) {
  const errors = [];
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url);
      const buf = new Uint8Array(await res.arrayBuffer());
      return { bytes: buf, url };
    } catch (e) {
      errors.push(`${url}: ${e.message}`);
    }
  }
  throw new Error(`All URLs failed.\n${errors.join('\n')}`);
}

function unzipFirstCsv(bytes) {
  const files = unzipSync(bytes);
  const name = Object.keys(files).find((k) => k.toLowerCase().endsWith('.csv'));
  if (!name) throw new Error('ZIP has no CSV file');
  return { name, text: strFromU8(files[name]) };
}

function gzJson(obj) {
  return gzipSync(Buffer.from(JSON.stringify(obj)));
}

async function uploadJsonGz(supabase, path, payload) {
  const data = gzJson(payload);
  const { error } = await supabase.storage.from(BUCKET).upload(path, data, {
    upsert: true,
    contentType: 'application/gzip',
  });
  if (error) throw new Error(`Storage upload failed for ${path}: ${error.message}`);
  return data.length;
}

async function upsertParticipant(supabase, parsed) {
  const fileSize = await uploadJsonGz(supabase, `participant_data/${parsed.date}.json.gz`, parsed);
  const { error } = await supabase.from('participant_data').upsert({
    date: parsed.date,
    record_count: parsed.participants?.length || 0,
    file_size: fileSize,
  }, { onConflict: 'date' });
  if (error) throw new Error(`participant_data upsert failed: ${error.message}`);
}

async function upsertBhavcopyType(supabase, parsed) {
  const fileSize = await uploadJsonGz(supabase, `bhavcopy_data/${parsed.date}_${parsed.type}.json.gz`, parsed);
  const { error } = await supabase.from('bhavcopy_data').upsert({
    date: parsed.date,
    type: parsed.type,
    record_count: parsed.records?.length || 0,
    file_size: fileSize,
  }, { onConflict: 'date,type' });
  if (error) throw new Error(`bhavcopy_data(${parsed.type}) upsert failed: ${error.message}`);
}

function syntheticFilenameForDate(dateIso, kind) {
  const { dd, mm, yy } = formatDateParts(dateIso);
  return kind === 'participant' ? `fao_participant_oi_${dd}${mm}20${yy}.csv` : `fo${dd}${mm}${yy}.csv`;
}

async function alreadyLoaded(supabase, dateIso) {
  const [p, f, o] = await Promise.all([
    supabase.from('participant_data').select('date').eq('date', dateIso).maybeSingle(),
    supabase.from('bhavcopy_data').select('date').eq('date', dateIso).eq('type', 'futures').maybeSingle(),
    supabase.from('bhavcopy_data').select('date').eq('date', dateIso).eq('type', 'options').maybeSingle(),
  ]);
  return Boolean(p.data && f.data && o.data);
}

export default async function handler(req, res) {
  try {
    const cronSecret = assertEnv('CRON_SECRET');
    const auth = req.headers.authorization || '';
    if (auth !== `Bearer ${cronSecret}`) return res.status(401).json({ ok: false, error: 'Unauthorized' });

    const dateIso = req.query.date || new Date().toISOString().slice(0, 10);
    const force = String(req.query.force || '').toLowerCase() === 'true';
    const supabase = createClient(assertEnv('SUPABASE_URL'), assertEnv('SUPABASE_SERVICE_ROLE_KEY'));

    if (!force && await alreadyLoaded(supabase, dateIso)) {
      return res.status(200).json({ ok: true, skipped: true, reason: 'Already loaded', date: dateIso });
    }

    const urls = urlCandidates(dateIso);
    const result = { date: dateIso, participant: null, bhavcopy: null, sources: {} };

    const participantFile = await fetchFirstText(urls.participant);
    result.sources.participant = participantFile.url;
    const parsedParticipant = parseParticipantOI(participantFile.text, syntheticFilenameForDate(dateIso, 'participant'));
    parsedParticipant.date = dateIso;
    await upsertParticipant(supabase, parsedParticipant);
    result.participant = { records: parsedParticipant.participants?.length || 0 };

    let bhavCsvText = null;
    try {
      const zipPayload = await fetchFirstBinary(urls.foZip);
      result.sources.foZip = zipPayload.url;
      const unzipped = unzipFirstCsv(zipPayload.bytes);
      bhavCsvText = unzipped.text;
      result.sources.foZipEntry = unzipped.name;
    } catch (zipError) {
      result.sources.foZipError = zipError.message;
    }

    if (!bhavCsvText) {
      const [futCsv, optCsv] = await Promise.all([
        fetchFirstText([urls.foCsvFallback[0]]),
        fetchFirstText([urls.foCsvFallback[1]]),
      ]);
      result.sources.foCsv = futCsv.url;
      result.sources.opCsv = optCsv.url;

      const parsedFutures = parseBhavcopyFutures(futCsv.text, syntheticFilenameForDate(dateIso, 'bhav'));
      const parsedOptions = parseBhavcopyOptions(optCsv.text, syntheticFilenameForDate(dateIso, 'bhav'));
      parsedFutures.date = dateIso;
      parsedOptions.date = dateIso;
      await upsertBhavcopyType(supabase, parsedFutures);
      await upsertBhavcopyType(supabase, parsedOptions);
      result.bhavcopy = { futuresRecords: parsedFutures.records.length, optionsRecords: parsedOptions.records.length };
      return res.status(200).json({ ok: true, mode: 'fo/op csv fallback', ...result });
    }

    const parsedFutures = parseBhavcopyFutures(bhavCsvText, syntheticFilenameForDate(dateIso, 'bhav'));
    const parsedOptions = parseBhavcopyOptions(bhavCsvText, syntheticFilenameForDate(dateIso, 'bhav'));
    parsedFutures.date = dateIso;
    parsedOptions.date = dateIso;
    await upsertBhavcopyType(supabase, parsedFutures);
    await upsertBhavcopyType(supabase, parsedOptions);
    result.bhavcopy = { futuresRecords: parsedFutures.records.length, optionsRecords: parsedOptions.records.length };

    return res.status(200).json({ ok: true, mode: 'fo.zip', ...result });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
}
