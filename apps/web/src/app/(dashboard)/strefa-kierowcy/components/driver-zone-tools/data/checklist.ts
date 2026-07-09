import type { ChecklistItem } from './types';

const checklistItems: ChecklistItem[] = [
    {
        id: 'pkk',
        label: 'PKK i dokumenty startowe',
        description:
            'Profil kandydata, zdjęcie, badanie i dane do szkoły jazdy.',
    },
    {
        id: 'theory',
        label: 'Teoria i testy',
        description:
            'Plan powtórek, znaki, pierwszeństwo i błędy z próbnych testów.',
    },
    {
        id: 'drives',
        label: 'Jazdy praktyczne',
        description:
            'Manewry, miasto, ronda, parkowanie i jazda w trudniejszych warunkach.',
    },
    {
        id: 'examDay',
        label: 'Dzień egzaminu',
        description:
            'Dokument tożsamości, okulary, dojazd, zapas czasu i spokojna rutyna.',
    },
    {
        id: 'afterExam',
        label: 'Po wyniku egzaminu',
        description:
            'Analiza błędów albo formalności po zdaniu i plan pierwszych jazd.',
    },
];

export { checklistItems };
