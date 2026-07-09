import type { TheoryTopic } from './types';

const theoryTopics: TheoryTopic[] = [
    {
        id: 'priority',
        label: 'Pierwszeństwo i skrzyżowania',
        description:
            'Reguły kolejności przejazdu, sygnały i znaki przy skrzyżowaniach.',
        tasks: [
            'Rozwiąż serię pytań tylko z pierwszeństwa i zapisz trzy pomyłki.',
            'Narysuj dwa skrzyżowania, w których najczęściej zmieniasz odpowiedź.',
            'Powtórz znaki regulujące pierwszeństwo bez podpowiedzi z aplikacji.',
        ],
    },
    {
        id: 'signs',
        label: 'Znaki i sygnały drogowe',
        description: 'Znaki zakazu, nakazu, ostrzegawcze i sygnały świetlne.',
        tasks: [
            'Zrób krótką powtórkę znaków, które mylisz przez podobny kształt lub kolor.',
            'Ułóż własną listę pięciu znaków, które wymagają doprecyzowania z instruktorem.',
            'Rozwiąż serię pytań z samych znaków i wróć do błędnych odpowiedzi następnego dnia.',
        ],
    },
    {
        id: 'speed',
        label: 'Prędkość i sytuacje szczególne',
        description:
            'Limity, warunki jazdy, piesi, przejazdy kolejowe i strefy zamieszkania.',
        tasks: [
            'Wypisz limity prędkości, które zależą od miejsca i typu drogi.',
            'Przerób pytania o pieszych, przejazdy kolejowe i strefę zamieszkania.',
            'Zaznacz sytuacje, w których bezpieczna odpowiedź nie oznacza automatycznie najniższej prędkości.',
        ],
    },
    {
        id: 'technical',
        label: 'Pojazd, światła i wyposażenie',
        description:
            'Kontrolki, światła, obowiązkowe wyposażenie i podstawowe czynności kierowcy.',
        tasks: [
            'Powtórz kontrolki i światła, które mogą pojawić się w pytaniach podstawowych.',
            'Sprawdź różnicę między usterką wymagającą zatrzymania a informacją ostrzegawczą.',
            'Połącz pytania techniczne z praktyczną kontrolą auta przed jazdą.',
        ],
    },
    {
        id: 'firstAid',
        label: 'Pierwsza pomoc i bezpieczeństwo',
        description:
            'Postępowanie po wypadku, zabezpieczenie miejsca i podstawowe zasady pomocy.',
        tasks: [
            'Powtórz kolejność działań po zauważeniu wypadku.',
            'Rozwiąż pytania o zabezpieczenie miejsca i wezwanie pomocy.',
            'Sprawdź, które odpowiedzi brzmią intuicyjnie, ale są niezgodne z procedurą.',
        ],
    },
];

export { theoryTopics };
