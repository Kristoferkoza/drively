import type {
    MyNotifications,
    Notification,
    NotificationSection,
    NotificationSectionId,
} from './schemas';

export const rawNotificationsMock: Notification[] = [
    {
        uuid: 'b1bbb19f-cfd2-4f6e-8dca-32c15cf66506',
        type: 'lesson_reminder',
        title: 'Lekcja jutro o 7:30',
        message:
            'Przypomnienie: lekcja jazdy z instruktorką Martą K. w piątek o 07:30.',
        status: 'info',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-26T07:10:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lekcje/nastepna',
        actionLabel: 'Zobacz lekcję',
    },
    {
        uuid: '2b189a36-8959-4b70-9de8-db81a8bbf9b9',
        type: 'lesson_confirmed',
        title: 'Lekcja potwierdzona',
        message: 'Twoja lekcja w piątek o 07:30 została potwierdzona.',
        status: 'success',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-26T07:30:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lekcje',
        actionLabel: 'Otwórz grafik',
    },
    {
        uuid: '0fb4eb61-f14a-449a-abae-5a9ebb4d1b74',
        type: 'lesson_rescheduled',
        title: 'Lekcja przełożona',
        message:
            'Lekcja została przeniesiona z 16:00 na 18:00 w poniedziałek. Potwierdź, czy ten termin Ci odpowiada.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-25T18:05:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lekcje/prosby',
        actionLabel: 'Sprawdź zmianę',
    },
    {
        uuid: '7fabec5b-a2f3-4873-9c93-5c5d674e814a',
        type: 'lesson_cancelled',
        title: 'Lekcja odwołana',
        message:
            'Dzisiejsza lekcja została odwołana z powodu niedostępności instruktora. Wybierz nowy termin.',
        status: 'error',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-24T09:20:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lekcje/rezerwacja',
        actionLabel: 'Zarezerwuj nową lekcję',
    },
    {
        uuid: '4615a4c1-c6a7-4669-bc2f-1f9247d2a99d',
        type: 'availability_request',
        title: 'Nowa prośba o dostępność',
        message:
            'Kursant poprosił o dostępność na przyszły tydzień. Dodaj terminy do kalendarza.',
        status: 'info',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-23T12:10:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/instruktor/dostepnosc',
        actionLabel: 'Zarządzaj dostępnością',
    },
    {
        uuid: '75a5d9e0-6bf8-4314-89a8-7614c6cc5f74',
        type: 'new_student_assigned',
        title: 'Przydzielono nowego kursanta',
        message:
            'Przydzielono Ci nowego kursanta: Jan Nowak. Sprawdź jego profil.',
        status: 'success',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-22T09:00:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/instruktor/kursanci/jan-nowak',
        actionLabel: 'Otwórz kursanta',
    },
    {
        uuid: '0d00f91c-9f75-4ee6-8470-3ed1adca9ac1',
        type: 'requirement_missing',
        title: 'Brak wymaganego dokumentu: zaświadczenie lekarskie',
        message:
            'Prześlij swoje zaświadczenie lekarskie, aby dalej rezerwować lekcje.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-19T10:00:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/profil/dokumenty',
        actionLabel: 'Prześlij dokument',
    },
    {
        uuid: '7ee3a6ad-ff3b-49c9-8e6f-4d5e541ccf2c',
        type: 'deadline_reminder',
        title: 'Przypomnienie o terminie',
        message:
            'Dostęp do teorii wygaśnie za 7 dni. Ukończ moduły, aby zachować postępy.',
        status: 'info',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-18T08:00:00.000Z'),
        actionUrl: '/app/teoria',
        actionLabel: 'Kontynuuj teorię',
    },
    {
        uuid: '9d8a3a44-0d8b-4dc1-8c0c-4c3a00c5cdd2',
        type: 'exam_scheduled',
        title: 'Egzamin zaplanowany: praktyczny',
        message:
            'Twój egzamin praktyczny jest zaplanowany na 2026-03-05 09:10. Powodzenia!',
        status: 'info',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-17T15:30:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/egzaminy',
        actionLabel: 'Zobacz szczegóły',
    },
    {
        uuid: 'd0f6b1e3-8e9d-4f9c-bf7c-6c0f2dfad1bb',
        type: 'exam_result',
        title: 'Wynik egzaminu dostępny',
        message:
            'Dostępny jest wynik Twojego egzaminu teoretycznego. Kliknij, aby zobaczyć szczegóły.',
        status: 'success',
        priority: 'high',
        read: true,
        createdAt: new Date('2026-02-16T11:05:00.000Z'),
        actionUrl: '/app/egzaminy/wyniki/teoria',
        actionLabel: 'Zobacz wynik',
    },
    {
        uuid: 'f3f1c2a7-5c31-48fd-b3b8-6b2f9b9c5f32',
        type: 'payment_due',
        title: 'Płatność do uregulowania',
        message:
            'Wystawiono fakturę #FV/2026/0215. Prosimy o płatność w ciągu 3 dni.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-15T09:15:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/platnosci/faktury/FV-2026-0215',
        actionLabel: 'Zapłać teraz',
    },
    {
        uuid: '66d95c51-1d6c-4a79-9e34-2a2b695fc75a',
        type: 'payment_overdue',
        title: 'Zaległa płatność',
        message:
            'Twoja płatność jest zaległa o 5 dni. Niektóre funkcje mogą być ograniczone do czasu zaksięgowania płatności.',
        status: 'error',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-14T07:50:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/platnosci',
        actionLabel: 'Ureguluj płatność',
    },
    {
        uuid: '59c5c4b7-6b0d-4caa-93dd-7992f2b44ac7',
        type: 'document_ready',
        title: 'Dokument gotowy',
        message:
            'Twoje zaświadczenie o frekwencji na kursie jest gotowe do pobrania.',
        status: 'success',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-13T13:40:00.000Z'),
        actionUrl: '/app/dokumenty/zaswiadczenia',
        actionLabel: 'Pobierz',
    },
    {
        uuid: '3e0b0c18-6b1e-4fb6-b5b1-02d03bb34df3',
        type: 'announcement',
        title: 'Ogłoszenie szkoły',
        message:
            'Nowe terminy jazd praktycznych dostępne w weekendy. Rezerwuj wcześniej!',
        status: 'info',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-11T09:00:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
        actionUrl: '/app/lekcje/rezerwacja',
        actionLabel: 'Zarezerwuj termin',
    },
    {
        uuid: '47bf7f5f-0da2-4ac9-96d0-d2f6eaf0c172',
        type: 'system',
        title: 'Okno serwisowe',
        message:
            'Prace serwisowe zaplanowano na 2026-02-28 01:00–03:00. Niektóre funkcje mogą być niedostępne.',
        status: 'warning',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-10T07:00:00.000Z'),
    },

    // ---- More variety across schools / contexts ----

    {
        uuid: 'e8182ca1-0d35-498a-9a1f-fd87a62485f2',
        type: 'lesson_reminder',
        title: 'Lekcja za 2 godziny',
        message: 'Masz dziś lekcję jazdy o 17:00. Przyjdź 10 minut wcześniej.',
        status: 'info',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-26T13:55:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/lekcje/12345',
        actionLabel: 'Otwórz lekcję',
    },
    {
        uuid: '0fbd6d19-9e24-4f27-8bda-77d252c5b6c3',
        type: 'lesson_confirmed',
        title: 'Instruktor potwierdził Twoją rezerwację',
        message: 'Lekcja 2026-02-27 o 19:00 została potwierdzona.',
        status: 'success',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-26T10:05:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/lekcje',
        actionLabel: 'Zobacz grafik',
    },
    {
        uuid: 'd3cf6fef-2fef-4f38-a20d-cc7d7f064b36',
        type: 'lesson_rescheduled',
        title: 'Aktualizacja harmonogramu',
        message:
            'Instruktor zaproponował przeniesienie lekcji na sobotę 10:30.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-25T20:10:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/lekcje/prosby',
        actionLabel: 'Odpowiedz',
    },
    {
        uuid: 'c6d80f4f-58f2-4a5a-9c6f-146f5b820f13',
        type: 'availability_request',
        title: 'Dodaj dostępność na weekend',
        message:
            'Popyt na weekend jest wysoki. Dodaj co najmniej 3 dostępne terminy na sobotę/niedzielę.',
        status: 'info',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-25T06:30:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/instruktor/dostepnosc',
        actionLabel: 'Dodaj terminy',
    },
    {
        uuid: 'c5c0870b-2ca7-4a51-a50d-9e6c6c7a17b6',
        type: 'new_student_assigned',
        title: 'Przydzielono: przeniesienie kursanta',
        message:
            'Kursantka „Katarzyna P.” została przeniesiona do Ciebie. Sprawdź zaległe lekcje.',
        status: 'info',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-24T14:00:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/instruktor/kursanci/katarzyna-p',
        actionLabel: 'Sprawdź',
    },
    {
        uuid: 'a915b94b-1960-4a5b-8ab3-4b01b35c3e8b',
        type: 'requirement_missing',
        title: 'Profil niekompletny',
        message:
            'Uzupełnij numer dowodu osobistego w profilu, aby przejść do rezerwacji egzaminu.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-22T07:20:00.000Z'),
        actionUrl: '/app/profil',
        actionLabel: 'Uzupełnij profil',
    },
    {
        uuid: 'e2a00d2e-7a3d-4c84-9f15-06c3100b1f13',
        type: 'deadline_reminder',
        title: 'Przypomnienie: ostatni dzień na potwierdzenie',
        message:
            'Potwierdź dziś prośbę o zmianę terminu lekcji, aby uniknąć automatycznego odwołania.',
        status: 'warning',
        priority: 'high',
        read: true,
        createdAt: new Date('2026-02-21T11:00:00.000Z'),
        actionUrl: '/app/lekcje/prosby',
        actionLabel: 'Potwierdź teraz',
    },
    {
        uuid: '4e7e2b04-5c46-4a82-91f8-079d8f8c7a2d',
        type: 'exam_scheduled',
        title: 'Egzamin zaplanowany: teoria',
        message: 'Egzamin teoretyczny zarezerwowano na 2026-03-02 08:00.',
        status: 'info',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-20T10:10:00.000Z'),
        actionUrl: '/app/egzaminy/teoria',
        actionLabel: 'Otwórz egzamin',
    },
    {
        uuid: 'f7df7a2f-5d86-41b5-8d84-2c94c3058d6d',
        type: 'exam_result',
        title: 'Egzamin praktyczny: niezdany',
        message:
            'Wynik został opublikowany. Nie martw się — możesz umówić ponownie po 7 dniach.',
        status: 'error',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-19T16:05:00.000Z'),
        actionUrl: '/app/egzaminy/wyniki/praktyka',
        actionLabel: 'Zobacz informacje zwrotne',
    },
    {
        uuid: '2ad77788-4382-4639-b68b-3ddf9e0e9e0f',
        type: 'payment_due',
        title: 'Wystawiono nową fakturę',
        message: 'Wystawiono fakturę #FV/2026/0301 za dodatkowe godziny.',
        status: 'info',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-18T09:45:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/platnosci/faktury/FV-2026-0301',
        actionLabel: 'Otwórz fakturę',
    },
    {
        uuid: 'f8e6e924-bd18-4c0a-82a8-f0ddf9d06e3b',
        type: 'payment_overdue',
        title: 'Zaległa płatność: faktura FV/2026/0301',
        message:
            'Twoja faktura jest zaległa. Ureguluj ją, aby móc dalej rezerwować lekcje.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-17T08:30:00.000Z'),
        schoolName: 'OSK Motostart',
        actionUrl: '/app/platnosci',
        actionLabel: 'Zapłać',
    },
    {
        uuid: '34a7e1b4-1b2e-4b86-95ce-e33f1bd78cfe',
        type: 'document_ready',
        title: 'Dokument gotowy: umowa kursu',
        message: 'Twój PDF z umową kursu jest gotowy.',
        status: 'success',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-16T12:00:00.000Z'),
        actionUrl: '/app/dokumenty/umowy',
        actionLabel: 'Otwórz dokument',
    },
    {
        uuid: '0b9b8778-9f51-4f46-9c70-4bfb8d74b5f5',
        type: 'announcement',
        title: 'Zmiana trasy weekendowej',
        message:
            'Ze względu na roboty drogowe standardowa trasa szkoleniowa jest tymczasowo zmieniona.',
        status: 'info',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-14T10:00:00.000Z'),
        schoolName: 'OSK Motostart',
    },
    {
        uuid: '4b3a7f3c-00bd-4b22-8f2c-6fbf1a4c77d1',
        type: 'system',
        title: 'Aktualizacja bezpieczeństwa',
        message:
            'Zaktualizowaliśmy ustawienia bezpieczeństwa. Zaloguj się ponownie, jeśli wystąpią problemy.',
        status: 'info',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-13T06:00:00.000Z'),
    },

    // ---- A few more for UI edge-cases (no actionUrl, long messages, etc.) ----

    {
        uuid: 'b9f8a7fd-58bf-4ce7-9fa5-e7d2d7f4f7ab',
        type: 'lesson_cancelled',
        title: 'Lekcja odwołana (nieobecność kursanta)',
        message:
            'Lekcja została oznaczona jako odwołana, ponieważ kursant nie pojawił się w ciągu 15 minut. Sprawdź politykę odwołań w ustawieniach szkoły, jeśli chcesz ją dostosować.',
        status: 'warning',
        priority: 'medium',
        read: true,
        createdAt: new Date('2026-02-12T09:35:00.000Z'),
        schoolName: 'Auto Szkoła Sprint',
    },
    {
        uuid: 'c0c89c0a-7997-4a86-a27b-77c3d1d7c5c2',
        type: 'lesson_reminder',
        title: 'Przypomnienie',
        message:
            'Masz dziś lekcję. Pamiętaj, aby zabrać ze sobą dowód osobisty i książeczkę szkoleniową.',
        status: 'info',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-11T08:10:00.000Z'),
        actionUrl: '/app/lekcje/dzisiaj',
        actionLabel: 'Dzisiaj',
    },
    {
        uuid: 'baf3f3de-0ae2-49ef-8728-bbd2c7c05f0a',
        type: 'deadline_reminder',
        title: 'Termin: wygasające dokumenty',
        message:
            'Twoje zaświadczenie lekarskie wkrótce wygaśnie. Prześlij nowe, aby uniknąć przerw w dostępie.',
        status: 'warning',
        priority: 'high',
        read: false,
        createdAt: new Date('2026-02-10T12:30:00.000Z'),
        actionUrl: '/app/profil/dokumenty',
        actionLabel: 'Zaktualizuj dokumenty',
    },
    {
        uuid: '17a4f690-0de2-4a20-8c37-3bcb1f0c6f7f',
        type: 'document_ready',
        title: 'Dokument gotowy: PDF faktury',
        message:
            'Twój PDF faktury jest gotowy do pobrania na potrzeby księgowe.',
        status: 'info',
        priority: 'low',
        read: true,
        createdAt: new Date('2026-02-07T08:00:00.000Z'),
        actionUrl: '/app/platnosci/faktury',
        actionLabel: 'Faktury',
    },
    {
        uuid: 'af0b0d7e-5e7d-4b49-b9b1-8f6f4d8b2b73',
        type: 'announcement',
        title: 'Godziny pracy w święta',
        message:
            'Dnia 2026-03-01 biuro jest nieczynne. Lekcje odbywają się zgodnie z planem.',
        status: 'info',
        priority: 'low',
        read: false,
        createdAt: new Date('2026-02-06T09:00:00.000Z'),
        schoolName: 'OSK Motostart',
    },
    {
        uuid: '9c3b0e55-3a98-4b58-9a4c-5b8f2e7e9a11',
        type: 'system',
        title: 'Wykryto problem z synchronizacją',
        message:
            'Wykryliśmy chwilowy problem z synchronizacją kalendarzy. Twoje dane są bezpieczne — spróbuj ponownie za kilka minut.',
        status: 'error',
        priority: 'medium',
        read: false,
        createdAt: new Date('2026-02-05T14:22:00.000Z'),
    },
];

// MOCK API

const delay = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

export const getNotificationsMock = async (opts?: {
    delayMs?: number;
}): Promise<Notification[]> => {
    if (opts?.delayMs) await delay(opts.delayMs);

    return rawNotificationsMock;
};

/**
 * Computes "start of day" for a fixed timezone offset (in minutes), independent of runtime timezone.
 * Example: CET (Europe/Warsaw in winter) => +60
 */
const startOfDayWithOffset = (date: Date, offsetMinutes: number) => {
    const offsetMs = offsetMinutes * 60_000;
    const shifted = new Date(date.getTime() + offsetMs);

    const y = shifted.getUTCFullYear();
    const m = shifted.getUTCMonth();
    const d = shifted.getUTCDate();

    // Midnight in the offset timezone -> convert back to UTC by subtracting offset
    return new Date(Date.UTC(y, m, d) - offsetMs);
};

const addDays = (date: Date, days: number) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
};

const groupNotificationsBackend = (
    notifications: Notification[],
    now: Date,
    tzOffsetMinutes: number,
): NotificationSection[] => {
    const sorted = [...notifications].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const todayStart = startOfDayWithOffset(now, tzOffsetMinutes);
    const yesterdayStart = addDays(todayStart, -1);

    const last7Start = addDays(todayStart, -7);
    const last30Start = addDays(todayStart, -30);

    const sections: Record<NotificationSectionId, NotificationSection> = {
        today: { id: 'today', items: [] },
        yesterday: { id: 'yesterday', items: [] },
        last_7_days: { id: 'last_7_days', items: [] },
        last_30_days: { id: 'last_30_days', items: [] },
        older: { id: 'older', items: [] },
    };

    for (const n of sorted) {
        const t = n.createdAt;
        const dayStart = startOfDayWithOffset(t, tzOffsetMinutes);

        if (t.getTime() > now.getTime()) {
            continue;
        }

        if (dayStart.getTime() === todayStart.getTime()) {
            sections.today.items.push(n);
            continue;
        }

        if (dayStart.getTime() === yesterdayStart.getTime()) {
            sections.yesterday.items.push(n);
            continue;
        }

        if (t.getTime() >= last7Start.getTime()) {
            sections.last_7_days.items.push(n);
            continue;
        }

        if (t.getTime() >= last30Start.getTime()) {
            sections.last_30_days.items.push(n);
            continue;
        }

        sections.older.items.push(n);
    }

    const ordered: NotificationSection[] = [
        sections.today,
        sections.yesterday,
        sections.last_7_days,
        sections.last_30_days,
        sections.older,
    ];

    return ordered.filter((s) => s.items.length > 0);
};

const countUnread = (notifications: Notification[]) =>
    notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0);

/**
 * Mock backend response: grouped sections + unreadCount.
 */
export const getMyNotificationsMock = async (opts?: {
    delayMs?: number;
}): Promise<MyNotifications> => {
    if (opts?.delayMs) await delay(opts.delayMs);

    const now = new Date();
    const tzOffsetMinutes = 60;

    const notifications = rawNotificationsMock;

    const response: MyNotifications = {
        unreadCount: countUnread(notifications),
        sections: groupNotificationsBackend(
            notifications,
            now,
            tzOffsetMinutes,
        ),
    };

    return response;
};
