// @ts-nocheck
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Upload, Landmark, Wallet, LineChart, FileWarning, Calculator, BellRing, Download, Plus, Trash2, Printer, CheckCircle2, AlertCircle, Info
} from 'lucide-react';
import {
  formatPLN, formatFullDate, formatShortDate, toISODate, addDays, parseDate, uid, taxConfig, buildCashEvents, balanceForecast, accountsOf, accountBefore,
  calculateContractFinancials, COST_CATEGORIES, ZUS_SOCIAL, ZUS_HEALTH, zusCalc, ZUS_YEARS, TAX_FORMS, monthLabel, addMonthKey
} from '@/lib/core';
import {
  decodeBytes, parseCSV, contractsFromRows, costsFromRows, TEMPLATE_CONTRACTS, TEMPLATE_COSTS, parseKsefXml, ksefToItem, parseBankStatement, matchTransactions, guessCategory
} from '@/lib/importers';

const field = 'w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm';
const label = 'block text-xs font-semibold text-slate-700 mb-1';
const primary = 'px-4 py-2.5 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5';
const ghost = 'px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5';
const card = 'bg-white rounded-2xl border border-slate-200 p-4';

export const TOOL_TABS = [
  ['import', Upload, 'Import'],
  ['konta', Landmark, 'Konta bankowe'],
  ['scenariusze', LineChart, 'Co jeśli'],
  ['wezwania', FileWarning, 'Wezwania do zapłaty'],
  ['zus', Calculator, 'ZUS 2026/2027'],
  ['przypomnienia', BellRing, 'Przypomnienia e-mail']
];

export default function Narzedzia({ initialTab = 'import', onClose, contracts, costs, settings, workspaceName, workspaceId, userEmail, demo, onSaveContract, onSaveCost, onSaveSettings, toast }) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const props = { contracts, costs, settings, workspaceName, workspaceId, userEmail, demo, onSaveContract, onSaveCost, onSaveSettings, toast };
  return (
    <div className="no-print fixed inset-0 z-[56] flex items-stretch sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs sm:p-4" onClick={onClose}>
      <div className="bg-[#F8FAFC] sm:rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl h-full sm:h-auto sm:max-h-[94vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="bg-[#1E293B] text-white px-4 sm:px-6 pt-4 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold tracking-[0.18em] text-[#DC2626] uppercase block">Narzędzia</span>
              <h2 className="text-lg font-bold">{TOOL_TABS.find((t) => t[0] === tab)?.[2]}</h2>
            </div>
            <button type="button" onClick={onClose} className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer" title="Zamknij (Esc)">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex gap-1 overflow-x-auto mt-3 -mx-1 px-1 pb-0 no-scrollbar">
            {TOOL_TABS.map(([id, Icon, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`shrink-0 px-3 py-2 rounded-t-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${tab === id ? 'bg-[#F8FAFC] text-slate-900' : 'text-slate-300 hover:text-white'}`}
              >
                <Icon className="w-4 h-4" />
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {tab === 'import' && <ImportTab {...props} />}
          {tab === 'konta' && <AccountsTab {...props} />}
          {tab === 'scenariusze' && <ScenarioTab {...props} />}
          {tab === 'wezwania' && <DemandTab {...props} />}
          {tab === 'zus' && <ZusTab {...props} />}
          {tab === 'przypomnienia' && <RemindersTab {...props} />}
        </div>
      </div>
    </div>
  );
}

function Note({ children, tone = 'slate' }) {
  const tones = { slate: 'bg-slate-50 border-slate-200 text-slate-700', amber: 'bg-amber-50 border-amber-200 text-amber-900', green: 'bg-emerald-50 border-emerald-200 text-emerald-900', red: 'bg-rose-50 border-rose-200 text-rose-900' };
  return <div className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed flex gap-2 ${tones[tone]}`}><Info className="w-4 h-4 shrink-0 mt-0.5" /><div>{children}</div></div>;
}

function downloadRows(rows, name) {
  const esc = (v) => (/[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const blob = new Blob(['﻿' + rows.map((r) => r.map(esc).join(';')).join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function readTable(file) {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import('read-excel-file/browser');
    return readSheet(file);
  }
  if (/\.xls$/i.test(file.name)) throw new Error('Stary format .xls: zapisz plik w Excelu jako .xlsx albo CSV.');
  return parseCSV(decodeBytes(await file.arrayBuffer()));
}

/* ============================================================================
   IMPORT: Excel/CSV (umowy, koszty), KSeF (XML), wyciąg bankowy (CSV, MT940)
   ========================================================================== */

function ImportTab({ contracts, costs, settings, onSaveContract, onSaveCost, toast }) {
  const [kind, setKind] = useState('contracts');
  const [preview, setPreview] = useState(null); // { kind, rows: [{ item, type, on, info }], errors, note }
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const firmNip = settings?.firm?.nip || '';

  const kinds = [
    ['contracts', 'Umowy z Excela / CSV', 'Klient, usługa, daty, kwota netto, liczba rat'],
    ['costs', 'Koszty z Excela / CSV', 'Nazwa, kategoria, data, kwota, VAT, czy zapłacono'],
    ['ksef', 'Faktury z KSeF (XML)', 'Pliki XML pobrane z KSeF: sprzedaż i zakupy'],
    ['bank', 'Wyciąg bankowy', 'CSV albo MT940: oznaczy opłacone raty i koszty']
  ];

  const onFiles = async (files) => {
    setErr('');
    setPreview(null);
    if (!files?.length) return;
    setBusy(true);
    try {
      if (kind === 'contracts' || kind === 'costs') {
        const rows = await readTable(files[0]);
        const { items, errors } = kind === 'contracts' ? contractsFromRows(rows, settings) : costsFromRows(rows);
        if (!items.length) throw new Error(errors[0] || 'Nie znaleźliśmy wierszy do importu. Sprawdź nagłówki kolumn (możesz pobrać wzór).');
        setPreview({ kind, rows: items.map((item) => ({ item, type: kind === 'contracts' ? 'sale' : 'cost', on: true })), errors });
      } else if (kind === 'ksef') {
        const rows = [];
        const errors = [];
        const known = new Set([...contracts.map((c) => c.ksef), ...costs.map((c) => c.ksef)].filter(Boolean));
        for (const f of Array.from(files)) {
          try {
            const inv = parseKsefXml(decodeBytes(await f.arrayBuffer()));
            const r = ksefToItem(inv, firmNip, settings);
            const dup = known.has(inv.number);
            rows.push({ ...r, on: !dup, info: dup ? 'już zaimportowana' : '', inv });
          } catch (e) {
            errors.push(`${f.name}: ${e.message}`);
          }
        }
        if (!rows.length) throw new Error(errors[0] || 'Brak faktur w plikach.');
        setPreview({ kind, rows, errors, note: firmNip ? '' : 'Wpisz NIP firmy w zakładce „Wezwania do zapłaty” (dane firmy), żeby odróżnić sprzedaż od zakupów. Bez NIP wszystkie faktury traktujemy jak koszty.' });
      } else {
        const text = decodeBytes(await files[0].arrayBuffer());
        const { format, items } = parseBankStatement(text);
        if (!items.length) throw new Error('Nie znaleźliśmy operacji w pliku.');
        const matched = matchTransactions(items, contracts, costs, settings);
        setPreview({
          kind,
          format,
          rows: matched.map((t) => ({
            t,
            on: !!t.match && t.sure,
            addCost: false,
            category: guessCategory(`${t.counterparty} ${t.title}`)
          })),
          errors: []
        });
      }
    } catch (e) {
      setErr(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  const setRow = (i, patch) => setPreview((p) => ({ ...p, rows: p.rows.map((r, k) => (k === i ? { ...r, ...patch } : r)) }));

  const apply = () => {
    if (!preview) return;
    let n = 0;
    if (preview.kind === 'bank') {
      const byContract = {};
      const getCtr = (id) => (byContract[id] = byContract[id] || JSON.parse(JSON.stringify(contracts.find((c) => c.id === id))));
      preview.rows.forEach(({ t, on, addCost, category }) => {
        if (on && t.match) {
          const ref = t.match.ref;
          if (ref.kind === 'cost') {
            const c = costs.find((k) => k.id === ref.costId);
            if (c) onSaveCost({ ...c, paid: true, date: t.date });
          } else {
            const c = getCtr(ref.contractId);
            if (ref.kind === 'inst') c.installments = c.installments.map((i) => (i.id === ref.installmentId ? { ...i, paid: true } : i));
            if (ref.kind === 'sub') c.subStatus = 'Zapłacono';
            if (ref.kind === 'ccost') c.costs = c.costs.map((k, idx) => (idx === ref.costIndex ? { ...k, paid: true } : k));
          }
          n++;
        } else if (!t.match && addCost && t.amount < 0) {
          const zus = category === ZUS_SOCIAL || category === ZUS_HEALTH;
          const gross = Math.abs(t.amount);
          onSaveCost({ id: uid('cost'), name: [t.counterparty, t.title].filter(Boolean).join(' • ').slice(0, 120) || 'Wydatek z wyciągu', category, date: t.date, netAmount: zus ? gross : Math.round((gross / 1.23) * 100) / 100, vatRate: zus ? 0 : 23, paid: true, serviceName: '', notes: 'Z wyciągu bankowego (sprawdź stawkę VAT)' });
          n++;
        }
      });
      Object.values(byContract).forEach((c) => onSaveContract(c));
    } else {
      preview.rows.forEach((r) => {
        if (!r.on) return;
        if (r.type === 'sale') onSaveContract(r.item);
        else onSaveCost(r.item);
        n++;
      });
    }
    toast(`Zaimportowano: ${n}`);
    setPreview(null);
  };

  const selected = preview ? preview.rows.filter((r) => r.on || r.addCost).length : 0;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kinds.map(([id, name, hint]) => (
          <button key={id} type="button" onClick={() => { setKind(id); setPreview(null); setErr(''); }} className={`text-left p-3 rounded-2xl border cursor-pointer ${kind === id ? 'border-[#991B1B] bg-white ring-2 ring-[#991B1B]/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
            <div className="text-sm font-bold text-slate-900">{name}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{hint}</div>
          </button>
        ))}
      </div>

      <div className={card + ' space-y-3'}>
        {kind === 'contracts' && <Note>Pierwszy wiersz to nagłówki. Rozpoznajemy kolumny: <b>Klient, Usługa, Status, Data startu, Data końca, Netto</b> (albo Brutto), <b>Liczba rat, Wpłacono, Podwykonawca, Koszt podwykonawcy, Notatki</b>. Raty rozłożą się co miesiąc.</Note>}
        {kind === 'costs' && <Note>Kolumny: <b>Nazwa, Kategoria, Data, Netto</b> (albo Brutto), <b>VAT %, Zapłacono</b> (tak/nie). Kategorię zgadniemy z nazwy, jeśli jej nie ma.</Note>}
        {kind === 'ksef' && <Note>W KSeF (albo w programie księgowym) pobierz faktury jako pliki XML i wybierz je tutaj, można kilka naraz. Faktury, w których sprzedawcą jest Twoja firma (NIP {firmNip || 'nie wpisany'}), staną się umowami z ratą; pozostałe kosztami. Te same faktury drugi raz się nie zaimportują. Bezpośrednie połączenie z KSeF tokenem dodamy w kolejnym kroku.</Note>}
        {kind === 'bank' && <Note>Pobierz z banku historię operacji w formacie <b>CSV</b> albo <b>MT940</b>. Wpływy dopasujemy do nieopłaconych rat (kwota i nazwa klienta), wydatki do kosztów i podwykonawców. Ty zatwierdzasz każde dopasowanie. Wydatki bez pary możesz dodać jako koszty.</Note>}

        <div className="flex flex-wrap items-center gap-2">
          <label className={primary + (busy ? ' opacity-50' : '')}>
            <Upload className="w-4 h-4" />
            {busy ? 'Czytam plik…' : 'Wybierz plik'}
            <input
              type="file"
              className="hidden"
              multiple={kind === 'ksef'}
              accept={kind === 'ksef' ? '.xml' : kind === 'bank' ? '.csv,.txt,.sta,.mt940,.940' : '.xlsx,.csv,.txt'}
              onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }}
            />
          </label>
          {kind === 'contracts' && <button type="button" className={ghost} onClick={() => downloadRows(TEMPLATE_CONTRACTS, 'wzor_umowy.csv')}><Download className="w-4 h-4" />Wzór tabeli umów</button>}
          {kind === 'costs' && <button type="button" className={ghost} onClick={() => downloadRows(TEMPLATE_COSTS, 'wzor_koszty.csv')}><Download className="w-4 h-4" />Wzór tabeli kosztów</button>}
        </div>
        {err && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{err}</div>}
      </div>

      {preview && (
        <div className={card + ' space-y-3'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-slate-900">
              Podgląd{preview.format ? ` (${preview.format})` : ''}: {preview.rows.length} {preview.kind === 'bank' ? 'operacji' : 'pozycji'}
            </div>
            <button type="button" className={primary} disabled={!selected} onClick={apply}>
              <CheckCircle2 className="w-4 h-4" />
              {preview.kind === 'bank' ? `Zapisz zaznaczone (${selected})` : `Importuj zaznaczone (${selected})`}
            </button>
          </div>
          {preview.note && <Note tone="amber">{preview.note}</Note>}
          {preview.errors?.length > 0 && <Note tone="amber">Pominięte: {preview.errors.slice(0, 5).join('; ')}{preview.errors.length > 5 ? ` i ${preview.errors.length - 5} więcej` : ''}</Note>}
          <div className="overflow-x-auto -mx-4 px-4">
            {preview.kind === 'bank' ? (
              <table className="w-full text-xs min-w-[640px]">
                <thead><tr className="text-left text-slate-500 border-b"><th className="py-1.5 pr-2"></th><th className="pr-2">Data</th><th className="pr-2 text-right">Kwota</th><th className="pr-2">Kontrahent / tytuł</th><th>Dopasowanie</th></tr></thead>
                <tbody>
                  {preview.rows.map((r, i) => (
                    <tr key={i} className="border-b border-slate-100 align-top">
                      <td className="py-1.5 pr-2">
                        {r.t.match ? <input type="checkbox" checked={r.on} onChange={(e) => setRow(i, { on: e.target.checked })} /> : r.t.amount < 0 ? <input type="checkbox" checked={r.addCost} onChange={(e) => setRow(i, { addCost: e.target.checked })} title="Dodaj jako koszt" /> : null}
                      </td>
                      <td className="pr-2 whitespace-nowrap">{formatShortDate(r.t.date)}</td>
                      <td className={`pr-2 text-right font-bold whitespace-nowrap ${r.t.amount > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{formatPLN(r.t.amount)}</td>
                      <td className="pr-2 max-w-[260px]"><div className="font-semibold text-slate-800 truncate">{r.t.counterparty || '—'}</div><div className="text-slate-500 truncate">{r.t.title}</div></td>
                      <td>
                        {r.t.match ? (
                          <span className={r.t.sure ? 'text-emerald-700' : 'text-amber-700'}>{r.t.match.dir > 0 ? 'Wpłata: ' : 'Zapłacono: '}{r.t.match.label}{r.t.sure ? '' : ' (sprawdź)'}</span>
                        ) : r.t.amount < 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-500">
                            Brak pary. Dodać jako koszt:
                            <select value={r.category} onChange={(e) => setRow(i, { category: e.target.value })} className="px-1.5 py-0.5 rounded border border-slate-300 text-xs">
                              {COST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                            </select>
                          </span>
                        ) : (
                          <span className="text-slate-400">Brak raty o tej kwocie</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-xs min-w-[600px]">
                <thead><tr className="text-left text-slate-500 border-b"><th className="py-1.5 pr-2"></th><th className="pr-2">Rodzaj</th><th className="pr-2">Nazwa</th><th className="pr-2">Data</th><th className="pr-2 text-right">Netto</th><th>Szczegóły</th></tr></thead>
                <tbody>
                  {preview.rows.map((r, i) => (
                    <tr key={i} className="border-b border-slate-100 align-top">
                      <td className="py-1.5 pr-2"><input type="checkbox" checked={r.on} onChange={(e) => setRow(i, { on: e.target.checked })} /></td>
                      <td className="pr-2 whitespace-nowrap">{r.type === 'sale' ? <span className="text-emerald-700 font-semibold">Umowa</span> : <span className="text-rose-700 font-semibold">Koszt</span>}</td>
                      <td className="pr-2 font-semibold text-slate-800">{r.type === 'sale' ? r.item.clientName : r.item.name}</td>
                      <td className="pr-2 whitespace-nowrap">{formatShortDate(r.type === 'sale' ? r.item.startDate : r.item.date)}</td>
                      <td className="pr-2 text-right whitespace-nowrap font-bold">{formatPLN(r.type === 'sale' ? r.item.netValue : r.item.netAmount)}</td>
                      <td className="text-slate-500">
                        {r.type === 'sale'
                          ? `${r.item.serviceName} • ${r.item.installments.length} ${r.item.installments.length === 1 ? 'rata' : 'raty'}${r.item.installments.some((x) => x.paid) ? ` • wpłacono ${formatPLN(r.item.installments.filter((x) => x.paid).reduce((s, x) => s + x.amount, 0))}` : ''}`
                          : (
                            <select value={r.item.category} onChange={(e) => setRow(i, { item: { ...r.item, category: e.target.value, vatRate: [ZUS_SOCIAL, ZUS_HEALTH].includes(e.target.value) ? 0 : r.item.vatRate } })} className="px-1.5 py-0.5 rounded border border-slate-300 text-xs">
                              {COST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                            </select>
                          )}
                        {r.type === 'cost' && <span> • VAT {r.item.vatRate}% • {r.item.paid ? 'zapłacony' : 'do zapłaty'}</span>}
                        {r.info && <span className="text-amber-700"> • {r.info}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ============================================================================
   KONTA BANKOWE
   ========================================================================== */

function AccountsTab({ contracts, costs, settings, onSaveSettings, toast }) {
  const cfg = taxConfig(settings);
  const initial = Array.isArray(settings.accounts) && settings.accounts.length ? settings.accounts : [{ id: 'main', name: 'Konto firmowe', opening: Number(cfg.opening.cash) || 0 }];
  const [list, setList] = useState(initial);
  const [taxAcc, setTaxAcc] = useState(settings.taxAccountId || initial[0].id);
  const [openDate, setOpenDate] = useState(cfg.opening.date || '');
  const today = toISODate(new Date());
  const draftSettings = { ...settings, accounts: list, taxAccountId: taxAcc, opening: { ...cfg.opening, date: openDate, cash: list.reduce((s, a) => s + (Number(a.opening) || 0), 0) } };
  const cash = useMemo(() => buildCashEvents(contracts, costs, draftSettings), [contracts, costs, JSON.stringify(draftSettings.accounts), taxAcc, openDate]);

  const save = () => {
    onSaveSettings(draftSettings);
    toast('Zapisano konta bankowe.');
  };

  return (
    <>
      <Note>Dodaj wszystkie konta firmy (np. główne, VAT, oszczędnościowe). Stan każdego wpisz na dzień bilansu otwarcia. Przy umowie i koszcie wybierasz konto, na które wpływa albo z którego wychodzi pieniądz; podatki idą z konta wybranego niżej. Suma kont to stan konta w bilansie otwarcia.</Note>
      <div className={card + ' space-y-3'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={label}>Data bilansu otwarcia (stan kont na ten dzień)</label>
            <input type="date" value={openDate} onChange={(e) => setOpenDate(e.target.value)} className={field} />
          </div>
          <div>
            <label className={label}>Podatki (VAT, PIT/CIT) płacę z konta</label>
            <select value={taxAcc} onChange={(e) => setTaxAcc(e.target.value)} className={field}>
              {list.map((a) => <option key={a.id} value={a.id}>{a.name || 'Konto'}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-2">
          {list.map((a, i) => (
            <div key={a.id} className="grid grid-cols-[1fr_120px_auto] sm:grid-cols-[1fr_160px_140px_140px_auto] gap-2 items-end">
              <div>
                {i === 0 && <label className={label}>Nazwa konta</label>}
                <input value={a.name} onChange={(e) => setList(list.map((x) => (x.id === a.id ? { ...x, name: e.target.value } : x)))} className={field} placeholder="np. mBank firmowy" />
              </div>
              <div>
                {i === 0 && <label className={label}>Stan na dzień bilansu</label>}
                <input type="number" value={a.opening} onChange={(e) => setList(list.map((x) => (x.id === a.id ? { ...x, opening: Number(e.target.value) || 0 } : x)))} className={field} />
              </div>
              <div className="hidden sm:block">
                {i === 0 && <label className={label}>Stan dziś</label>}
                <div className="px-3 py-2 text-sm font-bold">{openDate ? formatPLN(accountBefore(cash, a.id, addDays(today, 1))) : '—'}</div>
              </div>
              <div className="hidden sm:block">
                {i === 0 && <label className={label}>Za 30 dni</label>}
                <div className={`px-3 py-2 text-sm font-bold ${openDate && accountBefore(cash, a.id, addDays(today, 31)) < 0 ? 'text-rose-700' : ''}`}>{openDate ? formatPLN(accountBefore(cash, a.id, addDays(today, 31))) : '—'}</div>
              </div>
              <button type="button" disabled={list.length === 1} onClick={() => { setList(list.filter((x) => x.id !== a.id)); if (taxAcc === a.id) setTaxAcc(list[0].id); }} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer" title="Usuń konto">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 justify-between">
          <button type="button" className={ghost} onClick={() => setList([...list, { id: uid('acc'), name: '', opening: 0 }])}><Plus className="w-4 h-4" />Dodaj konto</button>
          <button type="button" className={primary} onClick={save}>Zapisz konta</button>
        </div>
        {!openDate && <Note tone="amber">Bez daty bilansu otwarcia nie liczymy stanu kont. Wpisz datę, na którą znasz stan każdego konta.</Note>}
      </div>
    </>
  );
}

/* ============================================================================
   CO JEŚLI: scenariusze cash flow
   ========================================================================== */

function Chart({ base, scen }) {
  const W = 720, H = 200, P = 6;
  const all = [...base.points, ...scen.points].map((p) => p.value);
  const min = Math.min(0, ...all), max = Math.max(1, ...all);
  const n = base.points.length - 1 || 1;
  const x = (i) => P + (i / n) * (W - 2 * P);
  const y = (v) => H - P - ((v - min) / (max - min || 1)) * (H - 2 * P);
  const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const months = base.points.map((p, i) => [p, i]).filter(([p]) => p.date.endsWith('-01'));
  return (
    <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full h-auto">
      <line x1={P} x2={W - P} y1={y(0)} y2={y(0)} stroke="#94A3B8" strokeDasharray="4 4" />
      {months.map(([p, i]) => (
        <text key={p.date} x={x(i)} y={H + 12} fontSize="10" fill="#64748B" textAnchor="middle">{formatShortDate(p.date).slice(0, 5)}</text>
      ))}
      <path d={path(base.points)} fill="none" stroke="#94A3B8" strokeWidth="2" />
      <path d={path(scen.points)} fill="none" stroke="#991B1B" strokeWidth="2.5" />
    </svg>
  );
}

function ScenarioTab({ contracts, costs, settings }) {
  const today = toISODate(new Date());
  const [s, setS] = useState({ delay: 0, client: '', drop: 0, lostClient: '', newCost: 0, newCostFrom: today, newCostMonths: 12, newDeal: 0, newDealDate: addDays(today, 30), horizon: 180 });
  const set = (k) => (e) => setS({ ...s, [k]: e.target.type === 'number' || e.target.type === 'range' ? Number(e.target.value) || 0 : e.target.value });
  const clients = Array.from(new Set(contracts.map((c) => c.clientName))).sort();
  const cfg = taxConfig(settings);
  const noOpening = !cfg.opening.date;
  const st = noOpening ? { ...settings, opening: { ...cfg.opening, date: today, cash: 0 } } : settings;

  const result = useMemo(() => {
    const vat = Number(settings.vatRate) || 0;
    const sc = contracts
      .filter((c) => !(s.lostClient && c.clientName === s.lostClient))
      .map((c) => {
        const hit = !s.client || c.clientName === s.client;
        const factor = 1 - (s.drop || 0) / 100;
        return {
          ...c,
          netValue: hit && s.drop ? Math.round(c.netValue * factor) : c.netValue,
          installments: (c.installments || []).map((i) => {
            if (i.paid || !hit) return i;
            return { ...i, amount: Math.round(i.amount * factor), dueDate: s.delay ? addDays(i.dueDate, s.delay) : i.dueDate };
          })
        };
      });
    // utracony klient: zostają raty już opłacone
    if (s.lostClient) contracts.filter((c) => c.clientName === s.lostClient).forEach((c) => sc.push({ ...c, installments: (c.installments || []).filter((i) => i.paid) }));
    const extraCosts = [];
    if (s.newCost > 0) {
      for (let k = 0; k < Math.max(1, s.newCostMonths); k++) {
        const d = parseDate(s.newCostFrom || today);
        const dd = new Date(d.getFullYear(), d.getMonth() + k, Math.min(d.getDate(), 28));
        extraCosts.push({ id: `sc-${k}`, name: 'Nowy koszt (scenariusz)', category: 'Inne', date: toISODate(dd), netAmount: Math.round(s.newCost / 1.23), vatRate: 23, paid: false });
      }
    }
    if (s.newDeal > 0) {
      sc.push({ id: 'sc-deal', clientName: 'Nowy klient (scenariusz)', serviceName: '', status: 'Zaplanowane', startDate: s.newDealDate, endDate: s.newDealDate, netValue: s.newDeal, installments: [{ id: 'x', label: 'Całość', amount: Math.round(s.newDeal * (1 + vat / 100)), dueDate: s.newDealDate, paid: false }], subStatus: 'Brak', subCost: 0 });
    }
    const base = balanceForecast(buildCashEvents(contracts, costs, st), today, s.horizon);
    const scen = balanceForecast(buildCashEvents(sc, [...costs, ...extraCosts], st), today, s.horizon);
    return { base, scen };
  }, [contracts, costs, settings, JSON.stringify(s)]);

  const Stat = ({ title, b, v, date }) => (
    <div className="bg-white rounded-2xl border border-slate-200 p-3">
      <div className="text-[11px] font-semibold text-slate-500">{title}</div>
      <div className={`text-lg font-extrabold ${v < 0 ? 'text-rose-700' : 'text-slate-900'}`}>{formatPLN(v)}</div>
      <div className="text-[11px] text-slate-500">dziś bez zmian: {formatPLN(b)}{date ? ` • ${formatShortDate(date)}` : ''}</div>
    </div>
  );

  return (
    <>
      <Note>Sprawdź, co się stanie z pieniędzmi na koncie, zanim to się stanie. Niczego tu nie zapisujemy: zmieniasz suwaki i od razu widzisz saldo. Szara linia: plan jak dziś. Czerwona: Twój scenariusz. VAT i zaliczki PIT/CIT przeliczają się same.</Note>
      {noOpening && <Note tone="amber">Nie ma bilansu otwarcia, więc liczymy od zera na dziś. Wpisz stan konta w „Usługi i podatki” albo w „Konta bankowe”, a saldo będzie prawdziwe.</Note>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className={card + ' space-y-3'}>
          <div className="text-sm font-bold text-slate-900">Klienci płacą później albo mniej</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className={label}>Kogo dotyczy</label>
              <select value={s.client} onChange={set('client')} className={field}>
                <option value="">Wszyscy klienci</option>
                {clients.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Opóźnienie wpłat: {s.delay} dni</label>
              <input type="range" min="0" max="120" step="5" value={s.delay} onChange={set('delay')} className="w-full" />
            </div>
            <div>
              <label className={label}>Mniej pieniędzy: {s.drop}%</label>
              <input type="range" min="0" max="80" step="5" value={s.drop} onChange={set('drop')} className="w-full" />
            </div>
            <div>
              <label className={label}>Tracę klienta (bez dalszych rat)</label>
              <select value={s.lostClient} onChange={set('lostClient')} className={field}>
                <option value="">Nikogo</option>
                {clients.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className={card + ' space-y-3'}>
          <div className="text-sm font-bold text-slate-900">Nowe wydatki i nowa umowa</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className={label}>Nowy koszt co miesiąc (brutto)</label>
              <input type="number" min="0" step="100" value={s.newCost || ''} onChange={set('newCost')} className={field} placeholder="np. 6000 (pracownik)" />
            </div>
            <div>
              <label className={label}>Od kiedy / ile miesięcy</label>
              <div className="flex gap-1.5">
                <input type="date" value={s.newCostFrom} onChange={set('newCostFrom')} className={field} />
                <input type="number" min="1" max="36" value={s.newCostMonths} onChange={set('newCostMonths')} className={field + ' w-16'} />
              </div>
            </div>
            <div>
              <label className={label}>Nowa umowa (netto)</label>
              <input type="number" min="0" step="500" value={s.newDeal || ''} onChange={set('newDeal')} className={field} placeholder="np. 12000" />
            </div>
            <div>
              <label className={label}>Wpłata od klienta</label>
              <input type="date" value={s.newDealDate} onChange={set('newDealDate')} className={field} />
            </div>
          </div>
        </div>
      </div>

      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-slate-900">Saldo konta dzień po dniu</div>
          <select value={s.horizon} onChange={set('horizon')} className="px-2 py-1 rounded-lg border border-slate-300 text-xs">
            <option value="90">3 miesiące</option>
            <option value="180">6 miesięcy</option>
            <option value="365">12 miesięcy</option>
          </select>
        </div>
        <Chart base={result.base} scen={result.scen} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Stat title="Najniższe saldo" b={result.base.min.value} v={result.scen.min.value} date={result.scen.min.date} />
          <Stat title="Saldo na koniec okresu" b={result.base.end} v={result.scen.end} />
          <div className={`rounded-2xl border p-3 ${result.scen.firstNegative ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <div className="text-[11px] font-semibold text-slate-600">Czy zabraknie pieniędzy?</div>
            {result.scen.firstNegative ? (
              <div className="text-sm font-bold text-rose-800 mt-1">Tak: od {formatFullDate(result.scen.firstNegative.date)} saldo spada poniżej zera.</div>
            ) : (
              <div className="text-sm font-bold text-emerald-800 mt-1">Nie, saldo cały czas powyżej zera.</div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/* ============================================================================
   WEZWANIA DO ZAPŁATY
   ========================================================================== */

export function firmOf(settings, workspaceName) {
  const f = settings?.firm || {};
  return { name: f.name || workspaceName || '', nip: f.nip || '', address: f.address || '', city: f.city || '', bank: f.bank || '', email: f.email || '', phone: f.phone || '' };
}

function DemandTab({ contracts, settings, workspaceName, onSaveSettings, toast }) {
  const [firm, setFirm] = useState(firmOf(settings, workspaceName));
  const [days, setDays] = useState(7);
  const [letter, setLetter] = useState(null);
  const today = toISODate(new Date());
  const overdue = contracts
    .map((c) => ({ c, items: (c.installments || []).filter((i) => !i.paid && i.dueDate && i.dueDate < today) }))
    .filter((x) => x.items.length);

  const saveFirm = () => {
    onSaveSettings({ ...settings, firm });
    toast('Zapisano dane firmy.');
  };
  const F = (k, t, ph = '') => (
    <div>
      <label className={label}>{t}</label>
      <input value={firm[k]} onChange={(e) => setFirm({ ...firm, [k]: e.target.value })} className={field} placeholder={ph} />
    </div>
  );

  return (
    <>
      <div className={card + ' space-y-3'}>
        <div className="text-sm font-bold text-slate-900">Dane Twojej firmy (do wezwań i rozpoznawania faktur z KSeF)</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {F('name', 'Nazwa firmy')}
          {F('nip', 'NIP', '0000000000')}
          {F('address', 'Adres', 'ul. Przykładowa 1, 00-000 Warszawa')}
          {F('city', 'Miejscowość (do daty pisma)', 'Warszawa')}
          {F('bank', 'Numer konta do wpłat', 'PL00 0000 0000 0000 0000 0000 0000')}
          {F('email', 'E-mail i telefon w stopce', 'biuro@firma.pl, 600 000 000')}
        </div>
        <div className="flex justify-end"><button type="button" className={primary} onClick={saveFirm}>Zapisz dane firmy</button></div>
      </div>

      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-slate-900">Raty po terminie ({overdue.reduce((s, x) => s + x.items.length, 0)})</div>
          <label className="text-xs text-slate-600 inline-flex items-center gap-1.5">
            Termin zapłaty w wezwaniu:
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="px-2 py-1 rounded-lg border border-slate-300 text-xs">
              {[3, 7, 14].map((d) => <option key={d} value={d}>{d} dni</option>)}
            </select>
          </label>
        </div>
        {overdue.length === 0 && <div className="text-sm text-emerald-700 flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />Wszyscy klienci płacą w terminie.</div>}
        {overdue.map(({ c, items }) => {
          const sum = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
          return (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border border-slate-200 rounded-xl px-3 py-2.5">
              <div>
                <div className="text-sm font-bold text-slate-900">{c.clientName}</div>
                <div className="text-[11px] text-slate-500">{items.map((i) => `${i.label} (${formatShortDate(i.dueDate)})`).join(', ')}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-rose-700">{formatPLN(sum)}</span>
                <button type="button" className={ghost} onClick={() => setLetter({ c, items, sum })}><Printer className="w-4 h-4" />Wezwanie</button>
              </div>
            </div>
          );
        })}
        <Note>Wezwanie przypomina o kwocie, terminie i numerze konta, wspomina o odsetkach ustawowych za opóźnienie w transakcjach handlowych i rekompensacie za koszty odzyskiwania należności. Kwotę odsetek najlepiej policzyć z księgową.</Note>
      </div>
      {letter && createPortal(<DemandLetter {...letter} firm={firm} days={days} onClose={() => setLetter(null)} />, document.body)}
    </>
  );
}

function DemandLetter({ c, items, sum, firm, days, onClose }) {
  const today = toISODate(new Date());
  useEffect(() => {
    document.body.classList.add('bbd-printing');
    return () => document.body.classList.remove('bbd-printing');
  }, []);
  const deadline = addDays(today, days);
  const [addr, setAddr] = useState('');
  return (
    <div className="fixed inset-0 z-[70] bg-slate-900/70 overflow-y-auto p-2 sm:p-6" onClick={onClose}>
      <div className="max-w-[820px] mx-auto space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="no-print flex flex-wrap items-start justify-end gap-2">
          <textarea value={addr} onChange={(e) => setAddr(e.target.value)} rows={2} placeholder="Adres klienta (opcjonalnie), np. ul. Polna 2, 00-001 Warszawa" className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm" />
          <button type="button" className={primary} onClick={() => window.print()}><Printer className="w-4 h-4" />Drukuj / zapisz PDF</button>
          <button type="button" className="px-4 py-2.5 rounded-xl bg-white text-slate-700 text-sm font-semibold cursor-pointer" onClick={onClose}>Zamknij</button>
        </div>
        <div id="print-area" className="print-letter bg-white shadow-xl p-8 sm:p-12 text-[13px] leading-relaxed text-slate-900">
          <div className="flex justify-between gap-6">
            <div>
              <div className="font-bold">{firm.name}</div>
              {firm.address && <div>{firm.address}</div>}
              {firm.nip && <div>NIP: {firm.nip}</div>}
            </div>
            <div className="text-right">{firm.city ? `${firm.city}, ` : ''}{formatFullDate(today)}</div>
          </div>
          <div className="mt-8 ml-auto w-1/2">
            <div className="font-bold">{c.clientName}</div>
            {addr && <div className="whitespace-pre-line">{addr}</div>}
          </div>
          <h1 className="text-center text-lg font-bold mt-10 tracking-wide">PRZEDSĄDOWE WEZWANIE DO ZAPŁATY</h1>
          <p className="mt-6">
            Działając w imieniu {firm.name || 'naszej firmy'}, wzywamy do zapłaty kwoty <b>{formatPLN(sum)}</b> z tytułu
            {c.serviceName ? ` usługi „${c.serviceName}”` : ' wykonanej usługi'}, zgodnie z poniższym zestawieniem:
          </p>
          <table className="w-full mt-4 border-collapse">
            <thead>
              <tr>
                {['Pozycja', 'Termin płatności', 'Dni po terminie', 'Kwota brutto'].map((h) => <th key={h} className="border border-slate-400 px-2 py-1 bg-slate-100 text-left">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td className="border border-slate-400 px-2 py-1">{i.label}</td>
                  <td className="border border-slate-400 px-2 py-1">{formatFullDate(i.dueDate)}</td>
                  <td className="border border-slate-400 px-2 py-1">{Math.round((parseDate(today) - parseDate(i.dueDate)) / 86400000)}</td>
                  <td className="border border-slate-400 px-2 py-1 text-right">{formatPLN(i.amount)}</td>
                </tr>
              ))}
              <tr>
                <td colSpan={3} className="border border-slate-400 px-2 py-1 text-right font-bold">Razem</td>
                <td className="border border-slate-400 px-2 py-1 text-right font-bold">{formatPLN(sum)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-4">
            Prosimy o wpłatę w terminie <b>{days} dni</b> od otrzymania wezwania, nie później niż do <b>{formatFullDate(deadline)}</b>
            {firm.bank ? <>, na rachunek <b>{firm.bank}</b></> : ''}.
          </p>
          <p className="mt-3">
            Informujemy, że od kwot nieuregulowanych w terminie przysługują odsetki ustawowe za opóźnienie w transakcjach handlowych
            oraz rekompensata za koszty odzyskiwania należności, zgodnie z ustawą z dnia 8 marca 2013 r. o przeciwdziałaniu nadmiernym
            opóźnieniom w transakcjach handlowych. Brak wpłaty w podanym terminie skieruje sprawę na drogę postępowania sądowego, co
            narazi Państwa na dodatkowe koszty.
          </p>
          <p className="mt-3">Jeżeli płatność została już wykonana, prosimy uznać to pismo za nieaktualne i przyjąć nasze podziękowania.</p>
          <div className="mt-16 flex justify-end">
            <div className="text-center w-64 border-t border-slate-400 pt-1 text-[11px] text-slate-600">podpis</div>
          </div>
          {firm.email && <div className="mt-10 text-[11px] text-slate-500 border-t border-slate-200 pt-2">Kontakt: {firm.email}</div>}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   ZUS: kalkulator składek na 2026 i 2027
   ========================================================================== */

function ZusTab({ settings, onSaveCost, toast }) {
  const cfg = taxConfig(settings);
  const now = new Date();
  const [z, setZ] = useState({
    year: now.getFullYear() >= 2027 || now.getMonth() === 11 ? 2027 : now.getFullYear(),
    month: now.getMonth() === 11 ? 1 : now.getMonth() + 2,
    type: 'duzy',
    sickness: true,
    taxForm: cfg.taxForm === 'cit' ? 'skala' : cfg.taxForm,
    income: 10000,
    revenueYear: 200000
  });
  const r = zusCalc(z);
  const payMonth = `${z.year}-${String(z.month).padStart(2, '0')}`;
  const payDate = `${addMonthKey(payMonth, 1)}-20`;
  const save = () => {
    const name = monthLabel(payMonth);
    if (r.social) onSaveCost({ id: uid('cost'), name: `ZUS społeczny za ${name}`, category: ZUS_SOCIAL, date: payDate, netAmount: r.social, vatRate: 0, paid: false, serviceName: '', notes: 'Z kalkulatora ZUS' });
    if (r.health) onSaveCost({ id: uid('cost'), name: `Składka zdrowotna za ${name}`, category: ZUS_HEALTH, date: payDate, netAmount: r.health, vatRate: 0, paid: false, serviceName: '', notes: 'Z kalkulatora ZUS' });
    toast(`Dodano ZUS za ${name} (termin ${formatShortDate(payDate)})`);
  };
  const set = (k, num) => (e) => setZ({ ...z, [k]: num ? Number(e.target.value) || 0 : e.target.value });
  const zl = (v) => `${(Number(v) || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`;
  const row = (t, v) => <div className="flex justify-between text-xs py-1 border-b border-slate-100"><span className="text-slate-600">{t}</span><b>{zl(v)}</b></div>;

  return (
    <>
      <Note>{ZUS_YEARS[z.year]?.note || r.note} Limit odliczenia składki zdrowotnej przy podatku liniowym: 2026 r. 14 100 zł, 2027 r. 15 100 zł (aplikacja liczy go sama dla każdego roku).</Note>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className={card + ' grid grid-cols-2 gap-2.5 content-start'}>
          <div>
            <label className={label}>Rok</label>
            <select value={z.year} onChange={set('year', true)} className={field}>{Object.keys(ZUS_YEARS).map((y) => <option key={y}>{y}</option>)}</select>
          </div>
          <div>
            <label className={label}>Miesiąc składki</label>
            <select value={z.month} onChange={set('month', true)} className={field}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthLabel(`2000-${String(i + 1).padStart(2, '0')}`).replace(' 2000', '')}</option>)}</select>
          </div>
          <div className="col-span-2">
            <label className={label}>Rodzaj składek społecznych</label>
            <select value={z.type} onChange={set('type')} className={field}>
              <option value="duzy">Pełny ZUS (60% przeciętnego wynagrodzenia)</option>
              <option value="preferencyjny">Preferencyjny, „mały ZUS” (30% płacy minimalnej)</option>
              <option value="start">Ulga na start (tylko składka zdrowotna)</option>
            </select>
          </div>
          <label className="col-span-2 text-xs text-slate-700 inline-flex items-center gap-2">
            <input type="checkbox" checked={z.sickness} onChange={(e) => setZ({ ...z, sickness: e.target.checked })} />
            Dobrowolne ubezpieczenie chorobowe
          </label>
          <div className="col-span-2">
            <label className={label}>Forma opodatkowania</label>
            <select value={z.taxForm} onChange={set('taxForm')} className={field}>
              {TAX_FORMS.filter((f) => f.id !== 'cit').map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>
          {z.taxForm === 'ryczalt' ? (
            <div className="col-span-2">
              <label className={label}>Przewidywany przychód w roku (zł)</label>
              <input type="number" value={z.revenueYear} onChange={set('revenueYear', true)} className={field} />
            </div>
          ) : (
            <div className="col-span-2">
              <label className={label}>Dochód w poprzednim miesiącu (przychód − koszty − ZUS społeczny)</label>
              <input type="number" value={z.income} onChange={set('income', true)} className={field} />
            </div>
          )}
        </div>
        <div className={card + ' space-y-2'}>
          <div className="text-sm font-bold text-slate-900">Do zapłaty za {monthLabel(payMonth)} (termin {formatShortDate(payDate)})</div>
          {r.base > 0 && <div className="text-[11px] text-slate-500">Podstawa składek społecznych: {zl(r.base)}</div>}
          {row('Emerytalna 19,52%', r.parts.emerytalna)}
          {row('Rentowa 8%', r.parts.rentowa)}
          {row('Chorobowa 2,45%', r.parts.chorobowa)}
          {row('Wypadkowa 1,67%', r.parts.wypadkowa)}
          {row('Fundusz Pracy i Solidarnościowy 2,45%', r.parts.fp)}
          <div className="flex justify-between text-sm py-1.5"><span className="font-semibold">ZUS społeczny</span><b>{zl(r.social)}</b></div>
          <div className="flex justify-between text-sm py-1.5 border-t border-slate-200"><span className="font-semibold">Składka zdrowotna <span className="text-[11px] font-normal text-slate-500">({r.healthNote})</span></span><b>{zl(r.health)}</b></div>
          <div className="flex justify-between text-base py-2 border-t-2 border-slate-300"><span className="font-bold">Razem</span><b className="text-[#991B1B]">{zl(r.total)}</b></div>
          <div className="flex justify-end"><button type="button" className={primary} onClick={save}><Plus className="w-4 h-4" />Dodaj do kosztów firmy</button></div>
          <div className="text-[10px] text-slate-500">Wyliczenie orientacyjne. Wypadkowa 1,67% dotyczy firm zgłaszających do 9 osób.</div>
        </div>
      </div>
    </>
  );
}

/* ============================================================================
   PRZYPOMNIENIA E-MAIL
   ========================================================================== */

export const DEFAULT_REMINDERS = { enabled: false, emails: '', daysBefore: 3, taxes: true, overdue: true, costs: true, negative: true, frequency: 'daily' };

function RemindersTab({ settings, userEmail, workspaceId, demo, onSaveSettings, toast }) {
  const [r, setR] = useState({ ...DEFAULT_REMINDERS, emails: userEmail || '', ...(settings.reminders || {}) });
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (demo) return;
    fetch('/api/przypomnienia').then((x) => x.json()).then(setStatus).catch(() => setStatus({ configured: false }));
  }, [demo]);
  const save = () => {
    onSaveSettings({ ...settings, reminders: r });
    toast(r.enabled ? 'Przypomnienia włączone.' : 'Zapisano ustawienia przypomnień.');
  };
  const test = async () => {
    setBusy(true);
    setMsg('');
    try {
      const { auth } = await import('@/lib/firebase');
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/przypomnienia', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ workspaceId, reminders: r }) });
      const j = await res.json().catch(() => ({}));
      setMsg(res.ok ? `Wysłano na: ${j.to?.join(', ')}` : j.error || 'Nie udało się wysłać.');
    } catch (e) {
      setMsg(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };
  const chk = (k, t) => (
    <label className="flex items-start gap-2 text-sm text-slate-700">
      <input type="checkbox" className="mt-1" checked={!!r[k]} onChange={(e) => setR({ ...r, [k]: e.target.checked })} />
      <span>{t}</span>
    </label>
  );
  return (
    <>
      <Note>Codziennie rano sprawdzamy Twoją firmę i wysyłamy e-mail tylko wtedy, gdy jest o czym przypomnieć: zbliża się VAT, PIT/CIT albo ZUS, klient spóźnia się z ratą, zbliża się termin faktury kosztowej albo prognoza pokazuje brak pieniędzy na koncie.</Note>
      {status && !status.configured && <Note tone="amber">Wysyłka e-maili nie jest jeszcze uruchomiona na serwerze. Ustawienia zapiszą się teraz, a przypomnienia zaczną przychodzić po podłączeniu poczty.</Note>}
      {demo && <Note tone="amber">W wersji demonstracyjnej przypomnienia nie są wysyłane.</Note>}
      <div className={card + ' space-y-3'}>
        <label className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <input type="checkbox" checked={r.enabled} onChange={(e) => setR({ ...r, enabled: e.target.checked })} />
          Wysyłaj przypomnienia e-mail
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label className={label}>Adresy e-mail (po przecinku)</label>
            <input value={r.emails} onChange={(e) => setR({ ...r, emails: e.target.value })} className={field} placeholder="ja@firma.pl, ksiegowa@biuro.pl" />
          </div>
          <div>
            <label className={label}>Ile dni wcześniej</label>
            <select value={r.daysBefore} onChange={(e) => setR({ ...r, daysBefore: Number(e.target.value) })} className={field}>
              {[1, 2, 3, 5, 7].map((d) => <option key={d} value={d}>{d} {d === 1 ? 'dzień' : 'dni'}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Jak często</label>
            <select value={r.frequency} onChange={(e) => setR({ ...r, frequency: e.target.value })} className={field}>
              <option value="daily">Codziennie, gdy jest powód</option>
              <option value="weekly">Raz w tygodniu (poniedziałek)</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {chk('taxes', 'Terminy VAT (25.), PIT/CIT i ZUS (20.) z kwotami')}
          {chk('overdue', 'Raty klientów po terminie')}
          {chk('costs', 'Faktury kosztowe i podwykonawcy do zapłaty')}
          {chk('negative', 'Prognoza: saldo spadnie poniżej zera w ciągu 30 dni')}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {!demo && status?.configured && <button type="button" className={ghost} disabled={busy} onClick={test}>{busy ? 'Wysyłam…' : 'Wyślij teraz próbny e-mail'}</button>}
          <button type="button" className={primary} onClick={save}>Zapisz</button>
        </div>
        {msg && <div className="text-xs text-slate-700">{msg}</div>}
      </div>
    </>
  );
}
