// @ts-nocheck
/**
 * Firma przykładowa: pracownia projektowania wnętrz (jednoosobowa, podatek liniowy, VAT miesięcznie).
 * Daty liczą się od dzisiaj, więc demo zawsze wygląda „na żywo”: są raty po terminie, nadchodzące podatki i plany.
 */
import { addDays, toISODate } from './core';

export const DEMO_NAME = 'Pracownia Wnętrz Linia (demo)';

export function demoData(today = toISODate(new Date())) {
  const d = (n) => addDays(today, n);
  const month = today.slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const firstOfPrev = toISODate(new Date(y, m - 2, 1));
  const day = (monthOffset, dd) => toISODate(new Date(y, m - 1 + monthOffset, dd));

  const settings = {
    vatRate: 23,
    pitRate: 19,
    taxForm: 'liniowy',
    vatPeriod: 'month',
    pitPeriod: 'month',
    deductSubcontractor: true,
    healthLimit: 14100,
    opening: { date: firstOfPrev, cash: 24000, vatCarry: 0, vatDue: 0, ytdRevenue: 186000, ytdCosts: 61000, ytdAdvances: 23500, pitDue: 0 },
    accounts: [
      { id: 'acc-main', name: 'Konto firmowe', opening: 4000 },
      { id: 'acc-vat', name: 'Konto VAT / podatki', opening: 20000 }
    ],
    taxAccountId: 'acc-vat',
    firm: { name: 'Pracownia Wnętrz Linia', nip: '5250000000', address: 'ul. Mokotowska 1, 00-000 Warszawa', city: 'Warszawa', bank: 'PL00 1140 0000 0000 0000 0000 0000', email: 'kontakt@pracownia-linia.pl' },
    services: [
      { id: 'srv-projekt', name: 'Projekt wnętrza (pełny)', defaultDays: 60, defaultPrice: 18000, defaultSubCost: 2500 },
      { id: 'srv-koncepcja', name: 'Projekt koncepcyjny', defaultDays: 21, defaultPrice: 6000, defaultSubCost: 0 },
      { id: 'srv-nadzor', name: 'Nadzór autorski', defaultDays: 90, defaultPrice: 4500, defaultSubCost: 0 },
      { id: 'srv-wizualizacje', name: 'Wizualizacje 3D', defaultDays: 14, defaultPrice: 3500, defaultSubCost: 1800 }
    ],
    reminders: { enabled: false }
  };

  const inst = (id, label, amount, dueDate, paid) => ({ id, label, amount, dueDate, paid });
  const contracts = [
    {
      id: 'demo-1', clientName: 'Kowalscy: mieszkanie 74 m², Wilanów', serviceName: 'Projekt wnętrza (pełny)', status: 'W trakcie',
      startDate: d(-40), endDate: d(20), netValue: 19500, accountId: 'acc-main',
      installments: [inst('r1', 'Zaliczka (40%)', 9594, d(-40), true), inst('r2', 'Po koncepcji (30%)', 7196, d(-6), false), inst('r3', 'Po projekcie wykonawczym (30%)', 7195, d(22), false)],
      subcontractorName: 'Studio Render (wizualizacje)', subCost: 2500, subVatRate: 23, subDueDate: d(5), subStatus: 'Do zapłaty', taxDueDate: '',
      notes: 'Klient prosi o 3 warianty kuchni. Druga rata po akceptacji koncepcji (spóźnia się).',
      costs: [{ name: 'Próbki materiałów', net: 420, vatRate: 23, dueDate: d(-20), paid: true }]
    },
    {
      id: 'demo-2', clientName: 'Kawiarnia Ziarno, Mokotów', serviceName: 'Projekt wnętrza (pełny)', status: 'W trakcie',
      startDate: d(-25), endDate: d(45), netValue: 32000, accountId: 'acc-main',
      installments: [inst('r1', 'Zaliczka (40%)', 15744, d(-25), true), inst('r2', 'Rata 2 (30%)', 11808, d(14), false), inst('r3', 'Rata 3 (30%)', 11808, d(45), false)],
      subcontractorName: 'Kosztorysy Nowak', subCost: 3200, subVatRate: 23, subDueDate: d(30), subStatus: 'Do zapłaty', taxDueDate: '',
      notes: 'Lokal usługowy: projekt + oświetlenie + meble na wymiar.', costs: []
    },
    {
      id: 'demo-3', clientName: 'Anna Wiśniewska: dom 140 m²', serviceName: 'Projekt koncepcyjny', status: 'Zakończone',
      startDate: d(-60), endDate: d(-35), netValue: 7500, accountId: 'acc-main',
      installments: [inst('r1', 'Całość (100%)', 9225, d(-33), false)],
      subcontractorName: '', subCost: 0, subVatRate: 0, subDueDate: '', subStatus: 'Brak', taxDueDate: '',
      notes: 'Faktura po terminie, klientka nie odpowiada na maile. Przygotować wezwanie.', costs: []
    },
    {
      id: 'demo-4', clientName: 'Deweloper Nowe Bemowo Sp. z o.o.', serviceName: 'Wizualizacje 3D', status: 'Zakończone',
      startDate: d(-50), endDate: d(-30), netValue: 12000, accountId: 'acc-main',
      installments: [inst('r1', 'Całość (100%)', 14760, d(-28), true)],
      subcontractorName: 'Studio Render (wizualizacje)', subCost: 5200, subVatRate: 23, subDueDate: d(-26), subStatus: 'Zapłacono', taxDueDate: '',
      notes: '12 wizualizacji mieszkań pokazowych.', costs: []
    },
    {
      id: 'demo-5', clientName: 'Zielińscy: apartament, Gdańsk', serviceName: 'Nadzór autorski', status: 'Zaplanowane',
      startDate: d(18), endDate: d(108), netValue: 4500, accountId: 'acc-main',
      installments: [inst('r1', 'Miesiąc 1', 1845, d(48), false), inst('r2', 'Miesiąc 2', 1845, d(78), false), inst('r3', 'Miesiąc 3', 1845, d(108), false)],
      subcontractorName: '', subCost: 0, subVatRate: 0, subDueDate: '', subStatus: 'Brak', taxDueDate: '',
      notes: 'Wyjazdy na budowę co 2 tygodnie (koszty dojazdu w kosztach firmy).', costs: []
    },
    {
      id: 'demo-6', clientName: 'Gabinet Stomatologiczny Uśmiech', serviceName: 'Projekt koncepcyjny', status: 'Zaplanowane',
      startDate: d(35), endDate: d(56), netValue: 6800, accountId: 'acc-main',
      installments: [inst('r1', 'Zaliczka (50%)', 4182, d(35), false), inst('r2', 'Po odbiorze (50%)', 4182, d(58), false)],
      subcontractorName: '', subCost: 0, subVatRate: 0, subDueDate: '', subStatus: 'Brak', taxDueDate: '',
      notes: 'Oferta zaakceptowana, umowa do podpisu.', costs: []
    }
  ];

  const cost = (id, name, category, date, netAmount, vatRate, paid, accountId = 'acc-main') => ({ id, name, category, date, netAmount, vatRate, paid, serviceName: '', notes: '', accountId });
  const costs = [];
  [-1, 0, 1, 2].forEach((k) => {
    costs.push(cost(`c-cowork${k}`, 'Biurko w coworkingu', 'Biuro i czynsz', day(k, 10), 900, 23, k < 0 || (k === 0 && today >= day(0, 10))));
    costs.push(cost(`c-arch${k}`, 'Licencja Archicad (abonament)', 'Narzędzia i IT', day(k, 5), 690, 23, k < 0 || (k === 0 && today >= day(0, 5))));
    costs.push(cost(`c-ksieg${k}`, 'Biuro rachunkowe', 'Usługi obce', day(k, 15), 450, 23, k < 0 || (k === 0 && today >= day(0, 15))));
    costs.push(cost(`c-zus${k}`, `ZUS społeczny`, 'ZUS społeczny', day(k, 20), 1926.76, 0, k < 0 || (k === 0 && today >= day(0, 20)), 'acc-vat'));
    costs.push(cost(`c-zdr${k}`, `Składka zdrowotna`, 'Składka zdrowotna', day(k, 20), 650, 0, k < 0 || (k === 0 && today >= day(0, 20)), 'acc-vat'));
  });
  costs.push(cost('c-insta', 'Reklama na Instagramie', 'Marketing', d(-12), 800, 23, true));
  costs.push(cost('c-laptop', 'Laptop do renderów (raty)', 'Narzędzia i IT', d(9), 1200, 23, false));
  costs.push(cost('c-targi', 'Targi Warsaw Home', 'Marketing', d(26), 2400, 23, false));
  costs.push(cost('c-paliwo', 'Paliwo: dojazdy na budowy', 'Transport', d(-3), 380, 23, true));

  return { name: DEMO_NAME, settings, contracts, costs };
}
