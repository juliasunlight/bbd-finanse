// @ts-nocheck
'use client';

import { useEffect, useState } from 'react';
import { X, Copy, Check, Mail, Trash2, KeyRound, Inbox } from 'lucide-react';
import { sendEmailVerification } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  PLANS, REQUEST_STATUSES, createCode, deleteCode, deleteRequest, setRequestStatus, watchCodes, watchRequests,
} from '@/lib/access';
import { inputCls } from '@/components/Brand';

const fmt = (ts) => {
  const ms = ts?.toMillis?.();
  return ms ? new Date(ms).toLocaleDateString('pl-PL') : '';
};

const statusCls = {
  nowy: 'bg-amber-100 text-amber-800',
  faktura: 'bg-sky-100 text-sky-800',
  oplacony: 'bg-emerald-100 text-emerald-800',
  kod: 'bg-slate-200 text-slate-700',
  odrzucony: 'bg-rose-100 text-rose-700',
};

function mailWithCode(r, code, plan) {
  const subject = 'Biznes bez dramatów · Finanse: Twój kod dostępu';
  const body = [
    `Dzień dobry ${r?.name ?? ''},`,
    '',
    'dziękujemy za opłacenie faktury. Oto Twój kod dostępu do platformy Biznes bez dramatów · Finanse:',
    '',
    code,
    '',
    `Dostęp: ${PLANS[plan]?.label ?? ''} (${PLANS[plan]?.days ?? ''} dni, do ${PLANS[plan]?.seats ?? ''} osób w firmie).`,
    '',
    'Jak zacząć:',
    '1. Wejdź na https://bbd-finanse.vercel.app i kliknij „Mam kod dostępu”.',
    '2. Załóż konto na ten adres e-mail.',
    '3. Wpisz nazwę firmy i powyższy kod.',
    '',
    'Jacek Szela',
    'Biznes bez dramatów · Ekosystem Życie bez dramatów',
    '+48 660 905 155',
  ].join('\n');
  return `mailto:${encodeURIComponent(r?.email ?? '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function AdminModal({ onClose }) {
  const user = auth.currentUser;
  const [tab, setTab] = useState('wnioski');
  const [requests, setRequests] = useState(null);
  const [codes, setCodes] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [newCode, setNewCode] = useState({ plan: 'solo_rok', note: '', word: '', reusable: false });
  const [issued, setIssued] = useState(null); // { code, plan, request }
  const [verifySent, setVerifySent] = useState(false);

  const verified = !!user?.emailVerified;

  useEffect(() => {
    if (!verified) return;
    const onErr = (e) => setError(e.message);
    const a = watchRequests(setRequests, onErr);
    const b = watchCodes(setCodes, onErr);
    return () => { a(); b(); };
  }, [verified]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); setCopied(text); setTimeout(() => setCopied(''), 1500); } catch {}
  };

  async function issueFor(r, plan) {
    setError('');
    try {
      const code = await createCode(plan, `${r.company || r.name} · ${r.email}`);
      await setRequestStatus(r.id, 'oplacony', { code, plan });
      setIssued({ code, plan, request: r });
    } catch (e) {
      setError(e.message);
    }
  }

  async function addCode(e) {
    e.preventDefault();
    setError('');
    try {
      const code = await createCode(newCode.plan, newCode.note, newCode.reusable ? newCode.word : undefined);
      setIssued({ code, plan: newCode.plan, request: null });
      setNewCode({ plan: newCode.plan, note: '', word: '', reusable: false });
    } catch (err) {
      setError(err.message);
    }
  }

  const tabBtn = (id, label, Icon, count) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${tab === id ? 'bg-[#1E293B] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
    >
      <Icon className="w-4 h-4" /> {label}{count ? ` (${count})` : ''}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/60 grid place-items-center p-3 sm:p-4" onClick={onClose}>
      <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="bg-[#1E293B] text-white px-5 py-4 flex items-start justify-between">
          <div>
            <span className="text-[11px] font-bold tracking-[0.18em] text-[#DC2626] uppercase block">Administrator</span>
            <h2 className="text-lg font-bold">Wnioski i kody dostępu</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer" aria-label="Zamknij">
            <X className="w-5 h-5" />
          </button>
        </div>

        {!verified ? (
          <div className="p-6 space-y-3 text-sm">
            <p>Ze względów bezpieczeństwa panel działa dopiero po potwierdzeniu adresu <b>{user?.email}</b>.</p>
            <button
              type="button"
              disabled={verifySent}
              onClick={async () => { try { await sendEmailVerification(user); setVerifySent(true); } catch (e) { setError(e.message); } }}
              className="rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-sm font-bold px-4 py-2 cursor-pointer disabled:opacity-60"
            >
              {verifySent ? 'Link wysłany, sprawdź skrzynkę' : 'Wyślij link potwierdzający'}
            </button>
            <p className="text-xs text-slate-500">Po kliknięciu w link w e-mailu wyloguj się i zaloguj ponownie.</p>
            {error && <p className="text-xs text-rose-700">{error}</p>}
          </div>
        ) : (
          <>
            <div className="px-5 pt-3 flex gap-1 border-b border-slate-200 pb-2">
              {tabBtn('wnioski', 'Wnioski', Inbox, requests?.filter((r) => r.status === 'nowy').length)}
              {tabBtn('kody', 'Kody', KeyRound, 0)}
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3 text-sm">
              {error && <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2">{error}</p>}

              {issued && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 space-y-2">
                  <div className="text-xs text-emerald-800 font-semibold">Nowy kod ({PLANS[issued.plan].label}):</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="text-lg font-extrabold tracking-wider text-slate-900 bg-white px-3 py-1 rounded-lg border">{issued.code}</code>
                    <button type="button" onClick={() => copy(issued.code)} className="px-2.5 py-1.5 rounded-lg border bg-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                      {copied === issued.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Kopiuj
                    </button>
                    {issued.request && (
                      <a
                        href={mailWithCode(issued.request, issued.code, issued.plan)}
                        onClick={() => setRequestStatus(issued.request.id, 'kod').catch(() => {})}
                        className="px-2.5 py-1.5 rounded-lg bg-[#991B1B] text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Mail className="w-3.5 h-3.5" /> Wyślij klientowi
                      </a>
                    )}
                  </div>
                  <button type="button" onClick={() => setIssued(null)} className="text-xs text-slate-500 underline cursor-pointer">Zamknij</button>
                </div>
              )}

              {tab === 'wnioski' && (
                <>
                  {requests === null && <p className="text-slate-400">Ładowanie…</p>}
                  {requests?.length === 0 && <p className="text-slate-500">Na razie nie ma wniosków.</p>}
                  {requests?.map((r) => (
                    <div key={r.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">{r.company || r.name}</div>
                          <div className="text-xs text-slate-600">
                            {r.name}{r.nip ? ` · NIP ${r.nip}` : ''} · <a className="underline" href={`mailto:${r.email}`}>{r.email}</a>{r.phone ? ` · ${r.phone}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">{fmt(r.createdAt)}</span>
                          <select
                            value={r.status}
                            onChange={(e) => setRequestStatus(r.id, e.target.value).catch((err) => setError(err.message))}
                            className={`text-xs font-bold rounded-lg px-2 py-1 border-0 cursor-pointer ${statusCls[r.status] ?? ''}`}
                          >
                            {REQUEST_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                          </select>
                        </div>
                      </div>
                      {r.message && <p className="mt-2 text-xs text-slate-700 whitespace-pre-wrap">{r.message}</p>}
                      {r.source && <p className="mt-1 text-[11px] text-slate-500">Skąd o nas wie: {r.source}</p>}
                      {r.code && <p className="mt-2 text-xs text-slate-500">Kod: <code className="font-bold">{r.code}</code> ({PLANS[r.plan]?.label})</p>}
                      <div className="mt-3 flex flex-wrap gap-2 items-center">
                        <span className="text-xs text-slate-500">Opłacone, wydaj kod:</span>
                        {Object.entries(PLANS).filter(([id]) => id !== 'proba').map(([id, p]) => (
                          <button key={id} type="button" onClick={() => issueFor(r, id)} className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold cursor-pointer">
                            {p.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => { if (confirm('Usunąć ten wniosek?')) deleteRequest(r.id).catch((e) => setError(e.message)); }}
                          className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          title="Usuń wniosek"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {tab === 'kody' && (
                <>
                  <form onSubmit={addCode} className="rounded-xl border border-slate-200 p-4 space-y-2">
                    <div className="font-bold text-slate-900">Nowy kod</div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      <select className={inputCls} value={newCode.plan} onChange={(e) => setNewCode({ ...newCode, plan: e.target.value })}>
                        {Object.entries(PLANS).map(([id, p]) => <option key={id} value={id}>{p.label} ({p.days} dni, do {p.seats} osób)</option>)}
                      </select>
                      <input className={inputCls} placeholder="Dla kogo (notatka)" value={newCode.note} onChange={(e) => setNewCode({ ...newCode, note: e.target.value })} />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <input type="checkbox" checked={newCode.reusable} onChange={(e) => setNewCode({ ...newCode, reusable: e.target.checked, plan: e.target.checked ? 'proba' : newCode.plan })} />
                      Hasło dla wielu osób (np. na okres próbny), zamiast jednorazowego kodu
                    </label>
                    {newCode.reusable && (
                      <input className={inputCls} placeholder="Hasło, np. PROBA-FINANSE" required value={newCode.word} onChange={(e) => setNewCode({ ...newCode, word: e.target.value })} />
                    )}
                    <button className="rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-sm font-bold px-4 py-2 cursor-pointer">Utwórz kod</button>
                  </form>

                  {codes === null && <p className="text-slate-400">Ładowanie…</p>}
                  <div className="divide-y divide-slate-100">
                    {codes?.map((c) => (
                      <div key={c.id} className="py-2 flex flex-wrap items-center gap-2 justify-between">
                        <div>
                          <code className="font-bold text-slate-900">{c.id}</code>
                          <span className="ml-2 text-xs text-slate-500">{PLANS[c.plan]?.label}{c.reusable ? ' · dla wielu osób' : ''}{c.note ? ` · ${c.note}` : ''}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-bold rounded px-1.5 py-0.5 ${c.used ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
                            {c.reusable ? 'aktywne' : c.used ? `użyty ${fmt(c.usedAt)} · ${c.usedEmail ?? ''}` : 'wolny'}
                          </span>
                          <button type="button" onClick={() => copy(c.id)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer" title="Kopiuj">
                            {copied === c.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => { if (confirm(`Usunąć kod ${c.id}?`)) deleteCode(c.id).catch((e) => setError(e.message)); }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            title="Usuń"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
