// @ts-nocheck
/**
 * Rdzeń obliczeń BBD Finanse (bez React): daty, umowy, koszty, VAT, PIT/CIT, ruchy na kontach.
 * Używany w aplikacji w przeglądarce, w przypomnieniach e-mail (serwer) i w przyszłej wersji desktop.
 */
// ============================================================================
// STAŁE I DANE POCZĄTKOWE (MARKA: JACEK SZELA — BIZNES BEZ DRAMATÓW)
// ============================================================================

export const DEFAULT_SETTINGS = {
  vatRate: 23,
  pitRate: 12,
  deductSubcontractor: true,
  services: [
    {
      id: 'srv-mentoring',
      name: 'Mentoring 1 na 1',
      defaultDays: 60,
      defaultPrice: 8000,
      defaultSubCost: 1500
    },
    {
      id: 'srv-diagnoza',
      name: 'Diagnoza',
      defaultDays: 10,
      defaultPrice: 2500,
      defaultSubCost: 600
    },
    {
      id: 'srv-prezes',
      name: 'Prezes na zastępstwo',
      defaultDays: 90,
      defaultPrice: 12000,
      defaultSubCost: 3500
    },
    {
      id: 'srv-twierdza',
      name: 'Męska Twierdza',
      defaultDays: 45,
      defaultPrice: 5500,
      defaultSubCost: 1200
    }
  ]
};

export const INITIAL_CONTRACTS = [
  {
    id: 'ctr-1',
    clientName: 'Alfa Logistyka Sp. z o.o.',
    serviceName: 'Prezes na zastępstwo',
    status: 'W trakcie',
    startDate: '2026-11-02',
    endDate: '2027-01-31',
    netValue: 12000,
    installments: [
      { id: 'r1', label: 'Rata 1 (40%)', amount: 5904, dueDate: '2026-11-03', paid: true },
      { id: 'r2', label: 'Rata 2 (30%)', amount: 4428, dueDate: '2026-12-15', paid: false },
      { id: 'r3', label: 'Rata 3 (30%)', amount: 4428, dueDate: '2027-01-28', paid: false }
    ],
    subcontractorName: 'Marek Zieliński (Interim COO)',
    subCost: 3500,
    subDueDate: '2026-12-20',
    subStatus: 'Do zapłaty',
    taxDueDate: '2027-02-20',
    notes: 'Wdrożenie procesów operacyjnych i restrukturyzacja działu spedycji.'
  },
  {
    id: 'ctr-2',
    clientName: 'Anna Kowalczyk (E-commerce)',
    serviceName: 'Mentoring 1 na 1',
    status: 'W trakcie',
    startDate: '2026-11-09',
    endDate: '2027-01-08',
    netValue: 8000,
    installments: [
      { id: 'r1', label: 'Rata 1 (50%)', amount: 4920, dueDate: '2026-11-10', paid: true },
      { id: 'r2', label: 'Rata 2 (50%)', amount: 4920, dueDate: '2026-12-18', paid: false }
    ],
    subcontractorName: 'Katarzyna Nowak (Analityk KPI)',
    subCost: 1500,
    subDueDate: '2026-12-10',
    subStatus: 'Zapłacono',
    taxDueDate: '2027-01-20',
    notes: 'Budowa modelu marżowego i delegowanie sprzedaży.'
  },
  {
    id: 'ctr-3',
    clientName: 'Budimex Partner Sp. z o.o.',
    serviceName: 'Diagnoza',
    status: 'Zakończone',
    startDate: '2026-11-02',
    endDate: '2026-11-12',
    netValue: 2500,
    installments: [
      { id: 'r1', label: 'Całość (100%)', amount: 3075, dueDate: '2026-11-04', paid: true }
    ],
    subcontractorName: 'Piotr Wiśniewski (Audytor)',
    subCost: 600,
    subDueDate: '2026-11-16',
    subStatus: 'Zapłacono',
    taxDueDate: '2026-12-20',
    notes: 'Audyt wąskich gardeł przed przejściem na proces długoterminowy.'
  },
  {
    id: 'ctr-4',
    clientName: 'Grupa TechnoBud',
    serviceName: 'Męska Twierdza',
    status: 'W trakcie',
    startDate: '2026-11-16',
    endDate: '2026-12-31',
    netValue: 5500,
    installments: [
      { id: 'r1', label: 'Rata 1 (50%)', amount: 3383, dueDate: '2026-11-17', paid: true },
      { id: 'r2', label: 'Rata 2 (50%)', amount: 3382, dueDate: '2026-12-16', paid: false }
    ],
    subcontractorName: 'Tomasz Kaczmarek (Facylitator)',
    subCost: 1200,
    subDueDate: '2026-12-22',
    subStatus: 'Do zapłaty',
    taxDueDate: '2027-01-20',
    notes: 'Program liderski dla 2 wspólników firmy.'
  },
  {
    id: 'ctr-5',
    clientName: 'Meble Nowak S.A.',
    serviceName: 'Prezes na zastępstwo',
    status: 'Zaplanowane',
    startDate: '2026-12-01',
    endDate: '2027-02-28',
    netValue: 13500,
    installments: [
      { id: 'r1', label: 'Rata 1 (40%)', amount: 6642, dueDate: '2026-12-02', paid: false },
      { id: 'r2', label: 'Rata 2 (30%)', amount: 4982, dueDate: '2027-01-15', paid: false },
      { id: 'r3', label: 'Rata 3 (30%)', amount: 4981, dueDate: '2027-02-25', paid: false }
    ],
    subcontractorName: 'Marek Zieliński (Interim COO)',
    subCost: 3800,
    subDueDate: '2027-01-25',
    subStatus: 'Do zapłaty',
    taxDueDate: '2027-03-20',
    notes: 'Przejęcie sterów operacyjnych na czas sukcesji zarządu.'
  },
  {
    id: 'ctr-6',
    clientName: 'Centrum Medyczne Vita',
    serviceName: 'Diagnoza',
    status: 'Zaplanowane',
    startDate: '2026-11-23',
    endDate: '2026-12-03',
    netValue: 2500,
    installments: [
      { id: 'r1', label: 'Całość (100%)', amount: 3075, dueDate: '2026-11-24', paid: false }
    ],
    subcontractorName: '',
    subCost: 0,
    subDueDate: '',
    subStatus: 'Brak',
    taxDueDate: '2027-01-20',
    notes: 'Diagnoza realizowana bezpośrednio przez Jacka Szelę.'
  },
  {
    id: 'ctr-7',
    clientName: 'Digital Peak Agency',
    serviceName: 'Mentoring 1 na 1',
    status: 'W trakcie',
    startDate: '2026-11-04',
    endDate: '2027-01-03',
    netValue: 8500,
    installments: [
      { id: 'r1', label: 'Rata 1 (50%)', amount: 5228, dueDate: '2026-11-05', paid: true },
      { id: 'r2', label: 'Rata 2 (50%)', amount: 5227, dueDate: '2026-12-10', paid: false }
    ],
    subcontractorName: 'Katarzyna Nowak (Analityk KPI)',
    subCost: 1500,
    subDueDate: '2026-12-14',
    subStatus: 'Do zapłaty',
    taxDueDate: '2027-01-20',
    notes: 'Uporządkowanie rentowności projektów i cash flow agencji.'
  }
];

export const STATUS_OPTIONS = ['W trakcie', 'Zaplanowane', 'Zakończone', 'Wstrzymane'];
export const SUB_STATUS_OPTIONS = ['Do zapłaty', 'Zapłacono', 'Brak'];
export const VAT_COST_OPTIONS = [23, 8, 5, 0];

// ============================================================================
// FUNKCJE POMOCNICZE (DATY, FORMATOWANIE WALUTY, OBLICZENIA FINANSOWE)
// ============================================================================

export function formatPLN(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.round(num)) + ' zł';
}

export function parseDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function toISODate(dateObj) {
  if (!dateObj || isNaN(dateObj.getTime())) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr, days) {
  const d = parseDate(dateStr);
  if (!d) return '';
  d.setDate(d.getDate() + Number(days || 0));
  return toISODate(d);
}

export function getNextMonth20th(dateStr) {
  const d = parseDate(dateStr);
  if (!d) return '';
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 20);
  return toISODate(next);
}

export function formatShortDate(dateStr) {
  const d = parseDate(dateStr);
  if (!d) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}`;
}

export function formatFullDate(dateStr) {
  const d = parseDate(dateStr);
  if (!d) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${d.getFullYear()}`;
}

export function getMondayOfWeek(dateStr) {
  const d = parseDate(dateStr) || new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.getFullYear(), d.getMonth(), diff);
  return toISODate(monday);
}

/**
 * Oblicza wszystkie wskaźniki finansowe, podatkowe i statusowe dla pojedynczej umowy
 */
export function calculateContractFinancials(contract, settings) {
  const netValue = Number(contract.netValue) || 0;
  const vatRate = Number(settings.vatRate) || 0;
  const pitRate = Number(settings.pitRate) || 0;

  const vatAmount = Math.round(netValue * (vatRate / 100));
  const grossValue = netValue + vatAmount;

  const effectiveSubCost =
    contract.subStatus === 'Brak' ? 0 : Math.max(0, Number(contract.subCost) || 0);
  // VAT z faktury podwykonawcy (brak pola w starszych umowach = podwykonawca bez VAT)
  const subVatRate = Number(contract.subVatRate) || 0;
  const subVat = Math.round(effectiveSubCost * (subVatRate / 100));
  const subGross = effectiveSubCost + subVat;

  // Pozostałe koszty projektu (faktury kosztowe)
  const costs = Array.isArray(contract.costs) ? contract.costs : [];
  let costsNet = 0;
  let costsVat = 0;
  let costsPaidNet = 0;
  costs.forEach((item) => {
    const net = Math.max(0, Number(item.net) || 0);
    costsNet += net;
    costsVat += Math.round(net * ((Number(item.vatRate) || 0) / 100));
    if (item.paid) costsPaidNet += net;
  });
  const costsGross = costsNet + costsVat;

  // Koszty netto razem (podwykonawca + faktury kosztowe) pomniejszają podstawę PIT/CIT
  const totalCostsNet = effectiveSubCost + costsNet;
  // VAT naliczony z faktur kosztowych pomniejsza VAT należny
  const inputVat = subVat + costsVat;
  const vatPayable = vatAmount - inputVat; // ujemny = nadwyżka VAT do odliczenia

  const taxBase = settings.deductSubcontractor
    ? Math.max(0, netValue - totalCostsNet)
    : netValue;

  const pitAmount = Math.round(taxBase * (pitRate / 100));
  const totalTaxes = Math.max(0, vatPayable) + pitAmount;

  // Zysk netto po kosztach i podatku dochodowym (VAT jest neutralny na poziomie netto)
  const netProfit = netValue - totalCostsNet - pitAmount;
  const netMargin = netValue > 0 ? (netProfit / netValue) * 100 : 0;

  const installments = Array.isArray(contract.installments) ? contract.installments : [];
  const scheduledGross = installments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const paidGross = installments
    .filter((item) => item.paid)
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const remainingGross = Math.max(0, grossValue - paidGross);

  const start = parseDate(contract.startDate);
  const end = parseDate(contract.endDate);
  const durationDays =
    start && end ? Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1) : 0;

  return {
    netValue,
    vatAmount,
    grossValue,
    effectiveSubCost,
    subVatRate,
    subVat,
    subGross,
    costsNet,
    costsVat,
    costsGross,
    costsPaidNet,
    totalCostsNet,
    inputVat,
    vatPayable,
    vatDue: vatPayable,
    pitAmount,
    totalTaxes,
    netProfit,
    netMargin,
    scheduledGross,
    paidGross,
    remainingGross,
    durationDays
  };
}

/**
 * Koszt firmy (faktura kosztowa): netto obniża podstawę PIT/CIT (gdy włączone odliczanie kosztów),
 * VAT z faktury obniża VAT do zapłaty w miesiącu kosztu (rozliczenie miesięczne: buildTaxSchedule).
 */
export const COST_CATEGORIES = ['Biuro i czynsz', 'Marketing', 'Narzędzia i IT', 'Transport', 'Szkolenia', 'Usługi obce', 'ZUS społeczny', 'Składka zdrowotna', 'Inne'];
export const COST_VAT_OPTIONS = [23, 8, 5, 0];

export function calculateCostFinancials(cost, settings) {
  const net = Math.max(0, Number(cost.netAmount) || 0);
  const vatRate = isZusCategory(cost.category) ? 0 : Number(cost.vatRate) || 0;
  const vat = Math.round(net * (vatRate / 100));
  const gross = net + vat;
  // Szacunek obniżenia PIT/CIT (zależy od formy opodatkowania i rodzaju kosztu)
  const cfg = taxConfig(settings);
  const rate = cfg.taxForm === 'skala' ? 12 : cfg.pitRate;
  let share = cfg.taxForm === 'ryczalt' ? 0 : 1;
  if (cost.category === ZUS_SOCIAL) share = 1;
  if (cost.category === ZUS_HEALTH) share = { skala: 0, liniowy: 1, ryczalt: 0.5, cit: 1 }[cfg.taxForm];
  const citRelief = Math.round(net * share * (rate / 100));
  const taxRelief = vat + citRelief;
  const reliefDate = cost.date ? getNextMonth20th(cost.date) : '';
  return { net, vat, gross, citRelief, taxRelief, reliefDate };
}

// ============================================================================
// ROZLICZENIE PODATKÓW (VAT i zaliczki PIT/CIT: miesięcznie albo kwartalnie)
// ----------------------------------------------------------------------------
// • VAT należny powstaje w miesiącu raty klienta (data raty = data faktury sprzedaży).
//   Rata jest kwotą brutto, więc VAT = rata × stawka / (100 + stawka).
// • VAT naliczony: faktury podwykonawców (termin wypłaty), koszty projektów (termin płatności)
//   i koszty firmy (data kosztu) – w miesiącu faktury. ZUS nie ma VAT.
// • VAT za okres (miesiąc albo kwartał) = należny − naliczony − nadwyżka z poprzednich okresów;
//   nadwyżka przechodzi na kolejny okres. Termin: 25. dzień miesiąca po okresie.
// • Zaliczka PIT/CIT za okres (termin: 20. dzień miesiąca po okresie):
//   – skala: (12% × dochód narastająco − 3600 zł; nadwyżka ponad 120 000 zł × 32%) − zaliczki już należne;
//   – liniowy / CIT: stawka × dochód narastająco − zaliczki już należne;
//   – ryczałt: stawka × przychód okresu.
//   Dochód = przychód netto − koszty netto − ZUS społeczny − część składki zdrowotnej,
//   którą wolno odliczyć (liniowy: do rocznego limitu, ryczałt: 50%, skala: 0, CIT: cała).
// • Bilans otwarcia: dokumenty sprzed jego daty nie są liczone ponownie; zamiast nich
//   wchodzą stan konta, nadwyżka VAT, dane od początku roku i podatki jeszcze do zapłaty.
// ============================================================================

export const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

export const TAX_FORMS = [
  { id: 'skala', label: 'Skala podatkowa (12% / 32%)' },
  { id: 'liniowy', label: 'Podatek liniowy (19%)' },
  { id: 'ryczalt', label: 'Ryczałt od przychodów' },
  { id: 'cit', label: 'CIT (spółka)' }
];

export const ZUS_SOCIAL = 'ZUS społeczny';
export const ZUS_HEALTH = 'Składka zdrowotna';
export const isZusCategory = (cat) => cat === ZUS_SOCIAL || cat === ZUS_HEALTH;

export const DEFAULT_OPENING = {
  date: '',
  cash: 0,
  vatCarry: 0,
  vatDue: 0,
  ytdRevenue: 0,
  ytdCosts: 0,
  ytdAdvances: 0,
  pitDue: 0
};

// ============================================================================
// ZUS i składka zdrowotna przedsiębiorcy (JDG): kwoty na rok
// 2027: płaca minimalna 4950 zł (rozporządzenie RM, Dz.U. 2026 poz. 1213), podstawa dużego ZUS
// 6019,80 zł (60% prognozowanego przeciętnego wynagrodzenia 10 033 zł, projekt budżetu 2027),
// limit odliczenia zdrowotnej przy liniowym 15 100 zł. Ryczałt: GUS podaje kwoty w styczniu,
// do tego czasu liczymy z ostatnich znanych.
// ============================================================================
export const ZUS_YEARS = {
  2026: {
    minWage: 4806,
    bigBase: 5652,
    prefBase: 1441.8,
    healthMin: 432.54,
    healthLimit: 14100,
    ryczalt: [498.35, 830.58, 1495.04],
    note: 'Kwoty obowiązujące w 2026 r.'
  },
  2027: {
    minWage: 4950,
    bigBase: 6019.8,
    prefBase: 1485,
    healthMin: 445.5,
    healthMinJan: 432.54,
    healthLimit: 15100,
    ryczalt: null,
    note: 'Płaca minimalna 4950 zł, podstawa dużego ZUS 6019,80 zł (z projektu budżetu). Minimalna zdrowotna 445,50 zł od lutego (w styczniu 432,54 zł). Ryczałt: kwoty poda GUS w styczniu 2027, do tego czasu liczymy z 2026.'
  }
};
export const ZUS_RATES = { emerytalna: 19.52, rentowa: 8, chorobowa: 2.45, wypadkowa: 1.67, fp: 2.45 };

export function zusYear(year) {
  const y = Number(year);
  const keys = Object.keys(ZUS_YEARS).map(Number).sort();
  const k = keys.includes(y) ? y : y < keys[0] ? keys[0] : keys[keys.length - 1];
  const d = ZUS_YEARS[k];
  const prev = ZUS_YEARS[k - 1];
  return { year: k, ...d, ryczalt: d.ryczalt || prev?.ryczalt || ZUS_YEARS[2026].ryczalt, ryczaltEstimated: !d.ryczalt };
}

/** Składki na miesiąc: type 'duzy' | 'preferencyjny' | 'start' (tylko zdrowotna); income = dochód miesięczny (skala/liniowy); revenueYear = przychód roczny (ryczałt). */
export function zusCalc({ year, month = 2, type = 'duzy', sickness = true, taxForm = 'skala', income = 0, revenueYear = 0 }) {
  const z = zusYear(year);
  const base = type === 'duzy' ? z.bigBase : type === 'preferencyjny' ? z.prefBase : 0;
  const r2 = (v) => Math.round(v * 100) / 100;
  const parts = base
    ? {
        emerytalna: r2(base * ZUS_RATES.emerytalna / 100),
        rentowa: r2(base * ZUS_RATES.rentowa / 100),
        chorobowa: sickness ? r2(base * ZUS_RATES.chorobowa / 100) : 0,
        wypadkowa: r2(base * ZUS_RATES.wypadkowa / 100),
        fp: type === 'duzy' ? r2(base * ZUS_RATES.fp / 100) : 0
      }
    : { emerytalna: 0, rentowa: 0, chorobowa: 0, wypadkowa: 0, fp: 0 };
  const social = r2(Object.values(parts).reduce((a, b) => a + b, 0));
  const min = Number(month) === 1 && z.healthMinJan ? z.healthMinJan : z.healthMin;
  let health = min;
  let healthNote = '';
  if (taxForm === 'skala') { health = Math.max(min, r2((Number(income) || 0) * 0.09)); healthNote = '9% dochodu, nie mniej niż minimum'; }
  else if (taxForm === 'liniowy') { health = Math.max(min, r2((Number(income) || 0) * 0.049)); healthNote = '4,9% dochodu, nie mniej niż minimum'; }
  else if (taxForm === 'ryczalt') {
    const rev = Number(revenueYear) || 0;
    health = rev <= 60000 ? z.ryczalt[0] : rev <= 300000 ? z.ryczalt[1] : z.ryczalt[2];
    healthNote = `przychód roczny ${rev <= 60000 ? 'do 60 000 zł' : rev <= 300000 ? '60 000–300 000 zł' : 'ponad 300 000 zł'}${z.ryczaltEstimated ? ' (kwota z poprzedniego roku do czasu ogłoszenia przez GUS)' : ''}`;
  } else { health = 0; healthNote = 'spółka: składka zdrowotna wspólnika zależy od formy, wpisz ręcznie'; }
  return { year: z.year, base, parts, social, health: r2(health), healthNote, total: r2(social + health), note: z.note };
}

export function healthLimitsOf(s) {
  const out = {};
  Object.entries(ZUS_YEARS).forEach(([y, d]) => (out[y] = d.healthLimit));
  // Starsze ustawienia: jedna kwota (domyślnie 14 100) dotyczy 2026 r.
  if (s && s.healthLimit !== undefined && s.healthLimit !== '' && Number(s.healthLimit) !== 14100) out['2026'] = Number(s.healthLimit) || 0;
  Object.entries((s && s.healthLimits) || {}).forEach(([y, v]) => { if (v !== '' && v !== undefined && v !== null) out[y] = Number(v) || 0; });
  return out;
}
export function healthLimitFor(cfg, year) {
  const l = cfg.healthLimits || {};
  if (l[year] !== undefined) return l[year];
  const ys = Object.keys(l).sort();
  return ys.length ? l[ys[year < ys[0] ? 0 : ys.length - 1]] : cfg.healthLimit;
}

export function taxConfig(settings) {
  const s = settings || {};
  const pitRate = Number(s.pitRate) || 0;
  let taxForm = s.taxForm;
  if (!TAX_FORMS.some((f) => f.id === taxForm)) {
    if (s.deductSubcontractor === false) taxForm = 'ryczalt';
    else if (pitRate === 19) taxForm = 'liniowy';
    else if (pitRate === 9) taxForm = 'cit';
    else taxForm = 'skala';
  }
  return {
    vatRate: Number(s.vatRate) || 0,
    pitRate,
    taxForm,
    vatPeriod: s.vatPeriod === 'quarter' ? 'quarter' : 'month',
    pitPeriod: s.pitPeriod === 'quarter' ? 'quarter' : 'month',
    healthLimit: s.healthLimit === undefined || s.healthLimit === '' ? 14100 : Number(s.healthLimit) || 0,
    healthLimits: healthLimitsOf(s),
    opening: { ...DEFAULT_OPENING, ...(s.opening || {}) }
  };
}

export function monthKey(iso) {
  const d = parseDate(iso);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function nextMonthDay(key, day) {
  const [y, m] = key.split('-').map(Number);
  return toISODate(new Date(y, m, day)); // m (1–12) jako indeks = kolejny miesiąc
}

export function addMonthKey(key, n) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const MONTH_NAMES_PL = [
  'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec',
  'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'
];
export const QUARTER_NAMES = ['I', 'II', 'III', 'IV'];

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTH_NAMES_PL[m - 1]} ${y}`;
}

export function quarterOf(key) {
  return Math.floor((Number(key.slice(5, 7)) - 1) / 3);
}
export function isPeriodEnd(key, period) {
  return period === 'month' || Number(key.slice(5, 7)) % 3 === 0;
}
export function periodLabel(key, period) {
  return period === 'month' ? monthLabel(key) : `${QUARTER_NAMES[quarterOf(key)]} kwartał ${key.slice(0, 4)}`;
}

// Podatek narastająco od początku roku (bez ryczałtu)
export function incomeTaxYtd(base, cfg) {
  const b = Math.max(0, base);
  if (cfg.taxForm === 'skala') {
    if (b <= 120000) return Math.max(0, b * 0.12 - 3600);
    return 10800 + (b - 120000) * 0.32;
  }
  return b * (cfg.pitRate / 100);
}

export function buildTaxSchedule(contracts, costs, settings) {
  const cfg = taxConfig(settings);
  const { vatRate, opening } = cfg;
  const openFrom = opening.date || '';
  const counts = (iso) => !openFrom || (iso && iso >= openFrom);
  const months = {};
  const get = (iso) => {
    if (!counts(iso)) return null;
    const key = monthKey(iso);
    if (!key) return null;
    if (!months[key]) {
      months[key] = { key, revenueNet: 0, vatOut: 0, costsNet: 0, vatIn: 0, zusSocial: 0, zusHealth: 0, sales: [], purchases: [], zus: [] };
    }
    return months[key];
  };

  (contracts || []).forEach((ctr) => {
    (ctr.installments || []).forEach((inst) => {
      const m = get(inst.dueDate);
      if (!m) return;
      const gross = Number(inst.amount) || 0;
      const vat = vatRate > 0 ? (gross * vatRate) / (100 + vatRate) : 0;
      m.vatOut += vat;
      m.revenueNet += gross - vat;
      m.sales.push({ name: `${ctr.clientName} — ${inst.label || 'rata'}`, date: inst.dueDate, gross, net: gross - vat, vat });
    });
    const calc = calculateContractFinancials(ctr, settings);
    if (calc.effectiveSubCost > 0) {
      const date = ctr.subDueDate || ctr.endDate;
      const m = get(date);
      if (m) {
        m.costsNet += calc.effectiveSubCost;
        m.vatIn += calc.subVat;
        m.purchases.push({ name: `Podwykonawca: ${ctr.subcontractorName || '—'} (${ctr.clientName})`, date, net: calc.effectiveSubCost, vat: calc.subVat, gross: calc.subGross });
      }
    }
    (Array.isArray(ctr.costs) ? ctr.costs : []).forEach((cost) => {
      const date = cost.dueDate || ctr.endDate;
      const m = get(date);
      if (!m) return;
      const net = Math.max(0, Number(cost.net) || 0);
      const vat = (net * (Number(cost.vatRate) || 0)) / 100;
      m.costsNet += net;
      m.vatIn += vat;
      m.purchases.push({ name: `${cost.name || 'Koszt projektu'} (${ctr.clientName})`, date, net, vat, gross: net + vat });
    });
  });

  (costs || []).forEach((cost) => {
    const m = get(cost.date);
    if (!m) return;
    const net = Math.max(0, Number(cost.netAmount) || 0);
    if (cost.category === ZUS_SOCIAL) {
      m.zusSocial += net;
      m.zus.push({ name: `${cost.name || 'ZUS'} (ZUS społeczny)`, date: cost.date, amount: net });
      return;
    }
    if (cost.category === ZUS_HEALTH) {
      m.zusHealth += net;
      m.zus.push({ name: `${cost.name || 'Składka zdrowotna'} (zdrowotna)`, date: cost.date, amount: net });
      return;
    }
    const vat = (net * (Number(cost.vatRate) || 0)) / 100;
    m.costsNet += net;
    m.vatIn += vat;
    m.purchases.push({ name: `${cost.name || 'Koszt firmy'} (koszt firmy)`, date: cost.date, net, vat, gross: net + vat });
  });

  // Ciągła lista miesięcy (z pustymi), domknięta do końca kwartału przy rozliczeniu kwartalnym
  let keys = Object.keys(months).sort();
  if (openFrom) keys.push(monthKey(openFrom));
  keys = Array.from(new Set(keys.filter(Boolean))).sort();
  const sorted = [];
  if (keys.length) {
    let last = keys[keys.length - 1];
    while (!isPeriodEnd(last, cfg.vatPeriod) || !isPeriodEnd(last, cfg.pitPeriod)) last = addMonthKey(last, 1);
    for (let k = keys[0]; k <= last; k = addMonthKey(k, 1)) {
      sorted.push(months[k] || { key: k, revenueNet: 0, vatOut: 0, costsNet: 0, vatIn: 0, zusSocial: 0, zusHealth: 0, sales: [], purchases: [], zus: [] });
    }
  }

  const openYear = openFrom ? openFrom.slice(0, 4) : '';
  let vatCarry = Number(opening.vatCarry) || 0;
  let vatAcc = { out: 0, in: 0, months: [] };
  let year = '';
  let ytdBase = 0;
  let ytdAdvances = 0;
  let ytdHealthDeducted = 0;
  let ryczaltCarry = 0;
  let pitAcc = { revenue: 0, costs: 0, zusDed: 0, months: [] };

  sorted.forEach((m) => {
    m.revenueNet = round2(m.revenueNet);
    m.vatOut = round2(m.vatOut);
    m.costsNet = round2(m.costsNet);
    m.vatIn = round2(m.vatIn);
    m.zusSocial = round2(m.zusSocial);
    m.zusHealth = round2(m.zusHealth);
    m.label = monthLabel(m.key);

    // ---- VAT ----
    vatAcc.out += m.vatOut;
    vatAcc.in += m.vatIn;
    vatAcc.months.push(m);
    m.vatPayable = 0;
    if (isPeriodEnd(m.key, cfg.vatPeriod)) {
      m.vatSettle = true;
      m.vatPeriodLabel = periodLabel(m.key, cfg.vatPeriod);
      m.vatOutP = round2(vatAcc.out);
      m.vatInP = round2(vatAcc.in);
      m.vatCarryIn = round2(vatCarry);
      const bal = round2(vatAcc.out - vatAcc.in - vatCarry);
      m.vatPayable = bal > 0 ? Math.round(bal) : 0; // VAT wpłaca się w pełnych złotych
      vatCarry = bal < 0 ? -bal : 0;
      m.vatCarryOut = round2(vatCarry);
      m.vatDueDate = nextMonthDay(m.key, 25);
      m.vatPeriodMonths = vatAcc.months;
      vatAcc = { out: 0, in: 0, months: [] };
    }

    // ---- PIT / CIT ----
    const y = m.key.slice(0, 4);
    if (y !== year) {
      year = y;
      ytdHealthDeducted = 0;
      ryczaltCarry = 0;
      if (y === openYear) {
        ytdBase = (Number(opening.ytdRevenue) || 0) - (Number(opening.ytdCosts) || 0);
        ytdAdvances = Number(opening.ytdAdvances) || 0;
      } else {
        ytdBase = 0;
        ytdAdvances = 0;
      }
    }
    let healthDed = 0;
    if (cfg.taxForm === 'cit') healthDed = m.zusHealth;
    else if (cfg.taxForm === 'ryczalt') healthDed = m.zusHealth * 0.5;
    else if (cfg.taxForm === 'liniowy') {
      healthDed = Math.max(0, Math.min(m.zusHealth, healthLimitFor(cfg, y) - ytdHealthDeducted));
      ytdHealthDeducted += healthDed;
    }
    m.zusDeducted = round2(m.zusSocial + healthDed);
    m.healthDeducted = round2(healthDed);
    pitAcc.revenue += m.revenueNet;
    pitAcc.costs += m.costsNet;
    pitAcc.zusDed += m.zusDeducted;
    pitAcc.months.push(m);
    if (cfg.taxForm !== 'ryczalt') {
      ytdBase += m.revenueNet - m.costsNet - m.zusDeducted;
      m.ytdBase = round2(ytdBase);
    } else {
      m.ytdBase = null;
    }
    m.pitAdvance = 0;
    if (isPeriodEnd(m.key, cfg.pitPeriod)) {
      m.pitSettle = true;
      m.pitPeriodLabel = periodLabel(m.key, cfg.pitPeriod);
      m.pitRevenueP = round2(pitAcc.revenue);
      m.pitCostsP = round2(pitAcc.costs);
      m.pitZusP = round2(pitAcc.zusDed);
      if (cfg.taxForm === 'ryczalt') {
        const base = pitAcc.revenue - pitAcc.zusDed - ryczaltCarry;
        m.ryczaltCarryIn = round2(ryczaltCarry);
        ryczaltCarry = base < 0 ? -base : 0;
        m.pitBase = round2(Math.max(0, base));
        m.pitAdvance = Math.round(Math.max(0, base) * (cfg.pitRate / 100));
      } else {
        const dueYtd = Math.round(incomeTaxYtd(ytdBase, cfg));
        m.pitDueYtd = dueYtd;
        m.pitPaidBefore = Math.round(ytdAdvances);
        m.pitAdvance = Math.max(0, dueYtd - Math.round(ytdAdvances));
        ytdAdvances += m.pitAdvance;
      }
      m.pitDueDate = nextMonthDay(m.key, 20);
      m.pitPeriodMonths = pitAcc.months;
      pitAcc = { revenue: 0, costs: 0, zusDed: 0, months: [] };
    }
    m.totalPayable = m.vatPayable + m.pitAdvance;
  });

  const totals = sorted.reduce(
    (t, m) => ({
      revenueNet: t.revenueNet + m.revenueNet,
      costsNet: t.costsNet + m.costsNet,
      vatOut: t.vatOut + m.vatOut,
      vatIn: t.vatIn + m.vatIn,
      vatPayable: t.vatPayable + m.vatPayable,
      pitAdvance: t.pitAdvance + m.pitAdvance,
      zus: t.zus + m.zusSocial + m.zusHealth
    }),
    { revenueNet: 0, costsNet: 0, vatOut: 0, vatIn: 0, vatPayable: 0, pitAdvance: 0, zus: 0 }
  );
  totals.vatCarryLeft = round2(vatCarry);

  // Płatności podatków w dniach terminów (do wykresów i harmonogramu)
  const payments = [];
  if (openFrom) {
    const ok = monthKey(openFrom);
    const prev = addMonthKey(ok, -1);
    if (Number(opening.vatDue) > 0) {
      payments.push({ date: `${ok}-25` >= openFrom ? `${ok}-25` : openFrom, amount: Math.round(Number(opening.vatDue)), kind: 'VAT', month: `${monthLabel(prev)} (z bilansu otwarcia)`, opening: true });
    }
    if (Number(opening.pitDue) > 0) {
      payments.push({ date: `${ok}-20` >= openFrom ? `${ok}-20` : openFrom, amount: Math.round(Number(opening.pitDue)), kind: 'PIT/CIT', month: `${monthLabel(prev)} (z bilansu otwarcia)`, opening: true });
    }
  }
  sorted.forEach((m) => {
    if (m.vatPayable > 0) payments.push({ date: m.vatDueDate, amount: m.vatPayable, kind: 'VAT', month: m.vatPeriodLabel, m });
    if (m.pitAdvance > 0) payments.push({ date: m.pitDueDate, amount: m.pitAdvance, kind: 'PIT/CIT', month: m.pitPeriodLabel, m });
  });
  payments.sort((a, b) => a.date.localeCompare(b.date));
  totals.vatPayable += payments.filter((p) => p.opening && p.kind === 'VAT').reduce((s, p) => s + p.amount, 0);
  totals.pitAdvance += payments.filter((p) => p.opening && p.kind === 'PIT/CIT').reduce((s, p) => s + p.amount, 0);

  return { months: sorted, totals, payments, cfg };
}

// Konta bankowe firmy: [{ id, name, opening }]; brak listy = jedno konto z bilansu otwarcia
export function accountsOf(settings) {
  const list = Array.isArray(settings?.accounts) ? settings.accounts.filter((a) => a && a.id) : [];
  if (list.length) return list;
  return [{ id: 'main', name: 'Konto firmowe', opening: Number(settings?.opening?.cash) || 0 }];
}
const accountPick = (settings, id) => {
  const list = accountsOf(settings);
  return list.some((a) => a.id === id) ? id : list[0].id;
};

// Wszystkie ruchy na koncie (brutto) od daty bilansu otwarcia: + wpływy, − wydatki i podatki.
// Każdy ruch ma konto (umowa, koszt albo konto podatków z ustawień) i opis.
export function buildCashEvents(contracts, costs, settings, schedule) {
  const cfg = taxConfig(settings);
  const from = cfg.opening.date || '';
  const ok = (d) => d && (!from || d >= from);
  const taxAcc = accountPick(settings, settings?.taxAccountId);
  const ev = [];
  (contracts || []).forEach((ctr) => {
    const acc = accountPick(settings, ctr.accountId);
    (ctr.installments || []).forEach((i) => ok(i.dueDate) && ev.push({ date: i.dueDate, amount: Number(i.amount) || 0, account: acc, label: `${ctr.clientName} — ${i.label || 'rata'}`, kind: 'in', paid: !!i.paid, ref: { contractId: ctr.id, installmentId: i.id } }));
    const calc = calculateContractFinancials(ctr, settings);
    if (calc.effectiveSubCost > 0 && ok(ctr.subDueDate)) ev.push({ date: ctr.subDueDate, amount: -calc.subGross, account: acc, label: `Podwykonawca: ${ctr.subcontractorName || '—'}`, kind: 'sub', paid: ctr.subStatus === 'Zapłacono', ref: { contractId: ctr.id } });
    (Array.isArray(ctr.costs) ? ctr.costs : []).forEach((c, idx) => {
      if (!ok(c.dueDate)) return;
      const net = Math.max(0, Number(c.net) || 0);
      ev.push({ date: c.dueDate, amount: -(net + Math.round(net * ((Number(c.vatRate) || 0) / 100))), account: acc, label: `${c.name || 'Koszt projektu'} (${ctr.clientName})`, kind: 'ccost', paid: !!c.paid, ref: { contractId: ctr.id, costIndex: idx } });
    });
  });
  (costs || []).forEach((c) => ok(c.date) && ev.push({ date: c.date, amount: -calculateCostFinancials(c, settings).gross, account: accountPick(settings, c.accountId), label: c.name || 'Koszt firmy', kind: 'cost', paid: !!c.paid, ref: { costId: c.id } }));
  (schedule || buildTaxSchedule(contracts, costs, settings)).payments.forEach((p) => ok(p.date) && ev.push({ date: p.date, amount: -p.amount, account: taxAcc, label: `${p.kind} za ${p.month}`, kind: 'tax' }));
  const accounts = accountsOf(settings);
  const openingCash = Array.isArray(settings?.accounts) && settings.accounts.length
    ? accounts.reduce((s, a) => s + (Number(a.opening) || 0), 0)
    : Number(cfg.opening.cash) || 0;
  return { from, openingCash, events: ev, accounts };
}

// Saldo jednego konta przed dniem
export function accountBefore(cash, accountId, isoDate) {
  if (!cash.from) return 0;
  const acc = cash.accounts.find((a) => a.id === accountId);
  return (Number(acc?.opening) || 0) + cash.events.filter((e) => e.account === accountId && e.date < isoDate).reduce((s, e) => s + e.amount, 0);
}

// Prognoza salda dzień po dniu: pierwszy dzień poniżej zera, najniższe saldo
export function balanceForecast(cash, fromIso, days) {
  const start = cash.from && cash.from > fromIso ? cash.from : fromIso;
  let bal = cashBefore(cash, start);
  const byDay = {};
  cash.events.forEach((e) => { if (e.date >= start) byDay[e.date] = (byDay[e.date] || 0) + e.amount; });
  const points = [];
  let min = { date: start, value: bal };
  let firstNegative = null;
  for (let k = 0; k <= days; k++) {
    const d = addDays(start, k);
    bal += byDay[d] || 0;
    points.push({ date: d, value: bal });
    if (bal < min.value) min = { date: d, value: bal };
    if (bal < 0 && !firstNegative) firstNegative = { date: d, value: bal };
  }
  return { points, min, firstNegative, end: bal };
}

// Saldo konta na dzień (przed tym dniem): stan z bilansu otwarcia + ruchy od jego daty
export function cashBefore(cash, isoDate) {
  if (!cash.from) return 0;
  return cash.openingCash + cash.events.filter((e) => e.date < isoDate).reduce((s, e) => s + e.amount, 0);
}

export const uid = (p) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function addMonthsISO(iso, n) {
  const d = parseDate(iso);
  if (!d) return iso;
  const day = d.getDate();
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, last));
  return toISODate(r);
}

export function buildInstallments(plan, gross, start, end) {
  const g = Math.round(Number(gross) || 0);
  if (plan === 'full') return [{ id: uid('r'), label: 'Całość (100%)', amount: g, dueDate: start, paid: false }];
  if (plan === 'half') {
    const a = Math.round(g / 2);
    const mid = addDays(start, Math.max(1, Math.round(((parseDate(end) - parseDate(start)) / 86400000) / 2)));
    return [
      { id: uid('r'), label: 'Rata 1 (50%)', amount: a, dueDate: start, paid: false },
      { id: uid('r'), label: 'Rata 2 (50%)', amount: g - a, dueDate: mid, paid: false }
    ];
  }
  if (plan === '403030') {
    const a = Math.round(g * 0.4);
    const b = Math.round(g * 0.3);
    const days = Math.max(2, Math.round((parseDate(end) - parseDate(start)) / 86400000));
    return [
      { id: uid('r'), label: 'Rata 1 (40%)', amount: a, dueDate: start, paid: false },
      { id: uid('r'), label: 'Rata 2 (30%)', amount: b, dueDate: addDays(start, Math.round(days / 2)), paid: false },
      { id: uid('r'), label: 'Rata 3 (30%)', amount: g - a - b, dueDate: end, paid: false }
    ];
  }
  // co miesiąc przez czas trwania umowy
  const s = parseDate(start);
  const e = parseDate(end);
  let n = s && e ? (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1 : 1;
  n = Math.max(1, Math.min(12, n));
  const part = Math.floor(g / n);
  return Array.from({ length: n }, (_, k) => ({
    id: uid('r'),
    label: `Rata ${k + 1}/${n}`,
    amount: k === n - 1 ? g - part * (n - 1) : part,
    dueDate: addMonthsISO(start, k),
    paid: false
  }));
}

