// @ts-nocheck
/**
 * Import danych: tabele z Excela/CSV (umowy, koszty), faktury KSeF (XML FA(3)), wyciągi bankowe (CSV, MT940).
 * Bez React i bez przeglądarki: te same funkcje działają w testach i w przyszłej wersji desktop.
 */
import { uid, buildInstallments, calculateContractFinancials, calculateCostFinancials, COST_CATEGORIES, toISODate, addDays } from './core';

/* ---------- Tekst i liczby ---------- */

/** Pliki z polskich banków bywają w Windows-1250: jeśli UTF-8 daje znaki zastępcze, czytamy jako CP1250. */
export function decodeBytes(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const utf = new TextDecoder('utf-8').decode(bytes);
  if (!utf.includes('�')) return utf.replace(/^﻿/, '');
  try {
    return new TextDecoder('windows-1250').decode(bytes);
  } catch {
    return utf;
  }
}

const strip = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();

export function parseAmount(v) {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').replace(/\s| |zł|zl|PLN/gi, '');
  if (!s) return NaN;
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  return Number(s);
}

export function parseDateAny(v) {
  if (v instanceof Date && !isNaN(v)) return toISODate(v);
  if (typeof v === 'number' && v > 20000 && v < 80000) return toISODate(new Date(Date.UTC(1899, 11, 30) + v * 86400000)); // numer dnia z Excela
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return '';
}

/** CSV z wykrywaniem separatora (; , tab) i cudzysłowów. */
export function parseCSV(text) {
  const lines = String(text).replace(/\r\n?/g, '\n');
  const sample = lines.split('\n').slice(0, 30).join('\n');
  const count = (ch) => (sample.match(new RegExp(ch === '\t' ? '\t' : `\\${ch}`, 'g')) || []).length;
  const sep = [';', '\t', ','].sort((a, b) => count(b) - count(a))[0];
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < lines.length; i++) {
    const ch = lines[i];
    if (q) {
      if (ch === '"' && lines[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
}

/* ---------- Tabele z nagłówkami ---------- */

/** Szuka wiersza nagłówka (najwięcej trafionych nazw kolumn) i zwraca obiekty { pole: wartość }. */
export function rowsToRecords(rows, fields, multi = []) {
  let best = { idx: -1, map: {}, hits: 0 };
  rows.slice(0, 40).forEach((r, idx) => {
    const map = {};
    let hits = 0;
    r.forEach((h, col) => {
      const n = strip(h);
      if (!n) return;
      for (const [key, names] of Object.entries(fields)) {
        const hit = names.some((x) => n === x || n.startsWith(x + ' ') || (x.length > 4 && n.includes(x)));
        if (!hit) continue;
        if (map[key] === undefined) { map[key] = multi.includes(key) ? [col] : col; hits++; break; }
        if (multi.includes(key)) { map[key].push(col); break; }
      }
    });
    if (hits > best.hits) best = { idx, map, hits };
  });
  if (best.idx < 0) return { records: [], map: {}, headerRow: -1 };
  const records = rows.slice(best.idx + 1).map((r, i) => {
    const o = { _row: best.idx + i + 2 };
    for (const [key, col] of Object.entries(best.map)) o[key] = Array.isArray(col) ? col.map((c) => String(r[c] ?? '').trim()).filter(Boolean).join(' • ') : r[col];
    return o;
  });
  return { records, map: best.map, headerRow: best.idx };
}

export const CONTRACT_FIELDS = {
  client: ['klient', 'kontrahent', 'nabywca', 'firma klienta', 'client'],
  service: ['usluga', 'rodzaj uslugi', 'produkt', 'projekt', 'service'],
  status: ['status'],
  start: ['data startu', 'start', 'data rozpoczecia', 'od', 'poczatek'],
  end: ['data konca', 'data zakonczenia', 'koniec', 'do', 'termin'],
  net: ['netto', 'wartosc netto', 'kwota netto', 'cena netto'],
  gross: ['brutto', 'wartosc brutto', 'kwota brutto'],
  installments: ['raty', 'liczba rat', 'platnosc'],
  paid: ['wplacono', 'zaplacono', 'oplacono'],
  sub: ['podwykonawca'],
  subCost: ['koszt podwykonawcy', 'podwykonawca netto'],
  notes: ['notatki', 'uwagi', 'opis']
};

export const COST_FIELDS = {
  name: ['nazwa', 'koszt', 'opis', 'tytul', 'dostawca', 'sprzedawca'],
  category: ['kategoria', 'rodzaj'],
  date: ['data', 'data platnosci', 'termin platnosci', 'data zaplaty', 'data kosztu'],
  net: ['netto', 'kwota netto', 'wartosc netto'],
  gross: ['brutto', 'kwota brutto', 'wartosc brutto', 'kwota'],
  vat: ['vat %', 'stawka vat', 'vat'],
  paid: ['zaplacono', 'oplacono', 'status platnosci', 'status'],
  notes: ['notatki', 'uwagi']
};

const yes = (v) => /^(tak|t|yes|y|1|true|x|zaplacono|oplacono|zaplacona|oplacona)$/.test(strip(v));
const STATUS_MAP = { 'w trakcie': 'W trakcie', zaplanowane: 'Zaplanowane', zakonczone: 'Zakończone', wstrzymane: 'Wstrzymane' };

export function contractsFromRows(rows, settings) {
  const { records } = rowsToRecords(rows, CONTRACT_FIELDS);
  const vat = Number(settings?.vatRate) || 0;
  const today = toISODate(new Date());
  const items = [];
  const errors = [];
  records.forEach((r) => {
    const client = String(r.client ?? '').trim();
    if (!client && !r.net && !r.gross) return;
    let net = parseAmount(r.net);
    const gross = parseAmount(r.gross);
    if (!(net > 0) && gross > 0) net = Math.round((gross / (1 + vat / 100)) * 100) / 100;
    if (!client) return errors.push(`Wiersz ${r._row}: brak klienta`);
    if (!(net > 0)) return errors.push(`Wiersz ${r._row} (${client}): brak kwoty netto`);
    const start = parseDateAny(r.start) || today;
    const end = parseDateAny(r.end) || addDays(start, 30);
    const g = Math.round(net * (1 + vat / 100));
    const n = Math.max(1, Math.min(12, parseInt(String(r.installments ?? '').replace(/\D/g, ''), 10) || 1));
    let installments = n === 1 ? buildInstallments('full', g, start, end) : buildInstallments('monthly', g, start, end);
    if (n > 1 && installments.length !== n) {
      const part = Math.floor(g / n);
      const step = Math.max(1, Math.round(((new Date(end) - new Date(start)) / 86400000) / Math.max(1, n - 1)));
      installments = Array.from({ length: n }, (_, k) => ({ id: uid('r'), label: `Rata ${k + 1}/${n}`, amount: k === n - 1 ? g - part * (n - 1) : part, dueDate: addDays(start, k * step), paid: false }));
    }
    let paidLeft = r.paid !== undefined && r.paid !== '' ? (yes(r.paid) ? g : parseAmount(r.paid) || 0) : 0;
    installments = installments.map((i) => {
      if (paidLeft >= i.amount - 0.5) { paidLeft -= i.amount; return { ...i, paid: true }; }
      return i;
    });
    const subCost = parseAmount(r.subCost) || 0;
    const statusKey = strip(r.status);
    items.push({
      id: uid('ctr'),
      clientName: client,
      serviceName: String(r.service ?? '').trim() || settings?.services?.[0]?.name || 'Usługa',
      status: STATUS_MAP[statusKey] || (end < today ? 'Zakończone' : start > today ? 'Zaplanowane' : 'W trakcie'),
      startDate: start,
      endDate: end,
      netValue: net,
      installments,
      subcontractorName: String(r.sub ?? '').trim(),
      subCost,
      subVatRate: 0,
      subDueDate: subCost ? end : '',
      subStatus: subCost ? 'Do zapłaty' : 'Brak',
      taxDueDate: '',
      notes: String(r.notes ?? '').trim(),
      costs: []
    });
  });
  return { items, errors };
}

const VAT_RATES = [23, 8, 5, 0];
const nearestVat = (net, vat) => {
  if (!(net > 0)) return 23;
  const pct = (vat / net) * 100;
  return VAT_RATES.reduce((a, b) => (Math.abs(b - pct) < Math.abs(a - pct) ? b : a), 23);
};

export function guessCategory(text) {
  const t = strip(text);
  if (/zus|spoleczn/.test(t)) return /zdrow/.test(t) ? 'Składka zdrowotna' : 'ZUS społeczny';
  if (/zdrowotn/.test(t)) return 'Składka zdrowotna';
  if (/czynsz|najem|biur|cowork|media|prad|energia/.test(t)) return 'Biuro i czynsz';
  if (/reklam|facebook|meta|google ads|marketing|linkedin/.test(t)) return 'Marketing';
  if (/oprogramow|licencj|hosting|domena|google|microsoft|adobe|canva|apple|vercel|komputer|telefon|internet|orange|play|plus|t mobile/.test(t)) return 'Narzędzia i IT';
  if (/paliw|orlen|bp |shell|uber|bolt|pkp|bilet|parking|leasing|auto/.test(t)) return 'Transport';
  if (/szkoleni|kurs|konferencj|ksiazk/.test(t)) return 'Szkolenia';
  if (/ksiegow|biuro rachunk|prawn|uslug/.test(t)) return 'Usługi obce';
  return 'Inne';
}

export function costsFromRows(rows) {
  const { records } = rowsToRecords(rows, COST_FIELDS);
  const today = toISODate(new Date());
  const items = [];
  const errors = [];
  records.forEach((r) => {
    const name = String(r.name ?? '').trim();
    let net = parseAmount(r.net);
    const gross = parseAmount(r.gross);
    let vatRate = parseAmount(String(r.vat ?? '').replace('%', ''));
    if (!name && !(net > 0) && !(gross > 0)) return;
    let cat = COST_CATEGORIES.find((c) => strip(c) === strip(r.category)) || guessCategory(`${r.category ?? ''} ${name}`);
    const zus = cat === 'ZUS społeczny' || cat === 'Składka zdrowotna';
    if (!(vatRate >= 0) || vatRate > 30) vatRate = zus ? 0 : 23;
    if (!(net > 0) && gross > 0) net = zus ? gross : Math.round((gross / (1 + vatRate / 100)) * 100) / 100;
    if (!(net > 0)) return errors.push(`Wiersz ${r._row}${name ? ` (${name})` : ''}: brak kwoty`);
    items.push({
      id: uid('cost'),
      name: name || cat,
      category: cat,
      date: parseDateAny(r.date) || today,
      netAmount: net,
      vatRate: zus ? 0 : vatRate,
      paid: r.paid === undefined || r.paid === '' ? true : yes(r.paid),
      serviceName: '',
      notes: String(r.notes ?? '').trim()
    });
  });
  return { items, errors };
}

export const TEMPLATE_CONTRACTS = [
  ['Klient', 'Usługa', 'Status', 'Data startu', 'Data końca', 'Netto', 'Liczba rat', 'Wpłacono', 'Podwykonawca', 'Koszt podwykonawcy', 'Notatki'],
  ['Kowalski Sp. z o.o.', 'Mentoring 1 na 1', 'W trakcie', '2026-12-01', '2027-02-28', '9000', '3', '0', '', '', 'Przykład: usuń ten wiersz']
];
export const TEMPLATE_COSTS = [
  ['Nazwa', 'Kategoria', 'Data', 'Netto', 'VAT %', 'Zapłacono', 'Notatki'],
  ['Czynsz za biuro', 'Biuro i czynsz', '2026-12-10', '2000', '23', 'tak', 'Przykład: usuń ten wiersz']
];

/* ---------- KSeF: faktura ustrukturyzowana FA(2)/FA(3) w XML ---------- */

const tagRe = (name) => new RegExp(`<(?:[\\w-]+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`, 'i');
const tag = (xml, name) => {
  const m = String(xml || '').match(tagRe(name));
  return m ? m[1].trim() : '';
};
const tagsAll = (xml, name) => {
  const re = new RegExp(tagRe(name).source, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(xml))) out.push(m[1].trim());
  return out;
};
const unxml = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const onlyDigits = (s) => String(s || '').replace(/\D/g, '');

export function parseKsefXml(xml) {
  if (!/<(?:[\w-]+:)?Faktura[\s>]/.test(xml)) throw new Error('To nie jest faktura KSeF (brak elementu Faktura).');
  const p1 = tag(xml, 'Podmiot1');
  const p2 = tag(xml, 'Podmiot2');
  const fa = tag(xml, 'Fa');
  const nets = ['P_13_1', 'P_13_2', 'P_13_3', 'P_13_4', 'P_13_5', 'P_13_6_1', 'P_13_6_2', 'P_13_6_3', 'P_13_7', 'P_13_8', 'P_13_9', 'P_13_10', 'P_13_11'];
  const vats = ['P_14_1', 'P_14_2', 'P_14_3', 'P_14_4', 'P_14_5'];
  const sum = (names) => names.reduce((s, n) => s + (Number(tag(fa, n)) || 0), 0);
  const net = Math.round(sum(nets) * 100) / 100;
  const vat = Math.round(sum(vats) * 100) / 100;
  const gross = Number(tag(fa, 'P_15')) || Math.round((net + vat) * 100) / 100;
  const platnosc = tag(fa, 'Platnosc');
  const terms = tagsAll(platnosc, 'Termin').map((t) => parseDateAny(tag(t, 'Termin') || t)).filter(Boolean);
  const lines = tagsAll(fa, 'FaWiersz').map((w) => unxml(tag(w, 'P_7'))).filter(Boolean);
  return {
    number: unxml(tag(fa, 'P_2')),
    issueDate: parseDateAny(tag(fa, 'P_1')),
    saleDate: parseDateAny(tag(fa, 'P_6')),
    dueDate: terms[0] || '',
    paid: tag(platnosc, 'Zaplacono') === '1',
    paidDate: parseDateAny(tag(platnosc, 'DataZaplaty')),
    currency: tag(fa, 'KodWaluty') || 'PLN',
    kind: tag(fa, 'RodzajFaktury') || 'VAT',
    seller: { nip: onlyDigits(tag(p1, 'NIP')), name: unxml(tag(p1, 'Nazwa')) },
    buyer: { nip: onlyDigits(tag(p2, 'NIP')), name: unxml(tag(p2, 'Nazwa')) },
    net, vat, gross,
    vatRate: nearestVat(net, vat),
    lines
  };
}

/** Faktura → umowa (sprzedaż, gdy sprzedawcą jest nasza firma) albo koszt firmy (zakup). */
export function ksefToItem(inv, firmNip, settings) {
  const ours = onlyDigits(firmNip);
  const isSale = ours ? inv.seller.nip === ours : false;
  const date = inv.issueDate || toISODate(new Date());
  const title = inv.lines.slice(0, 2).join(', ');
  if (isSale) {
    return {
      type: 'sale',
      item: {
        id: uid('ctr'),
        clientName: inv.buyer.name || `NIP ${inv.buyer.nip}`,
        serviceName: settings?.services?.find((s) => title.toLowerCase().includes(String(s.name).toLowerCase()))?.name || settings?.services?.[0]?.name || 'Usługa',
        status: 'Zakończone',
        startDate: inv.saleDate || date,
        endDate: inv.saleDate || date,
        netValue: inv.net,
        installments: [{ id: uid('r'), label: `Faktura ${inv.number}`, amount: inv.gross, dueDate: inv.dueDate || date, paid: inv.paid }],
        subcontractorName: '', subCost: 0, subVatRate: 0, subDueDate: '', subStatus: 'Brak', taxDueDate: '',
        notes: `Z KSeF: ${inv.number}${title ? ` • ${title}` : ''}`,
        costs: [],
        ksef: inv.number
      }
    };
  }
  const category = guessCategory(`${inv.seller.name} ${title}`);
  return {
    type: 'cost',
    item: {
      id: uid('cost'),
      name: `${inv.seller.name || 'Dostawca'} • ${inv.number}`,
      category,
      date: inv.paid && inv.paidDate ? inv.paidDate : inv.dueDate || date,
      netAmount: inv.net,
      vatRate: inv.vatRate,
      paid: inv.paid,
      serviceName: '',
      notes: `Z KSeF${title ? `: ${title}` : ''}`,
      ksef: inv.number
    }
  };
}

/* ---------- Wyciąg bankowy ---------- */

export function parseMT940(text) {
  const out = [];
  const t = String(text).replace(/\r\n?/g, '\n');
  const re = /:61:(\d{6})(\d{4})?(R?[CD])([A-Z])?([\d,]+)([^\n]*)\n([\s\S]*?)(?=\n:6[1-2][A-Z]?:|\n-\}|\n:20:|$)/g;
  let m;
  while ((m = re.exec(t))) {
    const yy = Number(m[1].slice(0, 2));
    const date = `${yy < 70 ? 2000 + yy : 1900 + yy}-${m[1].slice(2, 4)}-${m[1].slice(4, 6)}`;
    const sign = m[3].endsWith('D') ? -1 : 1;
    const amount = sign * (m[3].startsWith('R') ? -1 : 1) * Number(m[5].replace(',', '.'));
    const rest = m[7] || '';
    const info = (rest.match(/:86:([\s\S]*)/) || [])[1] || rest;
    const flat = info.replace(/\n/g, '');
    // Polskie banki: pola ~20..~25 tytuł, ~32/~33 nazwa kontrahenta (separator ~ albo ^ albo >)
    const parts = {};
    flat.split(/[~^>](?=\d{2})/).forEach((p) => { const k = p.slice(0, 2); if (/^\d{2}$/.test(k)) parts[k] = (parts[k] || '') + p.slice(2); });
    const title = ['20', '21', '22', '23', '24', '25'].map((k) => parts[k] || '').join(' ').replace(/\s+/g, ' ').trim() || flat.trim();
    const counterparty = ((parts['32'] || '') + (parts['33'] || '')).trim();
    out.push({ date, amount: Math.round(amount * 100) / 100, title, counterparty });
  }
  return out;
}

export const BANK_FIELDS = {
  date: ['data operacji', 'data transakcji', 'data ksiegowania', 'data waluty', 'data', 'date'],
  amount: ['kwota', 'kwota operacji', 'kwota transakcji', 'amount', 'wartosc'],
  credit: ['uznania', 'wplywy', 'uznanie', 'wplyw'],
  debit: ['obciazenia', 'wydatki', 'obciazenie', 'wyplyw'],
  title: ['tytul', 'tytul operacji', 'opis', 'opis operacji', 'szczegoly', 'title', 'description'],
  counterparty: ['nadawca odbiorca', 'kontrahent', 'odbiorca', 'nadawca', 'nazwa kontrahenta', 'dane kontrahenta', 'odbiorca nadawca']
};

export function parseBankStatement(text) {
  if (/:61:\d{6}/.test(text)) return { format: 'MT940', items: parseMT940(text) };
  const rows = parseCSV(text);
  const { records, headerRow } = rowsToRecords(rows, BANK_FIELDS, ['title']);
  if (headerRow < 0) throw new Error('Nie rozpoznaliśmy kolumn wyciągu (data, kwota, tytuł).');
  const items = [];
  records.forEach((r) => {
    const date = parseDateAny(r.date);
    let amount = parseAmount(r.amount);
    if (!(Math.abs(amount) > 0)) {
      const c = parseAmount(r.credit);
      const d = parseAmount(r.debit);
      amount = (c > 0 ? c : 0) - (Math.abs(d) > 0 ? Math.abs(d) : 0);
    }
    if (!date || !(Math.abs(amount) > 0)) return;
    items.push({ date, amount: Math.round(amount * 100) / 100, title: String(r.title ?? '').trim(), counterparty: String(r.counterparty ?? '').trim() });
  });
  return { format: 'CSV', items };
}

/** Dopasowanie operacji z wyciągu do nieopłaconych rat (wpływy) i kosztów (wydatki). */
export function matchTransactions(items, contracts, costs, settings) {
  const open = [];
  (contracts || []).forEach((ctr) => {
    (ctr.installments || []).forEach((i) => !i.paid && open.push({ dir: 1, amount: Number(i.amount) || 0, date: i.dueDate, name: ctr.clientName, label: `${ctr.clientName} — ${i.label || 'rata'}`, ref: { kind: 'inst', contractId: ctr.id, installmentId: i.id } }));
    const calc = calculateContractFinancials(ctr, settings);
    if (calc.effectiveSubCost > 0 && ctr.subStatus !== 'Zapłacono') open.push({ dir: -1, amount: calc.subGross, date: ctr.subDueDate, name: ctr.subcontractorName, label: `Podwykonawca: ${ctr.subcontractorName || '—'} (${ctr.clientName})`, ref: { kind: 'sub', contractId: ctr.id } });
    (ctr.costs || []).forEach((k, idx) => {
      if (k.paid) return;
      const net = Number(k.net) || 0;
      open.push({ dir: -1, amount: net + Math.round(net * ((Number(k.vatRate) || 0) / 100)), date: k.dueDate, name: k.name, label: `${k.name || 'Koszt projektu'} (${ctr.clientName})`, ref: { kind: 'ccost', contractId: ctr.id, costIndex: idx } });
    });
  });
  (costs || []).forEach((k) => !k.paid && open.push({ dir: -1, amount: calculateCostFinancials(k, settings).gross, date: k.date, name: k.name, label: k.name || 'Koszt firmy', ref: { kind: 'cost', costId: k.id } }));

  const words = (s) => strip(s).split(' ').filter((w) => w.length > 3 && !['spolka', 'z o o', 'sp z o o', 'faktura'].includes(w));
  const used = new Set();
  return items.map((t) => {
    const dir = t.amount > 0 ? 1 : -1;
    const text = strip(`${t.title} ${t.counterparty}`);
    const scored = open
      .map((o, idx) => {
        if (o.dir !== dir || used.has(idx)) return null;
        const diff = Math.abs(Math.abs(t.amount) - o.amount);
        if (diff > 1) return null;
        const nameHit = words(o.name).some((w) => text.includes(w));
        const days = o.date ? Math.abs((new Date(t.date) - new Date(o.date)) / 86400000) : 999;
        return { idx, o, score: (diff < 0.01 ? 2 : 1) + (nameHit ? 3 : 0) - Math.min(2, days / 30) };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    if (best && best.score > 0.5) used.add(best.idx);
    return { ...t, match: best && best.score > 0.5 ? best.o : null, sure: !!best && best.score >= 3 };
  });
}
