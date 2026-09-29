from typing import TypedDict


class LicenseCategoryConfig(TypedDict):
    code: str
    name: str
    order: int


class ExamBlueprintEntry(TypedDict):
    scope: str
    points: int
    count: int


DEFAULT_LICENSE_CATEGORY_CODE = "B"

LICENSE_CATEGORY_CONFIG: tuple[LicenseCategoryConfig, ...] = (
    {"code": "AM", "name": "Kategoria AM", "order": 1},
    {"code": "A1", "name": "Kategoria A1", "order": 2},
    {"code": "A2", "name": "Kategoria A2", "order": 3},
    {"code": "A", "name": "Kategoria A", "order": 4},
    {"code": "B1", "name": "Kategoria B1", "order": 5},
    {"code": "B", "name": "Kategoria B", "order": 6},
    {"code": "C1", "name": "Kategoria C1", "order": 7},
    {"code": "C", "name": "Kategoria C", "order": 8},
    {"code": "D1", "name": "Kategoria D1", "order": 9},
    {"code": "D", "name": "Kategoria D", "order": 10},
    {"code": "T", "name": "Kategoria T", "order": 11},
    {"code": "PT", "name": "Pozwolenie na tramwaj", "order": 12},
)

LICENSE_CATEGORY_CODES = tuple(category["code"] for category in LICENSE_CATEGORY_CONFIG)

EXAM_TOTAL_SECONDS = 25 * 60
PASS_SCORE = 68
BASIC_READ_SECONDS = 20
BASIC_ANSWER_SECONDS = 15
SPECIALIST_TOTAL_SECONDS = 50

EXAM_SESSION_BLUEPRINT: tuple[ExamBlueprintEntry, ...] = (
    {"scope": "basic", "points": 3, "count": 10},
    {"scope": "basic", "points": 2, "count": 6},
    {"scope": "basic", "points": 1, "count": 4},
    {"scope": "specialist", "points": 3, "count": 6},
    {"scope": "specialist", "points": 2, "count": 4},
    {"scope": "specialist", "points": 1, "count": 2},
)

MAX_SCORE = sum(entry["points"] * entry["count"] for entry in EXAM_SESSION_BLUEPRINT)
TOTAL_QUESTIONS = sum(entry["count"] for entry in EXAM_SESSION_BLUEPRINT)

# An exam solved offline is uploaded whole, so the request carries as many answers
# as the exam had. Twice the blueprint leaves room for a blueprint that grows
# before the phones do, and still bounds what a single request can write.
MAX_OFFLINE_EXAM_ANSWERS = TOTAL_QUESTIONS * 2


THEORY_CATEGORY_CONFIG = (
    {
        "id": "road-signs-and-signals",
        "slug": "znaki-i-sygnaly-drogowe",
        "category": "B",
        "order": 1,
        "name": "Znaki i sygnały drogowe",
        "description": "Znaki pionowe i poziome, sygnalizacja, tabliczki oraz polecenia kierujących ruchem.",
        "iconColor": "blue",
        "tags": ["znaki", "sygnały", "tabliczki", "polecenia"],
        "topics": [
            "Znaki pionowe",
            "Znaki poziome",
            "Sygnały świetlne",
            "Sygnały i polecenia osób kierujących ruchem",
            "Tabliczki i oznaczenia dodatkowe",
        ],
    },
    {
        "id": "right-of-way",
        "slug": "pierwszenstwo-przejazdu",
        "category": "B",
        "order": 2,
        "name": "Pierwszeństwo przejazdu",
        "description": "Ustępowanie pierwszeństwa, skrzyżowania, ronda, piesi, rowerzyści i pojazdy uprzywilejowane.",
        "iconColor": "green",
        "tags": ["pierwszeństwo", "skrzyżowanie", "rondo", "piesi"],
        "topics": [
            "Zasady pierwszeństwa",
            "Skrzyżowania i ronda",
            "Piesi i rowerzyści",
            "Pojazdy uprzywilejowane",
            "Przejazdy kolejowe i tramwajowe",
        ],
    },
    {
        "id": "speed-and-distance",
        "slug": "predkosc-i-odstep",
        "category": "B",
        "order": 3,
        "name": "Prędkość i odstęp",
        "description": "Dobór prędkości, ograniczenia, bezpieczny odstęp i droga hamowania.",
        "iconColor": "yellow",
        "tags": ["prędkość", "odstęp", "hamowanie", "ograniczenia"],
        "topics": [
            "Dopuszczalne prędkości",
            "Bezpieczny odstęp",
            "Droga hamowania",
            "Dostosowanie prędkości do warunków",
        ],
    },
    {
        "id": "traffic-manoeuvres",
        "slug": "manewry-w-ruchu-drogowym",
        "category": "B",
        "order": 4,
        "name": "Manewry w ruchu drogowym",
        "description": "Zmiana pasa, wyprzedzanie, omijanie, wymijanie, zawracanie i włączanie się do ruchu.",
        "iconColor": "purple",
        "tags": ["manewry", "wyprzedzanie", "zmiana pasa", "zawracanie"],
        "topics": [
            "Włączanie się do ruchu",
            "Zmiana pasa ruchu",
            "Wyprzedzanie, omijanie i wymijanie",
            "Zawracanie i cofanie",
            "Zatrzymanie i postój",
        ],
    },
    {
        "id": "driver-obligations",
        "slug": "obowiazki-kierowcy",
        "category": "B",
        "order": 5,
        "name": "Obowiązki kierowcy",
        "description": "Dokumenty, uprawnienia, odpowiedzialność kierowcy, kontrole drogowe i zachowanie wobec służb.",
        "iconColor": "gray",
        "tags": ["dokumenty", "uprawnienia", "kontrola", "odpowiedzialność"],
        "topics": [
            "Prawo jazdy i dokumenty",
            "Obowiązki kierującego",
            "Kontrola drogowa",
            "Odpowiedzialność i zakazy",
            "Warunki używania pojazdu",
        ],
    },
    {
        "id": "road-rules",
        "slug": "przepisy-ruchu-drogowego",
        "category": "B",
        "order": 6,
        "name": "Pozostałe przepisy ruchu drogowego",
        "description": "Ogólne pojęcia, zasady i przepisy, których nie da się jednoznacznie przypisać do węższej grupy.",
        "iconColor": "blue",
        "tags": ["przepisy", "pojęcia", "zasady ogólne", "ruch drogowy"],
        "topics": [
            "Wiadomości ogólne",
            "Podstawowe pojęcia",
            "Przepisy ogólne o ruchu pojazdów",
            "Przepisy szczegółowe o ruchu pojazdów",
        ],
    },
    {
        "id": "driving-technique",
        "slug": "technika-kierowania-pojazdem",
        "category": "B",
        "order": 7,
        "name": "Technika kierowania pojazdem",
        "description": "Ruszanie, hamowanie, cofanie, parkowanie, jazda w mieście i poza miastem.",
        "iconColor": "purple",
        "tags": ["technika", "parkowanie", "autostrada", "trudne warunki"],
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
        "order": 8,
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
        "order": 9,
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
