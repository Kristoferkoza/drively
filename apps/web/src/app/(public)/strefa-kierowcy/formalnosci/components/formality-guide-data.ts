import {
    CalendarCheck2,
    FileCheck2,
    ListChecks,
    RefreshCw,
} from 'lucide-react';

import {
    createGuideLegalHref,
    createGuideMaterialHref,
    type GuideShortcut,
} from '../../components/guide-sections';

export const formalityShortcuts: GuideShortcut[] = [
    {
        title: 'PKK i start kursu',
        description:
            'Profil kandydata na kierowcę, badania, zdjęcie, dokumenty i decyzje, które warto uporządkować przed zapisem do OSK.',
        href: createGuideLegalHref({ tag: 'pkk' }),
        icon: FileCheck2,
        color: 'blue',
        badge: 'Przed kursem',
    },
    {
        title: 'Zapis na egzamin',
        description:
            'Jak przygotować się organizacyjnie do rezerwacji terminu w WORD i co sprawdzić przed potwierdzeniem egzaminu.',
        href: createGuideLegalHref({ tag: 'zapis-na-egzamin' }),
        icon: CalendarCheck2,
        color: 'navy',
        badge: 'WORD',
    },
    {
        title: 'Checklisty dokumentów',
        description:
            'Krótkie listy kontrolne na start kursu, przed teorią, przed praktyką i po wyniku egzaminu.',
        href: createGuideMaterialHref({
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
        href: createGuideLegalHref({ tag: 'po-egzaminie' }),
        icon: RefreshCw,
        color: 'yellow',
        badge: 'Co dalej?',
    },
];
