import type { Announcement } from './schemas';

export const mockAnnouncements: Announcement[] = [
    {
        uuid: '11111111-1111-4111-8111-111111111111',
        title: 'Zmiana godzin biura w marcu',
        content:
            'Od 1 marca biuro będzie czynne w godzinach 8:00-17:00.\n\nW wyjątkowych sytuacjach możliwe jest umówienie wizyty poza godzinami pracy - prosimy o kontakt mailowy z wyprzedzeniem.\n\nJeśli planujesz odbiór dokumentów lub podpisanie umowy, najlepiej zarezerwować sobie ok. 15 minut. W dniach z większym ruchem (poniedziałki i środy) prosimy o cierpliwość.',
        date: new Date('2026-02-28'),
        pinned: true,
        authorName: 'Właściciel',
        editedAt: null,
    },
    {
        uuid: '22222222-2222-4222-8222-222222222222',
        title: 'Szkolenie BHP - obowiązkowe (5 marca) + potwierdzenie obecności',
        content:
            'Przypominamy o obowiązkowym szkoleniu BHP w dniu 5 marca.\n\nProsimy o potwierdzenie obecności do końca tygodnia.\n\nSzkolenie obejmuje aktualizację procedur bezpieczeństwa, zasady zachowania na placu manewrowym oraz krótkie omówienie sytuacji awaryjnych podczas jazd. Każdy instruktor powinien być obecny. Jeśli nie możesz przyjść, zgłoś to wcześniej - wyznaczymy termin dodatkowy.',
        date: new Date('2026-02-20'),
        pinned: true,
        authorName: 'Właściciel',
        editedAt: new Date('2026-02-22'),
    },
    {
        uuid: '33333333-3333-4333-8333-333333333333',
        title: 'Nowy pojazd w flocie - Toyota Yaris Cross (automat) do dyspozycji od przyszłego tygodnia',
        content:
            'Toyota Yaris Cross dołącza do naszej floty od przyszłego tygodnia.\n\nPojazd jest dostępny dla kategorii B, w tym jazdy doszkalające - szczegóły w harmonogramie.\n\nAuto ma automatyczną skrzynię biegów, więc będzie przydzielane również do kursów, w których kursant chce zdawać egzamin na automacie. Prosimy instruktorów o wpisywanie uwag dotyczących stanu pojazdu po zajęciach (np. poziom paliwa, zabrudzenia, drobne usterki).',
        date: new Date('2026-02-25'),
        pinned: false,
        authorName: 'Właściciel',
        editedAt: null,
    },
    {
        uuid: '44444444-4444-4444-8444-444444444444',
        title: 'Przerwa techniczna systemu rezerwacji w nocy (01:00-03:00) - możliwe chwilowe problemy',
        content:
            'W nocy z niedzieli na poniedziałek w godzinach 01:00-03:00 planowana jest przerwa techniczna systemu rezerwacji.\n\nW tym czasie mogą wystąpić chwilowe problemy z logowaniem, podglądem grafiku oraz zapisem zmian w terminach.\n\nZalecamy, aby ważne modyfikacje grafików i odwołania jazd wykonać wcześniej. Po zakończeniu prac wszystkie dane powinny być dostępne jak zwykle. Jeśli zauważysz nieprawidłowości po przerwie, zgłoś je do supportu wraz z godziną i krótkim opisem.',
        date: new Date('2026-03-01'),
        pinned: false,
        authorName: 'Właściciel',
        editedAt: null,
    },
    {
        uuid: '55555555-5555-4555-8555-555555555555',
        title: 'Zmiana miejsca zbiórki na jazdy w centrum - od poniedziałku obowiązuje nowy punkt startu',
        content:
            'Od poniedziałku zmienia się miejsce zbiórki na jazdy w centrum.\n\nNowy punkt startu: parking przy ul. Przykładowej 12 (wjazd od strony sklepu, oznaczenie „Strefa kursantów”).\n\nZmiana dotyczy wszystkich instruktorów realizujących lekcje w godzinach 10:00-18:00.\n\nProsimy o informowanie kursantów z wyprzedzeniem oraz o przyjazd 5 minut wcześniej w pierwszym tygodniu obowiązywania zmiany, aby uniknąć opóźnień. Jeśli ktoś ma problem z dojazdem lub nie może znaleźć miejsca, najlepiej kierować go na punkt orientacyjny: „przystanek Centrum 02”.',
        date: new Date('2026-03-02'),
        pinned: false,
        authorName: 'Właściciel',
        editedAt: null,
    },
    {
        uuid: '66666666-6666-4666-8666-666666666666',
        title: 'Ważne: aktualizacja zasad czystości w pojazdach oraz szybki checklist po zajęciach dla instruktorów',
        content:
            'Wprowadzamy ujednolicone zasady dotyczące czystości i przygotowania pojazdów do kolejnych jazd.\n\nPo każdych zajęciach prosimy o:\n- wyrzucenie śmieci (butelki, papierki),\n- szybkie wytarcie deski rozdzielczej, jeśli jest zabrudzona,\n- sprawdzenie, czy pasy nie są skręcone i czy fotel kierowcy jest ustawiony w pozycji neutralnej,\n- kontrolę poziomu paliwa (jeśli poniżej 1/4, zgłoś do koordynatora).\n\nDzięki temu kolejne zajęcia będą startować punktualnie, a kursanci będą mieli lepsze doświadczenie.\n\nJeżeli zauważysz trwałe zabrudzenia lub usterki (np. kontrolki, nietypowe dźwięki), wpisz krótką notatkę w systemie i poinformuj koordynatora - to pomaga szybciej reagować i planować serwis.',
        date: new Date('2026-03-03'),
        pinned: false,
        authorName: 'Właściciel',
        editedAt: null,
    },
];
