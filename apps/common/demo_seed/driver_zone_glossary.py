from apps.driver_zone.models import DriverZoneGlossaryTerm


DEMO_DRIVER_ZONE_GLOSSARY_TERMS = [
    {
        "slug": "pkk",
        "term": "PKK",
        "short_description": "Profil kandydata na kierowcę, czyli numer łączący urząd, szkołę jazdy i WORD.",
        "description": "PKK jest wymagany przed rozpoczęciem kursu prawa jazdy. Zawiera podstawowe dane kandydata, kategorię prawa jazdy i informacje potrzebne szkole oraz ośrodkowi egzaminowania.",
        "category": "Przed kursem",
        "order": 10,
    },
    {
        "slug": "word",
        "term": "WORD",
        "short_description": "Wojewódzki ośrodek ruchu drogowego, w którym odbywają się egzaminy państwowe.",
        "description": "WORD organizuje egzaminy teoretyczne i praktyczne, obsługuje zapisy na egzamin oraz publikuje lokalne komunikaty dotyczące egzaminowania.",
        "category": "Egzamin",
        "order": 20,
    },
    {
        "slug": "osk",
        "term": "OSK",
        "short_description": "Ośrodek szkolenia kierowców, czyli szkoła jazdy prowadząca kurs.",
        "description": "OSK odpowiada za szkolenie teoretyczne i praktyczne, dokumentację kursu, egzaminy wewnętrzne oraz przekazanie informacji o ukończeniu kursu.",
        "category": "Kurs",
        "order": 30,
    },
    {
        "slug": "egzamin-wewnetrzny",
        "term": "Egzamin wewnętrzny",
        "short_description": "Sprawdzenie gotowości kursanta w szkole jazdy przed egzaminem państwowym.",
        "description": "Szkoła jazdy może wymagać zaliczenia części teoretycznej lub praktycznej przed dopuszczeniem kursanta do dalszych formalności związanych z egzaminem państwowym.",
        "category": "Egzamin",
        "order": 40,
    },
    {
        "slug": "egzamin-panstwowy",
        "term": "Egzamin państwowy",
        "short_description": "Egzamin w WORD potwierdzający przygotowanie do samodzielnej jazdy.",
        "description": "Egzamin państwowy zwykle składa się z części teoretycznej oraz praktycznej. Wynik egzaminu wpływa na dalsze kroki formalne, w tym ponowny zapis albo opłatę za wydanie dokumentu.",
        "category": "Egzamin",
        "order": 50,
    },
    {
        "slug": "kod-95",
        "term": "Kod 95",
        "short_description": "Oznaczenie kwalifikacji zawodowych kierowcy potrzebne w transporcie drogowym.",
        "description": "Kod 95 potwierdza spełnienie wymagań kwalifikacyjnych kierowcy zawodowego. Jest ważny przy planowaniu pracy w przewozie rzeczy albo osób.",
        "category": "Kariera",
        "order": 60,
    },
    {
        "slug": "profil-kierowcy-zawodowego",
        "term": "Profil kierowcy zawodowego",
        "short_description": "Elektroniczny profil używany przy kwalifikacjach i szkoleniach kierowców zawodowych.",
        "description": "Profil pomaga obsługiwać formalności związane z kwalifikacją wstępną, szkoleniami okresowymi i dokumentami kierowcy zawodowego.",
        "category": "Kariera",
        "order": 70,
    },
    {
        "slug": "badanie-lekarskie",
        "term": "Badanie lekarskie",
        "short_description": "Ocena braku przeciwwskazań zdrowotnych do kierowania pojazdem.",
        "description": "Badanie jest jednym z dokumentów potrzebnych przed uzyskaniem PKK. Przy niektórych kategoriach i pracy zawodowej mogą dochodzić dodatkowe badania psychologiczne.",
        "category": "Dokumenty",
        "order": 80,
    },
]


def create_demo_driver_zone_glossary_terms():
    for item in DEMO_DRIVER_ZONE_GLOSSARY_TERMS:
        DriverZoneGlossaryTerm.objects.update_or_create(
            slug=item["slug"],
            defaults=item,
        )
