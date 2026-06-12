import {
    BadgeCheck,
    CarFront,
    ShieldCheck,
    Wrench,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

export interface AfterPassingShortcut {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge: string;
}

export interface FreshDriverTerm {
    term: string;
    description: string;
}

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

export const afterPassingShortcuts: AfterPassingShortcut[] = [
    {
        title: 'Odbiór prawa jazdy',
        description:
            'Opłata za dokument, status sprawy, odbiór i zasada, żeby nie zaczynać samodzielnej jazdy przed spełnieniem formalności.',
        href: postExamLegalUpdatesHref,
        icon: BadgeCheck,
        color: 'blue',
        badge: 'Dokument',
    },
    {
        title: 'Pierwszy samochód',
        description:
            'Jak spokojnie porównać koszty, historię pojazdu, OC, przegląd i realne potrzeby świeżego kierowcy.',
        href: createMaterialHref({ tag: 'pierwszy-samochod' }),
        icon: CarFront,
        color: 'green',
        badge: 'Zakup',
    },
    {
        title: 'Eksploatacja auta',
        description:
            'Płyny, opony, światła, kontrolki, akumulator i podstawowe rzeczy, które warto sprawdzać regularnie.',
        href: createMaterialHref({ tag: 'eksploatacja' }),
        icon: Wrench,
        color: 'yellow',
        badge: 'Podstawy',
    },
    {
        title: 'Bezpieczna jazda po kursie',
        description:
            'Pierwsze trasy bez instruktora: noc, deszcz, autostrada, pasażerowie i planowanie przerw.',
        href: createMaterialHref({ tag: 'bezpieczna-jazda' }),
        icon: ShieldCheck,
        color: 'purple',
        badge: 'Nawyki',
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
];
