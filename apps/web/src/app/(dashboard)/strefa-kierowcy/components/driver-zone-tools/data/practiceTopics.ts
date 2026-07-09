import type { PracticeTopic } from './types';

const practiceTopics: PracticeTopic[] = [
    {
        id: 'parking',
        label: 'Parkowanie',
        plan: [
            '10 minut: powtórka punktów obserwacyjnych i ustawienia auta.',
            '25 minut: parkowanie równoległe i prostopadłe z korektą po każdym błędzie.',
            '10 minut: omówienie, który moment manewru wymaga największej kontroli.',
        ],
        questions: [
            'Po czym mam poznać, że zaczynam skręt za wcześnie albo za późno?',
            'Które punkty obserwacyjne są dla mnie najważniejsze w tym manewrze?',
            'Jak bezpiecznie przerwać manewr, jeśli widzę, że tor jazdy jest zły?',
        ],
    },
    {
        id: 'roundabouts',
        label: 'Ronda i skrzyżowania',
        plan: [
            '15 minut: analiza znaków, pasów i decyzji przed wjazdem.',
            '25 minut: przejazd przez różne typy rond i skrzyżowań w mieście.',
            '10 minut: zapisanie dwóch zasad, które mają działać na egzaminie.',
        ],
        questions: [
            'Kiedy mam zdecydować o pasie ruchu, zanim wjadę na skrzyżowanie?',
            'Jak odróżnić błąd sygnalizacji od błędu wyboru pasa?',
            'Które skrzyżowania w mieście egzaminacyjnym warto powtórzyć?',
        ],
    },
    {
        id: 'observation',
        label: 'Obserwacja i martwe pole',
        plan: [
            '10 minut: przypomnienie sekwencji lusterko, kierunkowskaz, martwe pole.',
            '25 minut: zmiana pasa, omijanie i włączanie się do ruchu.',
            '10 minut: omówienie momentów, w których obserwacja była spóźniona.',
        ],
        questions: [
            'W których sytuacjach najczęściej patrzę za późno?',
            'Jak mam trenować martwe pole bez mechanicznego odwracania głowy?',
            'Co egzaminator najłatwiej uzna za brak obserwacji?',
        ],
    },
    {
        id: 'stress',
        label: 'Stres egzaminacyjny',
        plan: [
            '10 minut: ustalenie rutyny startowej i kolejności kontroli auta.',
            '25 minut: symulacja egzaminu bez podpowiedzi instruktora.',
            '10 minut: spokojna analiza błędów bez dokładania nowych tematów.',
        ],
        questions: [
            'Które błędy wynikają z braku umiejętności, a które ze stresu?',
            'Co powinienem zrobić po pierwszym drobnym błędzie na egzaminie?',
            'Jaką krótką rutynę mogę powtarzać przed ruszeniem?',
        ],
    },
];

export { practiceTopics };
