import {
    CarFront,
    ShieldCheck,
    Wrench,
    type LucideIcon,
} from 'lucide-react';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

export interface AfterPassingMaterialFilter {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
}

export interface FreshDriverTerm {
    term: string;
    description: string;
}

const AFTER_PASSING_COURSE_STAGE = 'AFTER_PASSED_EXAM';
const AFTER_PASSING_TAG = 'po-zdaniu';

const createMaterialHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.educationalMaterials.format(),
        new URLSearchParams(params),
    );

const createLegalHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.legalUpdates.format(),
        new URLSearchParams(params),
    );

export const postExamLegalUpdatesHref = createLegalHref({
    tag: 'po-egzaminie',
});

export const afterPassingMaterialsHref = createMaterialHref({
    tag: AFTER_PASSING_TAG,
    etapKursu: AFTER_PASSING_COURSE_STAGE,
    sortowanie: 'FEATURED',
});

export const afterPassingMaterialFilters: AfterPassingMaterialFilter[] = [
    {
        title: 'Pierwszy samochód',
        description: 'Zakup auta, OC, historia pojazdu i koszty utrzymania.',
        href: createMaterialHref({
            tag: AFTER_PASSING_TAG,
            etapKursu: AFTER_PASSING_COURSE_STAGE,
            szukaj: 'pierwszy samochód',
            sortowanie: 'FEATURED',
        }),
        icon: CarFront,
    },
    {
        title: 'Eksploatacja auta',
        description: 'Płyny, opony, światła, kontrolki i podstawowe kontrole.',
        href: createMaterialHref({
            tag: AFTER_PASSING_TAG,
            etapKursu: AFTER_PASSING_COURSE_STAGE,
            szukaj: 'eksploatacja auta',
            sortowanie: 'FEATURED',
        }),
        icon: Wrench,
    },
    {
        title: 'Bezpieczna jazda po kursie',
        description: 'Pierwsze trasy, trudniejsze warunki i dobre nawyki.',
        href: createMaterialHref({
            tag: AFTER_PASSING_TAG,
            etapKursu: AFTER_PASSING_COURSE_STAGE,
            szukaj: 'bezpieczna jazda po kursie',
            sortowanie: 'FEATURED',
        }),
        icon: ShieldCheck,
    },
];

export const freshDriverTerms: FreshDriverTerm[] = [
    {
        term: 'OC',
        description:
            'Obowiązkowe ubezpieczenie odpowiedzialności cywilnej właściciela pojazdu.',
    },
    {
        term: 'AC',
        description:
            'Dobrowolne ubezpieczenie auta, które może obejmować szkody własne albo kradzież.',
    },
    {
        term: 'Assistance',
        description:
            'Wsparcie w awarii lub kolizji, np. holowanie, auto zastępcze albo pomoc w trasie.',
    },
    {
        term: 'SKP',
        description:
            'Stacja kontroli pojazdów, na której wykonuje się okresowe badanie techniczne auta.',
    },
    {
        term: 'CEPiK',
        description:
            'Centralna ewidencja pojazdów i kierowców używana m.in. do sprawdzania danych pojazdu.',
    },
    {
        term: 'Szkoda',
        description:
            'Zdarzenie zgłaszane do ubezpieczyciela, np. kolizja, uszkodzenie pojazdu albo kradzież.',
    },
    {
        term: 'Historia pojazdu',
        description:
            'Zestaw danych o aucie, który warto sprawdzić przed zakupem: przebieg, badania, szkody i status rejestracji.',
    },
    {
        term: 'Badanie techniczne',
        description:
            'Okresowa kontrola stanu auta. Brak ważnego badania może oznaczać problemy przy kontroli albo po kolizji.',
    },
    {
        term: 'Zniżki OC',
        description:
            'Rabat naliczany przez ubezpieczycieli za historię bezszkodowej jazdy właściciela lub współwłaściciela auta.',
    },
];
