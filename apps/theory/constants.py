EXAM_TOTAL_SECONDS = 25 * 60
PASS_SCORE = 68
BASIC_READ_SECONDS = 20
BASIC_ANSWER_SECONDS = 15
SPECIALIST_TOTAL_SECONDS = 50

EXAM_SESSION_BLUEPRINT = (
    {"scope": "basic", "points": 3, "count": 10},
    {"scope": "basic", "points": 2, "count": 6},
    {"scope": "basic", "points": 1, "count": 4},
    {"scope": "specialist", "points": 3, "count": 6},
    {"scope": "specialist", "points": 2, "count": 4},
    {"scope": "specialist", "points": 1, "count": 2},
)

MAX_SCORE = sum(entry["points"] * entry["count"] for entry in EXAM_SESSION_BLUEPRINT)
TOTAL_QUESTIONS = sum(entry["count"] for entry in EXAM_SESSION_BLUEPRINT)


THEORY_CATEGORY_CONFIG = (
    {
        "id": "road-rules",
        "slug": "przepisy-ruchu-drogowego",
        "category": "B",
        "order": 1,
        "name": "Przepisy ruchu drogowego",
        "description": "Pojęcia, zasady ruchu, znaki i sygnały drogowe oraz obowiązki kierowcy.",
        "iconColor": "blue",
        "tags": ["przepisy", "znaki", "pierwszeństwo", "odpowiedzialność"],
        "topics": [
            "Wiadomości ogólne",
            "Podstawowe pojęcia",
            "Przepisy ogólne o ruchu pojazdów",
            "Przepisy szczegółowe o ruchu pojazdów",
            "Znaki i sygnały drogowe",
            "Ogólne warunki używania pojazdu",
            "Kierowca pojazdu",
            "Obowiązki i odpowiedzialność kierowcy i posiadacza pojazdu",
        ],
    },
    {
        "id": "driving-technique",
        "slug": "technika-kierowania-pojazdem",
        "category": "B",
        "order": 2,
        "name": "Technika kierowania pojazdem",
        "description": "Ruszanie, hamowanie, cofanie, parkowanie, jazda w mieście i poza miastem.",
        "iconColor": "purple",
        "tags": ["manewry", "parkowanie", "autostrada", "trudne warunki"],
        "topics": [
            "Przygotowanie do jazdy, uruchamianie silnika, ruszanie i zatrzymanie",
            "Zmiana biegów, jazda do tyłu, skręty podczas cofania, jazda slalomem",
            "Jazda w ruchu miejskim, hamowanie, ruszanie na wzniesieniu",
            "Cofanie i parkowanie",
            "Jazda w mieście i poza miastem w dzień i po zmierzchu, jazda w górach",
            "Pokonywanie łuków i zakrętów, dobór prędkości",
            "Jazda z przyczepą, zachowanie na drogach ekspresowych i autostradach",
            "Jazda w trudnych warunkach atmosferycznych, poślizg",
        ],
    },
    {
        "id": "vehicle-maintenance",
        "slug": "budowa-pojazdu-i-obsluga-techniczna",
        "category": "B",
        "order": 3,
        "name": "Budowa pojazdu i obsługa techniczna",
        "description": "Najważniejsze układy pojazdu, wyposażenie oraz podstawowe czynności obsługowe.",
        "iconColor": "yellow",
        "tags": ["budowa pojazdu", "hamulce", "ogumienie", "obsługa"],
        "topics": [
            "Budowa pojazdu - wiadomości ogólne",
            "Silnik i układ napędowy",
            "Układ kierowniczy i hamulcowy",
            "Ogumienie, amortyzatory i stabilizatory",
            "Wyposażenie elektryczne",
            "Czynności obsługowe",
        ],
    },
    {
        "id": "accident-and-first-aid",
        "slug": "wypadek-i-pierwsza-pomoc",
        "category": "B",
        "order": 4,
        "name": "Wypadek i pierwsza pomoc",
        "description": "Zasady zachowania na miejscu wypadku oraz podstawy pierwszej pomocy.",
        "iconColor": "red",
        "tags": ["wypadek", "ratownictwo", "krwotok", "złamania"],
        "topics": [
            "Wypadkowość i ratownictwo drogowe",
            "Zasady postępowania na miejscu wypadku",
            "Stany zagrożenia życia",
            "Zranienia, oparzenia, krwotoki, złamania",
        ],
    },
)

THEORY_CATEGORY_IDS = tuple(category["id"] for category in THEORY_CATEGORY_CONFIG)
