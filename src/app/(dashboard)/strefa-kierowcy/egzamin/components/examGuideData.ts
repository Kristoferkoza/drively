import {
    BookOpenCheck,
    CheckCircle2,
    ClipboardCheck,
    ListChecks,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

export interface ExamShortcut {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge: string;
}

export const createExamMaterialHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.educationalMaterials.format(),
        new URLSearchParams(params),
    );

export const examLegalUpdatesHref = appendQueryString(
    driverZoneRoutes.legalUpdates.format(),
    new URLSearchParams({
        poziomWplywu: 'IMPORTANT_FOR_LEARNERS',
    }),
);

export const lastWeekPreparationHref = createExamMaterialHref({
    tag: 'plan-nauki',
});

export const examShortcuts: ExamShortcut[] = [
    {
        title: 'Egzamin teoretyczny',
        description:
            'Struktura egzaminu, dokumenty, powtórka zasad i materiały do ostatniego sprawdzenia wiedzy.',
        href: createExamMaterialHref({
            tematNauki: 'THEORY_EXAM',
            etapKursu: 'BEFORE_STATE_EXAM',
        }),
        icon: BookOpenCheck,
        color: 'purple',
        badge: 'Teoria',
    },
    {
        title: 'Egzamin praktyczny',
        description:
            'Manewry, trasy, obserwacja, rondo, parkowanie i lista rzeczy do sprawdzenia przed wyjazdem do WORD.',
        href: createExamMaterialHref({
            tematNauki: 'PRACTICAL_EXAM',
            etapKursu: 'BEFORE_STATE_EXAM',
        }),
        icon: ClipboardCheck,
        color: 'blue',
        badge: 'Praktyka',
    },
    {
        title: 'Checklisty przed egzaminem',
        description:
            'Krótkie listy kontrolne dla teorii, praktyki i ostatniego tygodnia przed terminem.',
        href: createExamMaterialHref({
            typMaterialu: 'CHECKLIST',
            etapKursu: 'BEFORE_STATE_EXAM',
        }),
        icon: ListChecks,
        color: 'green',
        badge: 'Checklisty',
    },
    {
        title: 'Po wyniku egzaminu',
        description:
            'Materiały na spokojną analizę po niezdanym egzaminie oraz pierwsze kroki po zdanym egzaminie.',
        href: createExamMaterialHref({
            tag: 'po-egzaminie',
        }),
        icon: CheckCircle2,
        color: 'yellow',
        badge: 'Co dalej?',
    },
];
