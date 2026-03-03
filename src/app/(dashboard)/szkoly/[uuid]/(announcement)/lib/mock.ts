import type { AnnouncementsPreview } from './schemas';

export const mockAnnouncementsPreview: AnnouncementsPreview = {
    items: [
        {
            uuid: '11111111-1111-4111-8111-111111111111',
            title: 'Zmiana godzin biura w marcu (ważne dla wszystkich kursantów i instruktorów)',
            date: new Date('2026-02-28'),
            pinned: true,
            preview:
                'Od 1 marca biuro będzie czynne w godzinach 8:00-17:00. W wyjątkowych sytuacjach możliwe jest umówienie wizyty poza godzinami pracy — prosimy o kontakt mailowy z wyprzedzeniem. Ten tekst jest celowo dłuższy, żeby sprawdzić line-clamp i łamanie treści w widoku karty.',
        },
        {
            uuid: '22222222-2222-4222-8222-222222222222',
            title: 'Szkolenie BHP — obowiązkowe (5 marca) + potwierdzenie obecności',
            date: new Date('2026-02-20'),
            pinned: true,
            preview:
                'Przypominamy o obowiązkowym szkoleniu BHP w dniu 5 marca. Prosimy o potwierdzenie obecności do końca tygodnia. W razie nieobecności zostanie wyznaczony termin dodatkowy.',
        },
        {
            uuid: '33333333-3333-4333-8333-333333333333',
            title: 'Nowy pojazd w flocie — Toyota Yaris Cross (automat)',
            date: new Date('2026-02-25'),
            pinned: false,
            preview:
                'Toyota Yaris Cross dołącza do naszej floty od przyszłego tygodnia. Pojazd jest dostępny dla kategorii B, w tym jazdy doszkalające — szczegóły w harmonogramie.',
        },
        {
            uuid: '44444444-4444-4444-8444-444444444444',
            title: 'Przerwa techniczna systemu rezerwacji (nocna)',
            date: new Date('2026-03-01'),
            pinned: false,
            preview:
                'W nocy z niedzieli na poniedziałek (01:00-03:00) system rezerwacji może być niedostępny. Zalecamy planowanie grafików wcześniej. Przepraszamy za utrudnienia.',
        },
        {
            uuid: '55555555-5555-4555-8555-555555555555',
            title: 'Zmiana miejsca zbiórki na jazdy w centrum',
            date: new Date('2026-03-02'),
            pinned: false,
            preview:
                'Od poniedziałku miejsce zbiórki w centrum zostaje przeniesione na parking przy ul. Przykładowej 12. Zmiana dotyczy wszystkich instruktorów realizujących lekcje w godzinach 10:00-18:00.',
        },
    ],
    totalCount: 5,
    pinnedCount: 2,
};
