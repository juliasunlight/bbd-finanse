// @ts-nocheck
/**
 * Przypomnienia e-mail: co dziś warto przypomnieć firmie (bez wysyłki, czysta logika).
 */
import {
  addDays, formatPLN, formatFullDate, formatShortDate, buildTaxSchedule, buildCashEvents, balanceForecast, taxConfig,
  calculateContractFinancials, calculateCostFinancials, ZUS_SOCIAL, ZUS_HEALTH
} from './core';

export const REMINDER_DEFAULTS = { enabled: false, emails: '', daysBefore: 3, taxes: true, overdue: true, costs: true, negative: true, frequency: 'daily' };

export function parseEmails(s) {
  return Array.from(new Set(String(s || '').split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)))).slice(0, 5);
}

/** Lista sekcji: [{ title, tone, items: [{ text, amount, date }] }] */
export function buildDigest({ settings, contracts, costs, today, reminders }) {
  const r = { ...REMINDER_DEFAULTS, ...(reminders || settings?.reminders || {}) };
  const until = addDays(today, Number(r.daysBefore) || 3);
  const inWindow = (d) => d && d >= today && d <= until;
  const sections = [];

  if (r.taxes) {
    const items = [];
    const sched = buildTaxSchedule(contracts, costs, settings);
    sched.payments.filter((p) => inWindow(p.date)).forEach((p) => items.push({ text: `${p.kind} za ${p.month}`, amount: p.amount, date: p.date }));
    (costs || []).filter((c) => !c.paid && (c.category === ZUS_SOCIAL || c.category === ZUS_HEALTH) && c.date && c.date <= until).forEach((c) => items.push({ text: c.name || c.category, amount: Number(c.netAmount) || 0, date: c.date }));
    // Termin ZUS (20.) w oknie, nawet gdy kwoty nie są jeszcze wpisane
    for (let d = today; d <= until; d = addDays(d, 1)) {
      if (d.endsWith('-20') && !items.some((x) => /ZUS|zdrowotna/i.test(x.text) && x.date === d)) items.push({ text: 'ZUS (społeczny i zdrowotna) za poprzedni miesiąc', amount: null, date: d });
    }
    if (items.length) sections.push({ title: 'Podatki i ZUS w najbliższych dniach', tone: 'purple', items: items.sort((a, b) => a.date.localeCompare(b.date)) });
  }

  if (r.overdue) {
    const items = [];
    (contracts || []).forEach((c) => (c.installments || []).forEach((i) => {
      if (!i.paid && i.dueDate && i.dueDate < today) items.push({ text: `${c.clientName}: ${i.label || 'rata'} (${Math.round((new Date(today) - new Date(i.dueDate)) / 86400000)} dni po terminie)`, amount: Number(i.amount) || 0, date: i.dueDate });
    }));
    if (items.length) sections.push({ title: 'Klienci spóźniają się z płatnością', tone: 'red', items: items.sort((a, b) => a.date.localeCompare(b.date)) });
  }

  if (r.costs) {
    const items = [];
    const due = (d) => d && d <= until;
    (contracts || []).forEach((c) => {
      const f = calculateContractFinancials(c, settings);
      if (f.effectiveSubCost > 0 && c.subStatus !== 'Zapłacono' && due(c.subDueDate)) items.push({ text: `Podwykonawca: ${c.subcontractorName || '—'} (${c.clientName})`, amount: f.subGross, date: c.subDueDate });
      (c.costs || []).forEach((k) => {
        if (k.paid || !due(k.dueDate)) return;
        const net = Number(k.net) || 0;
        items.push({ text: `${k.name || 'Koszt projektu'} (${c.clientName})`, amount: net + Math.round(net * ((Number(k.vatRate) || 0) / 100)), date: k.dueDate });
      });
    });
    (costs || []).forEach((k) => {
      if (k.paid || k.category === ZUS_SOCIAL || k.category === ZUS_HEALTH || !due(k.date)) return;
      items.push({ text: k.name || 'Koszt firmy', amount: calculateCostFinancials(k, settings).gross, date: k.date });
    });
    if (items.length) sections.push({ title: 'Faktury do zapłaty', tone: 'amber', items: items.sort((a, b) => a.date.localeCompare(b.date)) });
  }

  if (r.negative && taxConfig(settings).opening.date) {
    const f = balanceForecast(buildCashEvents(contracts, costs, settings), today, 30);
    if (f.firstNegative) {
      sections.push({ title: 'Uwaga: może zabraknąć pieniędzy', tone: 'red', items: [{ text: `Prognoza: saldo spadnie poniżej zera ${formatFullDate(f.firstNegative.date)}. Najniżej ${formatShortDate(f.min.date)}.`, amount: f.min.value, date: f.firstNegative.date }] });
    }
  }
  return sections;
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TONES = { purple: '#6B21A8', red: '#991B1B', amber: '#B45309' };

export function renderDigest({ firmName, sections, today, appUrl, test }) {
  const subject = sections.length
    ? `BBD Finanse: ${sections.map((s) => s.title.toLowerCase()).join(', ').slice(0, 110)}`
    : 'BBD Finanse: brak pilnych spraw';
  const rows = sections.map((s) => `
    <h3 style="margin:22px 0 8px;font-size:15px;color:${TONES[s.tone] || '#1E293B'}">${esc(s.title)}</h3>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      ${s.items.map((i) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #E2E8F0;white-space:nowrap;color:#64748B">${esc(formatShortDate(i.date))}</td><td style="padding:6px 8px;border-bottom:1px solid #E2E8F0">${esc(i.text)}</td><td style="padding:6px 8px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:700;white-space:nowrap">${i.amount == null ? '' : esc(formatPLN(i.amount))}</td></tr>`).join('')}
    </table>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#1E293B">
  <div style="max-width:620px;margin:0 auto;padding:24px">
    <div style="background:#1E293B;color:#fff;border-radius:14px 14px 0 0;padding:18px 22px">
      <div style="font-size:11px;letter-spacing:2px;color:#F87171;font-weight:700">BIZNES BEZ DRAMATÓW · FINANSE</div>
      <div style="font-size:18px;font-weight:700;margin-top:4px">${esc(firmName)}: przypomnienie na ${esc(formatFullDate(today))}</div>
    </div>
    <div style="background:#fff;border:1px solid #E2E8F0;border-top:0;border-radius:0 0 14px 14px;padding:6px 22px 22px">
      ${test ? '<p style="font-size:13px;color:#64748B;margin-top:16px">To jest wiadomość próbna z ustawień przypomnień.</p>' : ''}
      ${rows || '<p style="margin-top:18px">Nic pilnego. Wszystko pod kontrolą.</p>'}
      <p style="margin-top:24px"><a href="${esc(appUrl)}/aplikacja" style="background:#991B1B;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-weight:700;font-size:14px">Otwórz aplikację</a></p>
      <p style="font-size:11px;color:#94A3B8;margin-top:22px">Kwoty są orientacyjne i nie zastępują księgowej. Przypomnienia wyłączysz w aplikacji: Narzędzia → Przypomnienia e-mail.</p>
    </div>
  </div></body></html>`;
  const text = [`${firmName}: przypomnienie na ${formatFullDate(today)}`, '', ...sections.flatMap((s) => [s.title, ...s.items.map((i) => `- ${formatShortDate(i.date)} ${i.text}${i.amount == null ? '' : `: ${formatPLN(i.amount)}`}`), '']), `${appUrl}/aplikacja`].join('\n');
  return { subject, html, text };
}
