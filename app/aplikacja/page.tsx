'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import {
  findOrJoinWorkspace, makeStore, watchContracts, watchCosts, watchWorkspace, type Workspace,
} from '@/lib/workspace';
import { createWorkspaceWithCode, extendAccess, isAdminEmail, untilMillis, REQUEST_EMAIL } from '@/lib/access';
import { AdminModal } from '@/components/AdminModal';
import CashflowApp, { DEFAULT_SETTINGS } from '@/components/CashflowApp';
import { TeamModal } from '@/components/TeamModal';
import { Brand, btnCls, inputCls } from '@/components/Brand';

function Center({ children }: { children: React.ReactNode }) {
  return <main className="min-h-screen grid place-items-center px-4 py-10">{children}</main>;
}

export default function Aplikacja() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [wsId, setWsId] = useState<string | null | undefined>(undefined);
  const [ws, setWs] = useState<Workspace | null>(null);
  const [contracts, setContracts] = useState<any[] | null>(null);
  const [costs, setCosts] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [teamOpen, setTeamOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    findOrJoinWorkspace(user.uid, user.email ?? '').then(setWsId, (e) => setError(String(e?.message ?? e)));
  }, [user]);

  useEffect(() => {
    if (!wsId) return;
    const onErr = (e: Error) => setError(e.message);
    const a = watchWorkspace(wsId, setWs, onErr);
    const b = watchContracts(wsId, setContracts, onErr);
    const c = watchCosts(wsId, setCosts, onErr);
    return () => { a(); b(); c(); };
  }, [wsId]);

  const store = useMemo(() => {
    if (!wsId) return null;
    const s = makeStore(wsId);
    const report = (p: Promise<unknown>) => p.catch((e) => setError(`Nie zapisano zmian: ${e?.message ?? e}`));
    return {
      saveContract: (c: { id: string }) => report(s.saveContract(c)),
      deleteContract: (id: string) => report(s.deleteContract(id)),
      saveCost: (c: { id: string }) => report(s.saveCost(c)),
      deleteCost: (id: string) => report(s.deleteCost(id)),
      saveSettings: (v: unknown) => report(s.saveSettings(v)),
    };
  }, [wsId]);

  if (error) {
    return (
      <Center>
        <div className="max-w-md text-center space-y-3">
          <p className="text-sm text-rose-700">{error}</p>
          <button className="text-xs underline cursor-pointer" onClick={() => location.reload()}>Odśwież stronę</button>
        </div>
      </Center>
    );
  }
  if (loading || !user || wsId === undefined) return <Center><span className="text-sm text-slate-400">Ładowanie…</span></Center>;
  const admin = isAdminEmail(user.email);
  if (wsId === null) {
    return (
      <>
        <NewWorkspace uid={user.uid} email={user.email ?? ''} onCreated={setWsId} admin={admin} onOpenAdmin={() => setAdminOpen(true)} />
        {adminOpen && <AdminModal onClose={() => setAdminOpen(false)} />}
      </>
    );
  }
  if (!ws || !contracts || !costs || !store) return <Center><span className="text-sm text-slate-400">Ładowanie danych…</span></Center>;

  const until = untilMillis((ws as any).accessUntil);
  const daysLeft = until == null ? null : Math.ceil((until - Date.now()) / 86400000);
  if (daysLeft != null && daysLeft <= 0) {
    return (
      <>
        <Expired ws={ws} uid={user.uid} email={user.email ?? ''} until={until} admin={admin} onOpenAdmin={() => setAdminOpen(true)} />
        {adminOpen && <AdminModal onClose={() => setAdminOpen(false)} />}
      </>
    );
  }

  return (
    <>
      {daysLeft != null && daysLeft <= 14 && (
        <AccessBanner ws={ws} uid={user.uid} email={user.email ?? ''} until={until} daysLeft={daysLeft} />
      )}
      <CashflowApp
        contracts={contracts}
        costs={costs}
        settings={(ws.settings as any) ?? DEFAULT_SETTINGS}
        store={store}
        workspaceName={ws.name}
        workspaceId={wsId}
        userEmail={user.email}
        onOpenTeam={() => setTeamOpen(true)}
        onLogout={() => signOut(auth)}
        onOpenAdmin={admin ? () => setAdminOpen(true) : null}
      />
      {teamOpen && <TeamModal ws={ws} uid={user.uid} onClose={() => setTeamOpen(false)} />}
      {adminOpen && <AdminModal onClose={() => setAdminOpen(false)} />}
    </>
  );
}

const plDate = (ms: number) => new Date(ms).toLocaleDateString('pl-PL');

function NewWorkspace({ uid, email, onCreated, admin, onOpenAdmin }: {
  uid: string; email: string; onCreated: (id: string) => void; admin: boolean; onOpenAdmin: () => void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onCreated(await createWorkspaceWithCode(uid, email, name, DEFAULT_SETTINGS, code));
    } catch (err: any) {
      setError(err?.message ?? String(err));
      setBusy(false);
    }
  }

  return (
    <Center>
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7">
        <Brand />
        <h1 className="mt-6 text-base font-bold text-slate-900">Załóż swoją firmę</h1>
        <p className="mt-1 text-xs text-slate-500">
          Do utworzenia firmy potrzebny jest kod dostępu, który wysyłamy po opłaceniu faktury albo hasło na okres próbny.
          Jeśli ktoś zaprosił Cię do swojej firmy, poproś go o zaproszenie na ten e-mail.
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input className={inputCls} placeholder="Nazwa firmy" required value={name} onChange={(e) => setName(e.target.value)} />
          <input className={`${inputCls} uppercase tracking-wider`} placeholder="Kod dostępu" required autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          {error && <p className="text-xs text-rose-700">{error}</p>}
          <button className={btnCls} disabled={busy}>Utwórz firmę</button>
        </form>
        <p className="mt-4 text-[11px] text-slate-500 text-center">
          Nie masz kodu? <a href="/#dostep" className="underline font-semibold">Wyślij wniosek o dostęp</a>
        </p>
        {admin && (
          <button type="button" onClick={onOpenAdmin} className="mt-3 w-full text-xs font-bold text-[#991B1B] hover:underline cursor-pointer">
            Panel administratora
          </button>
        )}
        <button type="button" onClick={() => signOut(auth)} className="mt-3 w-full text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
          Wyloguj ({email})
        </button>
      </div>
    </Center>
  );
}

function ExtendForm({ ws, uid, email, until, compact = false }: { ws: Workspace; uid: string; email: string; until: number | null; compact?: boolean }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    try {
      await extendAccess(ws.id, uid, email, until, code);
      setCode('');
      setMsg({ ok: 'Dostęp przedłużony. Dziękujemy!' });
    } catch (err: any) {
      setMsg({ error: err?.message ?? String(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={compact ? 'flex flex-wrap items-center gap-2' : 'space-y-3'}>
      <input
        className={`${inputCls} uppercase tracking-wider ${compact ? '!w-56 !py-1.5' : ''}`}
        placeholder="Nowy kod dostępu"
        required
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      <button className={compact ? 'rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold px-3 py-2 cursor-pointer disabled:opacity-60' : btnCls} disabled={busy}>
        Przedłuż dostęp
      </button>
      {msg.error && <p className="text-xs text-rose-700 w-full">{msg.error}</p>}
      {msg.ok && <p className="text-xs text-emerald-700 w-full">{msg.ok}</p>}
    </form>
  );
}

function AccessBanner({ ws, uid, email, until, daysLeft }: { ws: Workspace; uid: string; email: string; until: number | null; daysLeft: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="no-print bg-amber-50 border-b border-amber-200 text-amber-900 text-xs px-4 py-2 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span>
        Dostęp do platformy kończy się <b>{plDate(until!)}</b> ({daysLeft} {daysLeft === 1 ? 'dzień' : 'dni'}).
        Aby przedłużyć, napisz na <a className="underline" href={`mailto:${REQUEST_EMAIL}`}>{REQUEST_EMAIL}</a>.
      </span>
      {open ? <ExtendForm ws={ws} uid={uid} email={email} until={until} compact /> : (
        <button type="button" onClick={() => setOpen(true)} className="font-bold underline cursor-pointer">Mam nowy kod</button>
      )}
    </div>
  );
}

function Expired({ ws, uid, email, until, admin, onOpenAdmin }: {
  ws: Workspace; uid: string; email: string; until: number | null; admin: boolean; onOpenAdmin: () => void;
}) {
  return (
    <Center>
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7">
        <Brand />
        <h1 className="mt-6 text-base font-bold text-slate-900">Dostęp wygasł</h1>
        <p className="mt-1 text-xs text-slate-500">
          Dostęp firmy „{ws.name}” zakończył się {until ? plDate(until) : ''}. Twoje dane są bezpieczne i czekają na Ciebie.
          Aby przedłużyć dostęp, napisz na <a className="underline" href={`mailto:${REQUEST_EMAIL}`}>{REQUEST_EMAIL}</a> albo zadzwoń: +48 660 905 155.
          Po opłaceniu faktury wpisz nowy kod.
        </p>
        <div className="mt-4"><ExtendForm ws={ws} uid={uid} email={email} until={until} /></div>
        {admin && (
          <button type="button" onClick={onOpenAdmin} className="mt-3 w-full text-xs font-bold text-[#991B1B] hover:underline cursor-pointer">
            Panel administratora
          </button>
        )}
        <button type="button" onClick={() => signOut(auth)} className="mt-3 w-full text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
          Wyloguj ({email})
        </button>
      </div>
    </Center>
  );
}
