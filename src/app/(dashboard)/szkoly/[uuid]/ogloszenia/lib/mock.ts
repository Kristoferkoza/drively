import type { Announcement } from './schemas';

export const mockAnnouncements: Announcement[] = [
    {
        uuid: '11111111-1111-4111-8111-111111111111',
        title: 'Zmiana godzin biura w marcu',
        content:
            'Od 1 marca biuro będzie czynne w godzinach 8:00-17:00.\n\nW wyjątkowych sytuacjach możliwe jest umówienie wizyty poza godzinami pracy - prosimy o kontakt mailowy z wyprzedzeniem.',
        date: new Date('2026-02-28'),
        pinned: true,
        authorName: 'Właściciel',
        editedAt: null,
    },
    {
        uuid: '22222222-2222-4222-8222-222222222222',
        title: 'Szkolenie BHP - obowiązkowe',
        content:
            'Przypominamy o obowiązkowym szkoleniu BHP w dniu 5 marca.\n\nProsimy o potwierdzenie obecności do końca tygodnia.',
        date: new Date('2026-02-20'),
        pinned: true,
        authorName: 'Właściciel',
        editedAt: new Date('2026-02-22'),
    },
    {
        uuid: '33333333-3333-4333-8333-333333333333',
        title: 'Nowy pojazd w flocie - Toyota Yaris Cross',
        content:
            'Toyota Yaris Cross dołącza do naszej floty od przyszłego tygodnia.\n\nPojazd jest dostępny dla kategorii B, w tym jazdy doszkalające - szczegóły w harmonogramie.',
        date: new Date('2026-02-25'),
        pinned: false,
        authorName: 'Właściciel',
        editedAt: null,
    },
];
