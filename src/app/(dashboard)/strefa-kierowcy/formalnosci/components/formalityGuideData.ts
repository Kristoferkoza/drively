import {
    CalendarCheck2,
    FileCheck2,
    ListChecks,
    RefreshCw,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

export interface FormalityShortcut {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge: string;
}

export interface FormalityGlossaryItem {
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

export const formalityShortcuts: FormalityShortcut[] = [
    {
        title: 'PKK i start kursu',
        description:
            'Profil kandydata na kierowcę, badania, zdjęcie, dokumenty i decyzje, które warto uporządkować przed zapisem do OSK.',
        href: createLegalHref({ tag: 'pkk' }),
        icon: FileCheck2,
        color: 'blue',
        badge: 'Przed kursem',
    },
    {
        title: 'Zapis na egzamin',
        description:
            'Jak przygotować się organizacyjnie do rezerwacji terminu w WORD i co sprawdzić przed potwierdzeniem egzaminu.',
        href: createLegalHref({ tag: 'zapis-na-egzamin' }),
        icon: CalendarCheck2,
        color: 'purple',
        badge: 'WORD',
    },
    {
        title: 'Checklisty dokumentów',
        description:
            'Krótkie listy kontrolne na start kursu, przed teorią, przed praktyką i po wyniku egzaminu.',
        href: createMaterialHref({
            tag: 'formalnosci',
            typMaterialu: 'CHECKLIST',
        }),
        icon: ListChecks,
        color: 'green',
        badge: 'Checklisty',
    },
    {
        title: 'Po wyniku egzaminu',
        description:
            'Co zrobić po zdanym albo niezdanym egzaminie: analiza wyniku, ponowny termin, opłata za dokument i dalszy plan.',
        href: createLegalHref({ tag: 'po-egzaminie' }),
        icon: RefreshCw,
        color: 'yellow',
        badge: 'Co dalej?',
    },
];

export const glossaryItems: FormalityGlossaryItem[] = [
    {
        term: 'PKK',
        description:
            'Profil kandydata na kierowcę. Łączy dane kursanta, urzędu, szkoły jazdy i ośrodka egzaminowania.',
    },
    {
        term: 'WORD',
        description:
            'Wojewódzki ośrodek ruchu drogowego, czyli miejsce egzaminów państwowych.',
    },
    {
        term: 'OSK',
        description:
            'Ośrodek szkolenia kierowców. W Drively to szkoła jazdy, która prowadzi kurs i jazdy.',
    },
    {
        term: 'Egzamin wewnętrzny',
        description:
            'Sprawdzenie gotowości w szkole jazdy przed dopuszczeniem do egzaminu państwowego.',
    },
    {
        term: 'Egzamin państwowy',
        description:
            'Egzamin w WORD, zwykle podzielony na część teoretyczną i praktyczną.',
    },
    {
        term: 'Kod 95',
        description:
            'Oznaczenie kwalifikacji zawodowych kierowcy, ważne przy planowaniu pracy w transporcie zawodowym.',
    },
];
