"""Two September 2026 legal updates, filed as drafts (L26-DZ-06).

Owner's ruling of 2026-08-01 (decision E1) says nothing publishes without a
human, so this migration creates the entries with status PENDING and stops
there. Publishing stays where it was: the moderation queue at
`/redakcja/zgloszenia`, which needs a signed-in editor.

They arrive as a migration rather than through the ingest endpoint because the
text is worth reviewing alongside the code and worth keeping in the history. The
endpoint needs a shared key that this process has no business reading.
"""

import uuid

from django.db import migrations

# Same byline the ingest endpoint gives a draft nobody has touched yet: a reader
# of the queue has to be able to tell it from an entry a person typed.
AUTHOR_NAME = "Redakcja Drively (szkic automatyczny)"

TAG_SLUG = "po-egzaminie"
TAG_LABEL = "Po egzaminie"

PROBATION_DRAFT_UUID = uuid.UUID("0c1a3f52-6f1e-4a1b-9f2e-2b6c1f9d4a01")
TRAINING_DRAFT_UUID = uuid.UUID("0c1a3f52-6f1e-4a1b-9f2e-2b6c1f9d4a02")

PROBATION_CONTENT = "\n".join(
    [
        "4 września 2026 r. zaczęły być stosowane przepisy o okresie próbnym. "
        "Obejmują osoby, które od tego dnia po raz pierwszy uzyskały prawo jazdy "
        "kategorii B. Kto odebrał pierwszy dokument wcześniej, także między "
        "3 marca a 3 września 2026 r., okresem próbnym objęty nie jest.",
        "Okres próbny trwa 2 lata od dnia wydania prawa jazdy. Przy tymczasowym "
        "elektronicznym prawie jazdy w aplikacji mObywatel liczy się od dnia "
        "zdania egzaminu państwowego, a nie od odbioru plastiku. Prawo jazdy "
        "uzyskane przed 18. urodzinami daje okres próbny do 3 lat, ale nie "
        "dłużej niż do 20. urodzin.",
        "Najbardziej namacalna zmiana jest zarazem najrzadziej opisywana: "
        "pierwsze prawo jazdy kategorii B nie jest już wydawane na 15 lat, tylko "
        "na czas okresu próbnego. Po jego zakończeniu trzeba wystąpić o nowy "
        "dokument i zapłacić za blankiet.",
        "W okresie próbnym obowiązuje 0,0 promila alkoholu i zero substancji "
        "działających podobnie. To nie jest przepis o mandacie: złamanie tego "
        "zakazu oznacza cofnięcie uprawnień. Tak samo kończy się przestępstwo "
        "przeciwko bezpieczeństwu w komunikacji albo trzy wykroczenia z "
        "zamkniętej listy, a także przekroczenie 20 punktów w ciągu roku od "
        "wydania pierwszego prawa jazdy.",
        "Dwa wykroczenia przeciwko bezpieczeństwu w komunikacji przedłużają "
        "okres próbny o kolejne 2 lata. Jeśli choć jedno rozstrzygnięcie "
        "uprawomocni się już po jego zakończeniu, starosta nakłada uzupełniający "
        "okres próbny na 2 lata. Ten wariant zaskakuje kierowców, którzy uważają "
        "sprawę za zamkniętą.",
        "Przekroczenie 12 punktów w okresie próbnym oznacza obowiązkowe "
        "praktyczne szkolenie w zakresie zagrożeń w ruchu drogowym, w ciągu "
        "12 miesięcy od naruszenia. Prowadzi je ośrodek doskonalenia techniki "
        "jazdy, kosztuje 500 zł i trwa godzinę. Za nieukończenie starosta "
        "zatrzymuje prawo jazdy.",
        "Teraz najważniejsze, czego w nowych przepisach NIE MA, bo połowa "
        "poradników w sieci wciąż to powtarza. Nie ma zielonego listka na "
        "szybie. Nie ma limitów 50, 80 i 100 km/h przez pierwsze osiem miesięcy. "
        "Nie ma obowiązkowego kursu dokształcającego w wojewódzkim ośrodku ruchu "
        "drogowego między czwartym a ósmym miesiącem. Nie ma zakazu pracy "
        "zarobkowej za kierownicą dla osoby pełnoletniej.",
        "To wszystko pochodzi z nowelizacji z 2018 r., która nigdy nie weszła w "
        "życie. Ustawa z 17 października 2025 r. nadała artykułom 91 i 92 nowe "
        "brzmienie w całości, a artykuł 93 uchyliła. Jeśli poradnik pisze o "
        "listku, opisuje przepis sprzed siedmiu lat.",
        "Osobny zestaw ograniczeń dotyczy prawa jazdy uzyskanego przed "
        "18. urodzinami: jazda wyłącznie po Polsce do 18. urodzin oraz "
        "pasażer-opiekun z przodu przez pierwsze 6 miesięcy. To dwa różne okna "
        "czasowe, nie jedno.",
        "Jedna rzecz pozostaje niepewna i warto o niej wiedzieć. Żaden przepis "
        "nie podaje daty dziennej. Ścisły rachunek terminu i trzy akty rządowe "
        "wskazują 4 września, rzecznik ministerstwa podawał 3 września. Różnica "
        "dotyczy wyłącznie osób, które odebrały pierwsze prawo jazdy dokładnie "
        "3 września 2026 r. Jeśli to Twój przypadek, potwierdź swoją sytuację w "
        "wydziale komunikacji.",
    ]
)

TRAINING_CONTENT = "\n".join(
    [
        "Kierowca w okresie próbnym, który przekroczy 12 punktów karnych, musi "
        "odbyć praktyczne szkolenie w zakresie zagrożeń w ruchu drogowym. "
        "Rozporządzenie Ministra Infrastruktury z 19 sierpnia 2026 r. określiło "
        "wreszcie, jak ono wygląda i ile kosztuje.",
        "Opłata wynosi 500 zł i jest kwotą sztywną, nie górnym limitem. Ustawa "
        "dawała pułap 500 zł, rozporządzenie wypełniło go w całości. Płaci "
        "kierowca, opłata stanowi przychód ośrodka.",
        "Szkolenie trwa godzinę i odbywa się na płycie poślizgowej. Dwa zadania: "
        "hamowanie awaryjne na wprost przy 30, 60 i 50 km/h, a potem co najmniej "
        "dwa przejazdy w zakręcie z rosnącą prędkością, aż panowanie nad "
        "pojazdem stanie się niemożliwe, zakończone hamowaniem po utracie "
        "kontroli. Do czasu szkolenia nie wlicza się omówienia zadań.",
        "Termin to 12 miesięcy od dnia naruszenia, które przekroczyło 12 "
        "punktów. Jeśli prawomocne rozstrzygnięcie zapadło później niż 9 "
        "miesięcy po czynie, termin wynosi 3 miesiące od jego uprawomocnienia. "
        "Za nieukończenie starosta zatrzymuje prawo jazdy, z rygorem "
        "natychmiastowej wykonalności.",
        "Szkolenia nie prowadzi ani szkoła jazdy, ani wojewódzki ośrodek ruchu "
        "drogowego, tylko ośrodek doskonalenia techniki jazdy. Tych jest w "
        "Polsce niewiele, a jeden instruktor może szkolić najwyżej trzy osoby "
        "naraz, więc o termin warto zapytać wcześniej, niż każe ustawa.",
        "Zebraliśmy listę ośrodków z rejestrów wszystkich szesnastu wojewodów i "
        "pokazujemy ją na mapie w Strefie Kierowcy, razem z datą stanu każdego "
        "rejestru. Uprzedzamy od razu: pięciu wojewodów swojego rejestru w ogóle "
        "nie publikuje, więc dla części kraju nie da się tego sprawdzić bez "
        "pytania w urzędzie.",
    ]
)

DRAFTS = [
    {
        "uuid": PROBATION_DRAFT_UUID,
        "title": "Okres próbny obowiązuje od 4 września. Co naprawdę się zmieniło",
        "excerpt": (
            "Zero promili, pierwsze prawo jazdy tylko na 2 lata i twarde skutki "
            "punktowe. A z rzeczy, które opisuje pół internetu, nie obowiązuje "
            "ani zielony listek, ani limity 50/80/100 km/h."
        ),
        "content": PROBATION_CONTENT,
        "summary_for_learners": (
            "Jeśli odebrałeś pierwsze prawo jazdy kat. B od 4 września 2026 r., "
            "obowiązuje Cię 0,0 promila, a dokument dostałeś tylko na czas "
            "okresu próbnego. Zielony listek i limity prędkości to przepisy, "
            "które nigdy nie weszły w życie."
        ),
    },
    {
        "uuid": TRAINING_DRAFT_UUID,
        "title": "Szkolenie po 12 punktach: 500 zł, godzina i płyta poślizgowa",
        "excerpt": (
            "Rozporządzenie z 19 sierpnia 2026 r. ustaliło program i cenę "
            "szkolenia dla kierowcy w okresie próbnym. Prowadzi je ośrodek "
            "doskonalenia techniki jazdy, a tych jest w Polsce niewiele."
        ),
        "content": TRAINING_CONTENT,
        "summary_for_learners": (
            "Po przekroczeniu 12 punktów w okresie próbnym masz 12 miesięcy na "
            "godzinne szkolenie na płycie poślizgowej za 500 zł. Nie odbędziesz "
            "go w szkole jazdy ani w WORD, tylko w ośrodku doskonalenia techniki "
            "jazdy."
        ),
    },
]


def create_drafts(apps, schema_editor):
    DriverZonePost = apps.get_model("driver_zone", "DriverZonePost")
    DriverZoneTag = apps.get_model("driver_zone", "DriverZoneTag")

    # The tag dictionary is seeded with the demo data, so a clean database has
    # none of it. get_or_create keeps this migration working on both.
    tag, _ = DriverZoneTag.objects.get_or_create(
        slug=TAG_SLUG,
        defaults={"label": TAG_LABEL},
    )

    for draft in DRAFTS:
        post, _ = DriverZonePost.objects.update_or_create(
            uuid=draft["uuid"],
            defaults={
                "kind": "LEGAL_UPDATE",
                "status": "PENDING",
                "title": draft["title"],
                "excerpt": draft["excerpt"],
                "content": draft["content"],
                "author_name": AUTHOR_NAME,
                "source_label": "Dz.U. 2025 poz. 1676, Dz.U. 2026 poz. 1118",
                "source_url": "https://dziennikustaw.gov.pl/D2025000167601.pdf",
                "legal_scope": "NATIONAL",
                "legal_impact_level": "IMPORTANT_FOR_LEARNERS",
                "effective_from": "2026-09-04",
                "summary_for_learners": draft["summary_for_learners"],
            },
        )
        post.tags.add(tag)


def remove_drafts(apps, schema_editor):
    DriverZonePost = apps.get_model("driver_zone", "DriverZonePost")
    DriverZonePost.objects.filter(uuid__in=[draft["uuid"] for draft in DRAFTS]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0041_remove_material_pricing"),
    ]

    operations = [
        migrations.RunPython(create_drafts, remove_drafts),
    ]
