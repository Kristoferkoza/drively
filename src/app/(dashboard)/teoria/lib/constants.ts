import { Car, HeartPulse, Signpost, Wrench } from 'lucide-react';

import type { TheoryModule, TheoryProgress } from './types';

export const theoryModules: TheoryModule[] = [
    {
        id: 'road-rules',
        slug: 'road-rules',
        category: 'B',
        order: 1,
        name: 'Przepisy ruchu drogowego',
        description:
            'Pojęcia, zasady ruchu, znaki i sygnały drogowe oraz obowiązki kierowcy.',
        icon: Signpost,
        completedQuestions: 60,
        totalQuestions: 92,
        tags: ['przepisy', 'znaki', 'pierwszeństwo', 'odpowiedzialność'],
        topics: [
            'Wiadomości ogólne',
            'Podstawowe pojęcia',
            'Przepisy ogólne o ruchu pojazdów',
            'Przepisy szczegółowe o ruchu pojazdów',
            'Znaki i sygnały drogowe',
            'Ogólne warunki używania pojazdu',
            'Kierowca pojazdu',
            'Obowiązki i odpowiedzialność kierowcy i posiadacza pojazdu',
        ],
        iconColor: 'blue',
    },
    {
        id: 'driving-technique',
        slug: 'driving-technique',
        category: 'B',
        order: 2,
        name: 'Technika kierowania pojazdem',
        description:
            'Ruszanie, hamowanie, cofanie, parkowanie, jazda w mieście i poza miastem.',
        icon: Car,
        completedQuestions: 67,
        totalQuestions: 74,
        tags: ['manewry', 'parkowanie', 'autostrada', 'trudne warunki'],
        topics: [
            'Przygotowanie do jazdy, uruchamianie silnika, ruszanie i zatrzymanie',
            'Zmiana biegów, jazda do tyłu, skręty podczas cofania, jazda slalomem',
            'Jazda w ruchu miejskim, hamowanie, ruszanie na wzniesieniu',
            'Cofanie i parkowanie',
            'Jazda w mieście i poza miastem w dzień i po zmierzchu, jazda w górach',
            'Pokonywanie łuków i zakrętów, dobór prędkości',
            'Jazda z przyczepą, zachowanie na drogach ekspresowych i autostradach',
            'Jazda w trudnych warunkach atmosferycznych, poślizg',
        ],
        iconColor: 'purple',
    },
    {
        id: 'vehicle-maintenance',
        slug: 'vehicle-maintenance',
        category: 'B',
        order: 3,
        name: 'Budowa pojazdu i obsługa techniczna',
        description:
            'Najważniejsze układy pojazdu, wyposażenie oraz podstawowe czynności obsługowe.',
        icon: Wrench,
        completedQuestions: 27,
        totalQuestions: 38,
        tags: ['budowa pojazdu', 'hamulce', 'ogumienie', 'obsługa'],
        topics: [
            'Budowa pojazdu - wiadomości ogólne',
            'Silnik i układ napędowy',
            'Układ kierowniczy i hamulcowy',
            'Ogumienie, amortyzatory i stabilizatory',
            'Wyposażenie elektryczne',
            'Czynności obsługowe',
        ],
        iconColor: 'yellow',
    },
    {
        id: 'accident-and-first-aid',
        slug: 'accident-and-first-aid',
        category: 'B',
        order: 4,
        name: 'Wypadek i pierwsza pomoc',
        description:
            'Zasady zachowania na miejscu wypadku oraz podstawy pierwszej pomocy.',
        icon: HeartPulse,
        completedQuestions: 10,
        totalQuestions: 24,
        tags: ['wypadek', 'ratownictwo', 'krwotok', 'złamania'],
        topics: [
            'Wypadkowość i ratownictwo drogowe',
            'Zasady postępowania na miejscu wypadku',
            'Stany zagrożenia życia',
            'Zranienia, oparzenia, krwotoki, złamania',
        ],
        iconColor: 'red',
    },
];

export const theoryProgressMock: TheoryProgress = {
    'road-rules': 28,
    'driving-technique': 11,
    'vehicle-maintenance': 6,
    'accident-and-first-aid': 0,
};
