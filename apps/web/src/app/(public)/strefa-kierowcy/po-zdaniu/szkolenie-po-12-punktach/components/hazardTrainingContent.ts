import {
    BadgeCheck,
    CalendarClock,
    Coins,
    OctagonX,
    Users,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

export interface HazardTrainingFact {
    title: string;
    description: string;
    icon: LucideIcon;
    color: BgIconColor;
}

export const HAZARD_TRAINING_LEAD =
    'Kierowca w okresie próbnym, który przekroczy 12 punktów karnych, musi odbyć godzinne szkolenie na płycie poślizgowej. Nie prowadzi go szkoła jazdy ani wojewódzki ośrodek ruchu drogowego, tylko ośrodek doskonalenia techniki jazdy, a tych jest w Polsce niewiele.';

export const hazardTrainingFacts: HazardTrainingFact[] = [
    {
        title: 'Kogo dotyczy',
        description:
            'Wyłącznie kierowcy w okresie próbnym, czyli takiego, który po raz pierwszy uzyskał prawo jazdy kat. B od 4 września 2026 r. Próg to przekroczenie 12 punktów, a nie ich uzbieranie: dwunasty punkt jeszcze niczego nie uruchamia (art. 91 ust. 6).',
        icon: BadgeCheck,
        color: 'blue',
    },
    {
        title: 'Termin: 12 miesięcy',
        description:
            'Szkolenie trzeba ukończyć przed upływem 12 miesięcy od dnia naruszenia, które przekroczyło 12 punktów. Jeśli prawomocne rozstrzygnięcie zapadło później niż 9 miesięcy po czynie, termin wynosi 3 miesiące od jego uprawomocnienia (art. 91 ust. 7).',
        icon: CalendarClock,
        color: 'yellow',
    },
    {
        title: 'Cena: 500 zł',
        description:
            'Kwota jest sztywna, nie widełki: paragraf 4 rozporządzenia Ministra Infrastruktury z 19 sierpnia 2026 r. brzmi „Wysokość opłaty za szkolenie wynosi 500 zł". Opłata stanowi przychód ośrodka, kierowca płaci ją sam.',
        icon: Coins,
        color: 'navy',
    },
    {
        title: 'Godzina na płycie poślizgowej',
        description:
            'Dwa zadania. Hamowanie awaryjne na wprost przy 30, 60 i 50 km/h, a potem co najmniej dwa przejazdy w zakręcie z rosnącą prędkością, aż panowanie nad autem stanie się niemożliwe, zakończone hamowaniem po utracie kontroli. Do czasu szkolenia nie wlicza się omówienia zadań.',
        icon: Users,
        color: 'green',
    },
    {
        title: 'Co grozi za nieukończenie',
        description:
            'Starosta wydaje decyzję o zatrzymaniu prawa jazdy z rygorem natychmiastowej wykonalności, czyli obowiązującą od razu, mimo odwołania (art. 102 ust. 1 pkt 1a). Jazda mimo takiej decyzji to już cofnięcie uprawnień na 5 lat (art. 103 ust. 1 pkt 5).',
        icon: OctagonX,
        color: 'red',
    },
];

export const hazardTrainingPractice: string[] = [
    'Jeden instruktor techniki jazdy prowadzi szkolenie najwyżej dla trzech osób, a na płycie mogą być najwyżej trzy pojazdy naraz. Terminów jest więc mało i warto dzwonić wcześniej, niż każe termin ustawowy.',
    'Kierownik ośrodka wydaje zaświadczenie i sam wprowadza dane o nim do centralnej ewidencji kierowców. Nie musisz nic zanosić do starostwa.',
    'Osoba z ograniczeniem w prawie jazdy odbywa szkolenie pojazdem przystosowanym do jej niepełnosprawności. Jeśli ośrodek takiego nie ma, jedzie się własnym. Na wniosek osoby szkolonej dopuszczalny jest udział tłumacza języka migowego, którego zapewnia ona sama.',
    'W pierwszym roku od wydania prawa jazdy nie można odbyć szkolenia redukującego punkty. Ta furtka, z której korzystają kierowcy z dłuższym stażem, świeżemu jest zamknięta.',
];

export const HAZARD_TRAINING_LEGAL_BASIS =
    'Podstawa prawna: art. 91 ust. 6 i 7, art. 94 oraz art. 102 ust. 1 pkt 1a ustawy z dnia 5 stycznia 2011 r. o kierujących pojazdami, a także rozporządzenie Ministra Infrastruktury z dnia 19 sierpnia 2026 r. w sprawie praktycznego szkolenia w zakresie zagrożeń w ruchu drogowym (Dz.U. 2026 poz. 1118), obowiązujące od 4 września 2026 r. To podsumowanie edukacyjne, nie porada prawna. Stan prawny na 5 września 2026 r.';
