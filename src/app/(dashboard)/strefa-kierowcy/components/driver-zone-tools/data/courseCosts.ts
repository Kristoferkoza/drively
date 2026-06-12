import type { CostInput } from './types';

const courseCostDefaults: CostInput[] = [
    { id: 'course', label: 'Kurs podstawowy', value: 3600 },
    { id: 'medical', label: 'Badanie lekarskie', value: 200 },
    { id: 'photo', label: 'Zdjęcie do dokumentu', value: 50 },
    { id: 'theoryExam', label: 'Egzamin teoretyczny', value: 50 },
    { id: 'practicalExam', label: 'Egzamin praktyczny', value: 200 },
    { id: 'document', label: 'Wydanie prawa jazdy', value: 100 },
];

const retakeCostDefaults: CostInput[] = [
    { id: 'retakeExam', label: 'Ponowny egzamin praktyczny', value: 200 },
    { id: 'extraLessons', label: 'Jazdy dodatkowe', value: 360 },
    { id: 'transport', label: 'Dojazd / dzień wolny / rezerwa', value: 80 },
];

export { courseCostDefaults, retakeCostDefaults };
