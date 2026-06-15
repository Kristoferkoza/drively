from datetime import date

REVIEW_TEMPLATES = [
    {
        "author_name": "Karolina W.",
        "rating": 5,
        "date": date(2026, 5, 12),
        "comment": "Dużo terminów jazd i bardzo konkretne przygotowanie do egzaminu.",
    },
    {
        "author_name": "Michał K.",
        "rating": 5,
        "date": date(2026, 4, 28),
        "comment": "Instruktorzy cierpliwi, a biuro szybko odpowiada na pytania o dokumenty.",
    },
    {
        "author_name": "Natalia S.",
        "rating": 4,
        "date": date(2026, 4, 9),
        "comment": "Bardzo dobre materiały online i sensowny harmonogram jazd.",
    },
    {
        "author_name": "Piotr R.",
        "rating": 5,
        "date": date(2026, 3, 22),
        "comment": "",
    },
    {
        "author_name": "Aleksandra M.",
        "rating": 3,
        "date": date(2026, 3, 3),
        "comment": "Jazdy były merytoryczne, ale kilka razy musiałam przekładać termin.",
    },
    {
        "author_name": "Tomasz B.",
        "rating": 2,
        "date": date(2026, 2, 14),
        "comment": "Kontakt z biurem mógłby być szybszy, szczególnie przed egzaminem.",
    },
    {
        "author_name": "Julia P.",
        "rating": 1,
        "date": date(2026, 1, 30),
        "comment": "Nie udało mi się dopasować terminów jazd do pracy zmianowej.",
    },
]

POSITIVE_REVIEW_COMMENTS = [
    "Instruktor spokojnie tłumaczył manewry i dawał konkretne wskazówki.",
    "Duży plus za możliwość wyboru terminów wieczornych i weekendowych.",
    "Plac manewrowy był dobrze przygotowany, a samochody czyste i sprawne.",
    "Po każdej jeździe wiedziałem, co poprawić przed kolejnym spotkaniem.",
    "Materiały online pomogły mi szybko wrócić do trudniejszych pytań z teorii.",
]

NEUTRAL_REVIEW_COMMENTS = [
    "Kurs ogólnie w porządku, ale czasem trzeba było poczekać na wolny termin.",
    "Instruktorzy pomocni, choć organizacja dokumentów mogłaby być czytelniejsza.",
    "Dobre przygotowanie do miasta, mniej jazd poza głównymi trasami egzaminacyjnymi.",
]

NEGATIVE_REVIEW_COMMENTS = [
    "Kilka jazd zostało przełożonych w ostatniej chwili.",
    "Trudno było dodzwonić się do biura w godzinach popołudniowych.",
    "Oczekiwałem dokładniejszego omówienia błędów po jazdach próbnych.",
]
