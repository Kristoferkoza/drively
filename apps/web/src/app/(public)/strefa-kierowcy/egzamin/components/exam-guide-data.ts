import {
    BookOpenCheck,
    CheckCircle2,
    ClipboardCheck,
    ListChecks,
} from 'lucide-react';

import {
    createGuideLegalHref,
    createGuideMaterialHref,
    type GuideShortcut,
} from '../../components/guide-sections';

export const examLegalUpdatesHref = createGuideLegalHref({
    poziomWplywu: 'IMPORTANT_FOR_LEARNERS',
});

export const lastWeekPreparationHref = createGuideMaterialHref({
    tag: 'plan-nauki',
});

export const examShortcuts: GuideShortcut[] = [
    {
        title: 'Egzamin teoretyczny',
        description:
            'Struktura egzaminu, dokumenty, powtórka zasad i materiały do ostatniego sprawdzenia wiedzy.',
        href: createGuideMaterialHref({
            tematNauki: 'THEORY_EXAM',
            etapKursu: 'BEFORE_STATE_EXAM',
        }),
        icon: BookOpenCheck,
        color: 'navy',
        badge: 'Teoria',
    },
    {
        title: 'Egzamin praktyczny',
        description:
            'Manewry, trasy, obserwacja, rondo, parkowanie i lista rzeczy do sprawdzenia przed wyjazdem do WORD.',
        href: createGuideMaterialHref({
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
        href: createGuideMaterialHref({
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
        href: createGuideMaterialHref({
            tag: 'po-egzaminie',
        }),
        icon: CheckCircle2,
        color: 'yellow',
        badge: 'Co dalej?',
    },
];
