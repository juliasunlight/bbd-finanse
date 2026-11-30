'use client';

import {
  addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp,
  setDoc, Timestamp, updateDoc, writeBatch,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

/**
 * Dostęp do platformy:
 *   wnioski/{id}  zgłoszenie z formularza na stronie głównej (zapisuje każdy, czyta tylko administrator)
 *   kody/{KOD}    kod dostępu wydany przez administratora po opłaceniu faktury
 *                 { plan, days, reusable, note, used, usedBy, usedWs, usedAt, createdAt }
 *   workspaces/{id}.accessUntil  do kiedy firma ma dostęp (brak pola = bez limitu, np. konta twórców)
 * Te same e-maile administratorów muszą być wpisane w firestore.rules (funkcja isAdmin).
 */
export const ADMIN_EMAILS = ['lifewithoutdrama.team@gmail.com'];
export const REQUEST_EMAIL = 'lifewithoutdrama.team@gmail.com';

// Tarify z dokumentu „BBD Finanse: ціна й просування” (30.11.2026); seats = ile osób w firmie (członkowie + zaproszenia).
export const PLANS = {
  proba: { label: 'Okres próbny', days: 30, seats: 2 },
  solo_pol: { label: 'Online Solo · pół roku', days: 183, seats: 2 },
  solo_rok: { label: 'Online Solo · rok', days: 365, seats: 2 },
  zespol_pol: { label: 'Online Zespół · pół roku', days: 183, seats: 6 },
  zespol_rok: { label: 'Online Zespół · rok', days: 365, seats: 6 },
} as const;
export type PlanId = keyof typeof PLANS;

export const REQUEST_STATUSES = [
  { id: 'nowy', label: 'Nowy' },
  { id: 'faktura', label: 'Faktura wystawiona' },
  { id: 'oplacony', label: 'Opłacony' },
  { id: 'kod', label: 'Kod wysłany' },
  { id: 'odrzucony', label: 'Odrzucony' },
] as const;

export const isAdminEmail = (email?: string | null) => !!email && ADMIN_EMAILS.includes(email.trim().toLowerCase());
const normCode = (c: string) => c.trim().toUpperCase().replace(/\s+/g, '');

/* ---------- Wnioski (formularz na stronie) ---------- */

export type AccessRequest = {
  name: string; company: string; nip: string; email: string; phone: string; message: string; source?: string;
};

export function submitRequest(r: AccessRequest) {
  const cut = (s: string, n: number) => String(s ?? '').trim().slice(0, n);
  return addDoc(collection(db, 'wnioski'), {
    name: cut(r.name, 120),
    company: cut(r.company, 160),
    nip: cut(r.nip, 20),
    email: cut(r.email, 160).toLowerCase(),
    phone: cut(r.phone, 40),
    message: cut(r.message, 2000),
    source: cut(r.source ?? '', 60),
    consent: true,
    status: 'nowy',
    createdAt: serverTimestamp(),
  });
}

export function watchRequests(cb: (list: any[]) => void, onError: (e: Error) => void) {
  return onSnapshot(query(collection(db, 'wnioski'), orderBy('createdAt', 'desc')), (s) => {
    cb(s.docs.map((d) => ({ ...d.data(), id: d.id })));
  }, onError);
}

export const setRequestStatus = (id: string, status: string, extra: Record<string, unknown> = {}) =>
  updateDoc(doc(db, 'wnioski', id), { status, ...extra });

export const deleteRequest = (id: string) => deleteDoc(doc(db, 'wnioski', id));

/* ---------- Kody dostępu ---------- */

function randomCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez 0/O i 1/I, żeby łatwo przepisać
  const buf = new Uint32Array(10);
  crypto.getRandomValues(buf);
  const s = Array.from(buf, (n) => abc[n % abc.length]).join('');
  return `BBD-${s.slice(0, 5)}-${s.slice(5)}`;
}

/** Jednorazowy kod (po opłaceniu) albo hasło na okres próbny, które może wpisać wiele osób. */
export async function createCode(plan: PlanId, note: string, custom?: string) {
  const reusable = !!custom;
  const code = reusable ? normCode(custom!) : randomCode();
  if (!/^[A-Z0-9-]{4,40}$/.test(code)) throw new Error('Hasło może mieć tylko litery, cyfry i myślnik (4–40 znaków).');
  const ref = doc(db, 'kody', code);
  if ((await getDoc(ref)).exists()) throw new Error('Taki kod już istnieje.');
  await setDoc(ref, {
    plan,
    days: PLANS[plan].days,
    seats: PLANS[plan].seats,
    reusable,
    note: note.trim().slice(0, 200),
    used: false,
    createdAt: serverTimestamp(),
  });
  return code;
}

export function watchCodes(cb: (list: any[]) => void, onError: (e: Error) => void) {
  return onSnapshot(query(collection(db, 'kody'), orderBy('createdAt', 'desc')), (s) => {
    cb(s.docs.map((d) => ({ ...d.data(), id: d.id })));
  }, onError);
}

export const deleteCode = (code: string) => deleteDoc(doc(db, 'kody', code));

async function readCode(raw: string) {
  const code = normCode(raw);
  if (!code) throw new Error('Wpisz kod dostępu.');
  let snap;
  try {
    snap = await getDoc(doc(db, 'kody', code));
  } catch {
    throw new Error('Nie udało się sprawdzić kodu. Spróbuj ponownie.');
  }
  if (!snap.exists()) throw new Error('Nie znamy takiego kodu. Sprawdź, czy jest przepisany dokładnie.');
  const data = snap.data() as any;
  if (!data.reusable && data.used) throw new Error('Ten kod został już wykorzystany.');
  return { code, data };
}

const norm = (email: string) => email.trim().toLowerCase();
const addDays = (from: number, days: number) => Timestamp.fromMillis(from + days * 86400000);

/** Nowa firma z kodem dostępu: firma i oznaczenie kodu zapisują się razem. */
export async function createWorkspaceWithCode(uid: string, email: string, name: string, settings: unknown, rawCode: string) {
  const { code, data } = await readCode(rawCode);
  const wsRef = doc(collection(db, 'workspaces'));
  const batch = writeBatch(db);
  batch.set(wsRef, {
    name: name.trim(),
    ownerUid: uid,
    members: [uid],
    invites: [],
    memberEmails: { [uid]: norm(email) },
    settings: JSON.parse(JSON.stringify(settings)),
    accessCode: code,
    accessPlan: data.plan,
    seats: data.seats,
    accessUntil: addDays(Date.now(), data.days),
    createdAt: serverTimestamp(),
  });
  if (!data.reusable) {
    batch.update(doc(db, 'kody', code), { used: true, usedBy: uid, usedWs: wsRef.id, usedEmail: norm(email), usedAt: serverTimestamp() });
  }
  try {
    await batch.commit();
  } catch (e: any) {
    throw new Error(e?.code === 'permission-denied' ? 'Kod nie został przyjęty. Napisz do nas, sprawdzimy go.' : e?.message ?? String(e));
  }
  return wsRef.id;
}

/** Przedłużenie dostępu nowym, jednorazowym kodem: dni liczą się od końca obecnego dostępu. */
export async function extendAccess(wsId: string, uid: string, email: string, currentUntil: number | null, rawCode: string) {
  const { code, data } = await readCode(rawCode);
  if (data.reusable) throw new Error('Okres próbny można rozpocząć tylko raz. Do przedłużenia potrzebny jest kod po opłaceniu.');
  const from = Math.max(Date.now(), currentUntil ?? 0);
  const batch = writeBatch(db);
  batch.update(doc(db, 'workspaces', wsId), { accessUntil: addDays(from, data.days), accessCode: code, accessPlan: data.plan, seats: data.seats });
  batch.update(doc(db, 'kody', code), { used: true, usedBy: uid, usedWs: wsId, usedEmail: norm(email), usedAt: serverTimestamp() });
  try {
    await batch.commit();
  } catch (e: any) {
    throw new Error(e?.code === 'permission-denied' ? 'Kod nie został przyjęty. Napisz do nas, sprawdzimy go.' : e?.message ?? String(e));
  }
}

export const untilMillis = (v: any): number | null =>
  v == null ? null : typeof v?.toMillis === 'function' ? v.toMillis() : typeof v === 'number' ? v : null;
