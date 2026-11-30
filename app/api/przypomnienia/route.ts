// @ts-nocheck
/**
 * Przypomnienia e-mail.
 *   GET  (Vercel Cron, nagłówek Authorization: Bearer CRON_SECRET)  wysyła przypomnienia wszystkim firmom, które je włączyły
 *   GET  (bez nagłówka)  mówi tylko, czy wysyłka jest skonfigurowana
 *   POST (token Firebase użytkownika)  wiadomość próbna dla jego firmy
 * Klucze tylko w zmiennych środowiskowych Vercel:
 *   FIREBASE_SERVICE_ACCOUNT  JSON konta usługi Firebase (może być w base64)
 *   RESEND_API_KEY            klucz Resend
 *   REMINDER_FROM             nadawca, np. "BBD Finanse <przypomnienia@twojadomena.pl>"
 *   CRON_SECRET               dowolny długi ciąg znaków
 */
import { NextResponse } from 'next/server';
import { buildDigest, renderDigest, parseEmails, REMINDER_DEFAULTS } from '@/lib/reminders';
import { toISODate } from '@/lib/core';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const APP_URL = process.env.APP_URL || 'https://bbd-finanse.vercel.app';
const configured = () => !!(process.env.FIREBASE_SERVICE_ACCOUNT && process.env.RESEND_API_KEY);

async function admin() {
  const { getApps, initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const { getAuth } = await import('firebase-admin/auth');
  if (!getApps().length) {
    let raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
    if (!raw.startsWith('{')) raw = Buffer.from(raw, 'base64').toString('utf8');
    initializeApp({ credential: cert(JSON.parse(raw)) });
  }
  return { db: getFirestore(), auth: getAuth() };
}

/** Dzisiejsza data w Polsce (cron chodzi w UTC). */
const todayPL = () => toISODate(new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Warsaw' })));

async function loadWs(db, id) {
  const ref = db.collection('workspaces').doc(id);
  const [ws, c, k] = await Promise.all([ref.get(), ref.collection('contracts').get(), ref.collection('costs').get()]);
  return { ref, ws: ws.data(), contracts: c.docs.map((d) => ({ ...d.data(), id: d.id })), costs: k.docs.map((d) => ({ ...d.data(), id: d.id })) };
}

async function send(to, mail) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.REMINDER_FROM || 'BBD Finanse <onboarding@resend.dev>', to, subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authz = req.headers.get('authorization') || '';
  if (!secret || authz !== `Bearer ${secret}`) return NextResponse.json({ configured: configured() });
  if (!configured()) return NextResponse.json({ ok: false, error: 'not configured' }, { status: 503 });

  const { db } = await admin();
  const today = todayPL();
  const monday = new Date(`${today}T12:00:00`).getDay() === 1;
  const snap = await db.collection('workspaces').where('settings.reminders.enabled', '==', true).get();
  const report = [];
  for (const doc of snap.docs) {
    try {
      const w = doc.data();
      const r = { ...REMINDER_DEFAULTS, ...(w.settings?.reminders || {}) };
      if (r.frequency === 'weekly' && !monday) continue;
      if (w.remindersSentOn === today) continue;
      const until = w.accessUntil?.toMillis?.();
      if (until && until < Date.now()) continue;
      const to = parseEmails(r.emails).length ? parseEmails(r.emails) : Object.values(w.memberEmails || {}).slice(0, 5);
      if (!to.length) continue;
      const { contracts, costs } = await loadWs(db, doc.id);
      const sections = buildDigest({ settings: w.settings, contracts, costs, today, reminders: r });
      if (!sections.length) continue;
      await send(to, renderDigest({ firmName: w.name, sections, today, appUrl: APP_URL }));
      await doc.ref.update({ remindersSentOn: today });
      report.push({ ws: doc.id, sections: sections.length });
    } catch (e) {
      report.push({ ws: doc.id, error: String(e?.message || e).slice(0, 200) });
    }
  }
  return NextResponse.json({ ok: true, today, sent: report });
}

export async function POST(req: Request) {
  if (!configured()) return NextResponse.json({ error: 'Wysyłka e-maili nie jest jeszcze skonfigurowana.' }, { status: 503 });
  try {
    const { db, auth } = await admin();
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/, '');
    const user = await auth.verifyIdToken(token);
    const body = await req.json();
    const { ws, contracts, costs } = await loadWs(db, String(body.workspaceId || ''));
    if (!ws || !(ws.members || []).includes(user.uid)) return NextResponse.json({ error: 'Brak dostępu do tej firmy.' }, { status: 403 });
    const r = { ...REMINDER_DEFAULTS, ...(ws.settings?.reminders || {}), ...(body.reminders || {}) };
    const to = parseEmails(r.emails).length ? parseEmails(r.emails) : [user.email].filter(Boolean);
    const today = todayPL();
    const sections = buildDigest({ settings: ws.settings, contracts, costs, today, reminders: r });
    await send(to, renderDigest({ firmName: ws.name, sections, today, appUrl: APP_URL, test: true }));
    return NextResponse.json({ ok: true, to });
  } catch (e) {
    return NextResponse.json({ error: String(e?.message || e).slice(0, 300) }, { status: 400 });
  }
}
