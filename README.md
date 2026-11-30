# Biznes bez dramatów · Finanse

Harmonogram umów i cash flow (Gantt, lista umów z ratami, analiza VAT/PIT i podwykonawców).
Osobna platforma: każdy klient ma własną „firmę”, do której zaprasza swój zespół po e-mailu.

## Technologia
- Next.js 15 + Tailwind CSS 4 + lucide-react
- Firebase Authentication (e-mail + hasło) i Firestore (dane firm)
- Hosting: Vercel

## Struktura danych
- `workspaces/{id}`: nazwa firmy, właściciel, członkowie, zaproszenia, ustawienia (usługi, stawki VAT/PIT)
- `workspaces/{id}/contracts/{id}`: umowy z ratami i podwykonawcami
- Dostęp chronią reguły `firestore.rules` (tylko członkowie firmy).

## Uruchomienie (jednorazowo)
1. Firebase: nowy projekt → Authentication → włącz „E-mail/hasło” → Firestore Database → utwórz bazę (region `eur3`).
2. Firestore → Reguły: wklej zawartość `firestore.rules` → Opublikuj.
3. Ustawienia projektu → Twoje aplikacje → dodaj aplikację Web → skopiuj apiKey, authDomain, projectId, appId.
4. Vercel: nowy projekt z tego repozytorium, zmienne środowiskowe z `.env.example`.
5. Firebase → Authentication → Settings → Authorized domains: dodaj domenę z Vercel.

## Lokalnie
```
cp .env.example .env.local   # uzupełnij wartości
npm install
npm run dev
```

## Przypomnienia e-mail (Vercel Cron)

Codziennie o 5:00 UTC Vercel wywołuje `/api/przypomnienia` (plik `vercel.json`). Wysyłka działa dopiero po dodaniu w Vercel (Settings → Environment Variables):

- `FIREBASE_SERVICE_ACCOUNT`: JSON klucza konta usługi z Firebase (Project settings → Service accounts → Generate new private key), wklejony w całości albo w base64,
- `RESEND_API_KEY`: klucz z resend.com,
- `REMINDER_FROM`: nadawca z domeny zweryfikowanej w Resend, np. `BBD Finanse <przypomnienia@twojadomena.pl>`,
- `CRON_SECRET`: dowolny długi ciąg znaków (Vercel dołącza go do wywołań crona).

Bez tych zmiennych aplikacja działa normalnie, a w Narzędziach widać informację, że wysyłka nie jest jeszcze uruchomiona.

## Struktura obliczeń

- `lib/core.ts`: rdzeń obliczeń (VAT, PIT/CIT, ZUS 2026/2027, konta, prognoza salda), bez React, wspólny dla przeglądarki, serwera i przyszłej wersji desktop,
- `lib/importers.ts`: import z Excela/CSV, faktur KSeF (XML) i wyciągów (CSV, MT940),
- `lib/reminders.ts`: treść przypomnień e-mail,
- `lib/demo.ts`: firma przykładowa (pracownia projektowania wnętrz), strona `/demo`.
