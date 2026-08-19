import {
    CircleOff,
    Gauge,
    OctagonX,
    TimerReset,
    TriangleAlert,
    Users,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

export interface ProbationRule {
    title: string;
    description: string;
    icon: LucideIcon;
    color: BgIconColor;
}

export const probationRules: ProbationRule[] = [
    {
        title: 'Zero alkoholu',
        description:
            'Przez cały okres próbny obowiązuje 0,0 promila alkoholu i zero substancji działających podobnie (art. 91 ust. 4). Bez wyjątków.',
        icon: CircleOff,
        color: 'red',
    },
    {
        title: 'Szkolenie po 12 punktach',
        description:
            'Po przekroczeniu 12 punktów w okresie próbnym musisz odbyć praktyczne szkolenie w ośrodku doskonalenia techniki jazdy - na własny koszt (do 500 zł), w ciągu 12 miesięcy od naruszenia. Niedopełnienie grozi zatrzymaniem prawa jazdy (art. 91 ust. 6-7, art. 102 ust. 1 pkt 1a).',
        icon: TriangleAlert,
        color: 'yellow',
    },
    {
        title: 'Limit 20 punktów w pierwszym roku',
        description:
            'Powyżej 20 punktów w ciągu roku od wydania pierwszego prawa jazdy oznacza cofnięcie uprawnień i egzamin od nowa (art. 103 ust. 1 pkt 3).',
        icon: Gauge,
        color: 'blue',
    },
    {
        title: 'Przedłużenie za 2 wykroczenia',
        description:
            'Dwa wykroczenia przeciwko bezpieczeństwu ruchu drogowego w okresie próbnym: starosta przedłuża okres próbny o kolejne 2 lata (art. 92).',
        icon: TimerReset,
        color: 'navy',
    },
    {
        title: 'Cofnięcie za 3 wykroczenia lub przestępstwo',
        description:
            'Trzy wykroczenia albo jedno przestępstwo przeciwko bezpieczeństwu ruchu drogowego w okresie próbnym kończy się cofnięciem uprawnień (art. 103 ust. 1 pkt 3).',
        icon: OctagonX,
        color: 'gray',
    },
    {
        title: 'B17: pasażer-opiekun przez pierwsze 6 miesięcy',
        description:
            'Prawo jazdy zdobyte przed 18. urodzinami: przez pierwsze 6 miesięcy od jego wydania, nie dłużej niż do 18. urodzin, z przodu musi siedzieć pasażer spełniający warunki opiekuna - co najmniej 25 lat, kat. B nieprzerwanie od 5 lat, bez zakazu prowadzenia pojazdów i trzeźwy (art. 8a ust. 1 pkt 2 i ust. 2).',
        icon: Users,
        color: 'green',
    },
    {
        title: 'B17: jazda tylko po Polsce do 18. urodzin',
        description:
            'Prawo jazdy zdobyte przed 18. urodzinami uprawnia do jazdy wyłącznie na terytorium Polski, do 18. urodzin (art. 8a ust. 1 pkt 1). Do tego czasu zakaz przewożenia osoby poniżej 18 lat bez opiekuna oraz zakaz transportu drogowego rzeczy i przewozu osób taksówką (art. 91 ust. 5).',
        icon: CircleOff,
        color: 'gray',
    },
];

export const probationCoverageFacts: string[] = [
    'Okres próbny obejmuje osoby, które po raz pierwszy uzyskają prawo jazdy kat. B od 3 września 2026 r. Kto uzyska je między 3 marca a początkiem września 2026 r., okresem próbnym objęty nie będzie (art. 16a ustawy).',
    'Prawo jazdy wydane do 2 września 2026 r. włącznie nie podlega okresowi próbnemu. Data graniczna bywa podawana też jako 4 września: kalkulator liczy ostrożniej, od 3 września, żeby nie zaniżyć obowiązujących Cię zasad.',
    'Standardowo trwa 2 lata od dnia wydania prawa jazdy (przy tymczasowym elektronicznym prawie jazdy w mObywatelu - od dnia zdania egzaminu).',
    'Przy prawie jazdy B17 (uzyskanym przed 18. urodzinami) trwa do 3 lat, ale nie dłużej niż do 20. urodzin.',
    'Pierwsze prawo jazdy kat. B jest wydawane tylko na czas okresu próbnego (2 lata, 3 lata przy B17), nie na standardowe 15 lat. Po jego zakończeniu trzeba wystąpić o nowy dokument.',
];

export const PROBATION_OUTDATED_GUIDES_NOTE =
    'W wielu poradnikach znajdziesz jeszcze zielony listek, limity 50/80/100 km/h i zakaz pracy zarobkowej. To przepisy z nowelizacji z 2018 r., które nigdy nie weszły w życie i zostały w całości zastąpione ustawą z 17 października 2025 r. Zasady powyżej pochodzą z aktualnego tekstu ustawy.';

export const PROBATION_LEGAL_BASIS =
    'Podstawa prawna: art. 8a, 91-95 oraz art. 103 ust. 1 pkt 3 ustawy z dnia 5 stycznia 2011 r. o kierujących pojazdami, w brzmieniu nadanym ustawami z 17 października 2025 r. (Dz.U. 2025 poz. 1676), z 23 stycznia 2026 r. (Dz.U. 2026 poz. 180) i z 29 maja 2026 r. (Dz.U. 2026 poz. 982, dodającą art. 16a). Przepisy o okresie próbnym stosuje się od 3 września 2026 r. To podsumowanie edukacyjne, nie porada prawna. Stan prawny na 18 sierpnia 2026 r.';
