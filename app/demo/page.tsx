'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import CashflowApp from '@/components/CashflowApp';
import { demoData } from '@/lib/demo';

/** Wersja demonstracyjna: firma przykładowa w pamięci przeglądarki, bez logowania i bez zapisu. */
export default function Demo() {
  // Daty demo liczą się od dzisiaj w przeglądarce (nie z dnia budowania strony)
  const [initial, setInitial] = useState<any>(null);
  const [contracts, setContracts] = useState<any[]>([]);
  const [costs, setCosts] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  useEffect(() => {
    const d = demoData();
    setInitial(d);
    setContracts(d.contracts);
    setCosts(d.costs);
    setSettings(d.settings);
  }, []);

  const upsert = (list: any[], item: any) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]);
  const store = useMemo(() => ({
    saveContract: (c: any) => setContracts((l) => upsert(l, c)),
    deleteContract: (id: string) => setContracts((l) => l.filter((x) => x.id !== id)),
    saveCost: (c: any) => setCosts((l) => upsert(l, c)),
    deleteCost: (id: string) => setCosts((l) => l.filter((x) => x.id !== id)),
    saveSettings: (s: any) => setSettings(JSON.parse(JSON.stringify(s))),
  }), []);

  if (!initial || !settings) return <main className="min-h-screen grid place-items-center text-sm text-slate-400">Ładowanie wersji demo…</main>;

  return (
    <>
      <div className="bg-amber-400 text-slate-900 text-xs sm:text-sm px-3 py-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span><b>Wersja demonstracyjna:</b> pracownia projektowania wnętrz. Możesz wszystko klikać, nic się nie zapisuje.</span>
        <Link href="/#dostep" className="font-bold underline">Chcę taką dla mojej firmy</Link>
      </div>
      <CashflowApp
        contracts={contracts}
        costs={costs}
        settings={settings}
        store={store}
        workspaceName={initial.name}
        workspaceId={null}
        userEmail="demo@bbd-finanse"
        demo
        onOpenTeam={() => { location.href = '/#dostep'; }}
        onLogout={() => { location.href = '/'; }}
        onOpenAdmin={null}
      />
    </>
  );
}
