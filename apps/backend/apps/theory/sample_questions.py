"""Sample theory questions, written for this repository.

The official catalog is not redistributed here, so a fresh clone gets this set instead: two full
exams of the state blueprint, enough for the demo seed, practice and mock exams. The questions are
original and are not a study aid.
"""

from __future__ import annotations

from apps.theory.importers.constants import YES_NO_OPTIONS
from apps.theory.importers.dtos import ImportedTheoryQuestion
from apps.theory.models import AnswerKey, QuestionCategory, QuestionScope

SAMPLE_LICENSE_CATEGORIES = ["B"]
# Kept on the release so the attribution can tell this set from the ministry's catalog.
SAMPLE_CATALOG_SOURCE = "sample-questions"

_SIGNS = QuestionCategory.ROAD_SIGNS_AND_SIGNALS
_PRIORITY = QuestionCategory.RIGHT_OF_WAY
_SPEED = QuestionCategory.SPEED_AND_DISTANCE
_MANOEUVRES = QuestionCategory.TRAFFIC_MANOEUVRES
_DUTIES = QuestionCategory.DRIVER_OBLIGATIONS
_RULES = QuestionCategory.ROAD_RULES
_TECHNIQUE = QuestionCategory.DRIVING_TECHNIQUE
_VEHICLE = QuestionCategory.VEHICLE_MAINTENANCE
_FIRST_AID = QuestionCategory.ACCIDENT_AND_FIRST_AID

# points, category, text, whether the answer is "Tak"
_BASIC: tuple[tuple[int, str, str, bool], ...] = (
    (3, _SIGNS, "Czy czerwone światło sygnalizatora zabrania wjazdu za ten sygnalizator?", True),
    (3, _SIGNS, "Czy znak „Stop” każe się zatrzymać także wtedy, gdy nic nie nadjeżdża?", True),
    (3, _RULES, "Czy wolno Ci ominąć opuszczone półzapory na przejeździe kolejowym?", False),
    (3, _RULES, "Czy musisz zatrzymać się przed przejazdem, gdy zapory się opuszczają?", True),
    (3, _PRIORITY, "Czy na skrzyżowaniu równorzędnym ustępujesz pojazdowi z prawej strony?", True),
    (3, _PRIORITY, "Czy pieszy wchodzący na przejście ma pierwszeństwo przed Tobą?", True),
    (3, _PRIORITY, "Czy zmieniając pas, ustępujesz pojazdom, które już nim jadą?", True),
    (3, _PRIORITY, "Czy musisz ułatwić przejazd pojazdowi uprzywilejowanemu?", True),
    (3, _MANOEUVRES, "Czy wolno Ci zawrócić na autostradzie?", False),
    (3, _MANOEUVRES, "Czy wolno Ci cofać na autostradzie?", False),
    (
        3,
        _MANOEUVRES,
        "Czy wolno wyprzedzać na przejściu dla pieszych, na którym nikt nie kieruje ruchem?",
        False,
    ),
    (
        3,
        _MANOEUVRES,
        "Czy wolno Ci omijać pojazd, który zatrzymał się, żeby przepuścić pieszego?",
        False,
    ),
    (
        3,
        _MANOEUVRES,
        "Czy przy podwójnej linii ciągłej wolno wyprzedzać, przejeżdżając przez tę linię?",
        False,
    ),
    (
        3,
        _RULES,
        "Czy na zielonym świetle wjeżdżasz na skrzyżowanie, za którym nie ma już miejsca?",
        False,
    ),
    (3, _RULES, "Czy przy przejściu dla pieszych zachowujesz szczególną ostrożność?", True),
    (
        3,
        _RULES,
        "Czy wolno przejechać obok tramwaju, do którego pasażerowie wsiadają wprost z jezdni?",
        False,
    ),
    (3, _DUTIES, "Czy podczas jazdy wolno Ci rozmawiać, trzymając telefon w ręku?", False),
    (3, _DUTIES, "Czy wolno Ci prowadzić po alkoholu, jeśli czujesz się dobrze?", False),
    (3, _DUTIES, "Czy pasażerowie z tyłu mają obowiązek zapiąć pasy bezpieczeństwa?", True),
    (3, _FIRST_AID, "Czy uczestnik wypadku ma obowiązek pomóc jego ofiarom?", True),
    (2, _SPEED, "Czy w obszarze zabudowanym limit 50 km/h obowiązuje także w nocy?", True),
    (2, _SPEED, "Czy samochodem osobowym wolno jechać autostradą 140 km/h?", True),
    (2, _TECHNIQUE, "Czy mokra nawierzchnia wydłuża drogę hamowania?", True),
    (2, _RULES, "Czy w strefie zamieszkania pieszy może iść całą szerokością drogi?", True),
    (2, _RULES, "Czy wolno zatrzymać się 5 metrów przed przejściem dla pieszych?", False),
    (
        2,
        _RULES,
        "Czy w obszarze zabudowanym wolno używać klaksonu, żeby kogoś pospieszyć?",
        False,
    ),
    (2, _DUTIES, "Czy bez świateł do jazdy dziennej włączasz w dzień światła mijania?", True),
    (2, _DUTIES, "Czy światła drogowe mogą zostać włączone, gdy ktoś jedzie z przeciwka?", False),
    (2, _DUTIES, "Czy dziecko o wzroście 120 cm przewozisz co do zasady w foteliku?", True),
    (2, _FIRST_AID, "Czy na autostradzie trójkąt ustawiasz 100 metrów za pojazdem?", True),
    (2, _FIRST_AID, "Czy 112 to numer, pod którym wezwiesz pomoc po wypadku?", True),
    (2, _MANOEUVRES, "Czy przed zmianą kierunku jazdy musisz ją zasygnalizować?", True),
    (1, _VEHICLE, "Czy zużyte wycieraczki mogą pogorszyć widoczność?", True),
    (1, _VEHICLE, "Czy zbyt niskie ciśnienie przyspiesza zużycie opon?", True),
    (1, _VEHICLE, "Czy z zapaloną czerwoną kontrolką ciśnienia oleju wolno jechać dalej?", False),
    (1, _VEHICLE, "Czy zabrudzone reflektory słabiej oświetlają drogę?", True),
    (1, _VEHICLE, "Czy przy wyłączonym silniku kierownica obraca się tak samo lekko?", False),
    (1, _VEHICLE, "Czy opona z bieżnikiem 1 mm nadaje się do jazdy?", False),
    (1, _TECHNIQUE, "Czy lusterka ustawiasz przed ruszeniem?", True),
    (1, _TECHNIQUE, "Czy zagłówek powinien sięgać wysokości głowy?", True),
)

# points, category, text, options A, B and C, the correct key
_SPECIALIST: tuple[tuple[int, str, str, tuple[str, str, str], str], ...] = (
    (
        3,
        _SPEED,
        "Jaka prędkość jest dozwolona dla samochodu osobowego na dwujezdniowej ekspresówce?",
        ("100 km/h", "120 km/h", "140 km/h"),
        AnswerKey.B,
    ),
    (
        3,
        _SPEED,
        "Jaka prędkość jest dozwolona na zwykłej drodze jednojezdniowej za miastem?",
        ("90 km/h", "100 km/h", "110 km/h"),
        AnswerKey.A,
    ),
    (
        3,
        _SPEED,
        "Z jaką największą prędkością jedziesz w strefie zamieszkania?",
        ("20 km/h", "30 km/h", "40 km/h"),
        AnswerKey.A,
    ),
    (
        3,
        _SPEED,
        "Jedziesz autostradą 100 km/h. Jaki najmniejszy odstęp zachowujesz?",
        ("25 metrów", "50 metrów", "100 metrów"),
        AnswerKey.B,
    ),
    (
        3,
        _MANOEUVRES,
        "Jaki najmniejszy odstęp zachowujesz, wyprzedzając rowerzystę?",
        ("0,5 metra", "1 metr", "3 metry"),
        AnswerKey.B,
    ),
    (
        3,
        _PRIORITY,
        "Stoisz w korku na autostradzie o dwóch pasach. Jak robisz miejsce dla karetki?",
        (
            "Lewy pas zjeżdża w lewo, a prawy w prawo",
            "Wszyscy zjeżdżają w prawo",
            "Nikt nie zmienia pozycji",
        ),
        AnswerKey.A,
    ),
    (
        3,
        _SIGNS,
        "Co oznacza żółte migające światło na sygnalizatorze?",
        (
            "Zakaz wjazdu na skrzyżowanie",
            "Pierwszeństwo na skrzyżowaniu",
            "Ostrzeżenie, zachowaj szczególną ostrożność",
        ),
        AnswerKey.C,
    ),
    (
        3,
        _SIGNS,
        "Policjant kierujący ruchem stoi do Ciebie bokiem, z ramionami w bok. Co robisz?",
        ("Zatrzymujesz się", "Możesz jechać", "Zawracasz"),
        AnswerKey.B,
    ),
    (
        3,
        _FIRST_AID,
        "Jesteś pierwszy na miejscu wypadku. Od czego zaczynasz?",
        (
            "Od zabezpieczenia miejsca i własnego bezpieczeństwa",
            "Od przeniesienia rannych na pobocze",
            "Od zrobienia zdjęć",
        ),
        AnswerKey.A,
    ),
    (
        3,
        _FIRST_AID,
        "W jakim rytmie prowadzisz resuscytację osoby dorosłej?",
        (
            "15 uciśnięć i 2 oddechy",
            "5 uciśnięć i 1 oddech",
            "30 uciśnięć i 2 oddechy",
        ),
        AnswerKey.C,
    ),
    (
        3,
        _TECHNIQUE,
        "Auto traci przyczepność na głębokiej kałuży. Co robisz?",
        (
            "Mocno hamujesz",
            "Zdejmujesz nogę z gazu i trzymasz kierownicę prosto",
            "Gwałtownie skręcasz",
        ),
        AnswerKey.B,
    ),
    (
        3,
        _DUTIES,
        "Od jakiego stężenia alkoholu we krwi zaczyna się stan po użyciu alkoholu?",
        ("0,2 promila", "0,5 promila", "0,8 promila"),
        AnswerKey.A,
    ),
    (
        2,
        _VEHICLE,
        "Jaka jest najmniejsza dopuszczalna głębokość bieżnika opony?",
        ("1 mm", "1,6 mm", "4 mm"),
        AnswerKey.B,
    ),
    (
        2,
        _RULES,
        "W jakiej odległości od skrzyżowania nie wolno się zatrzymywać?",
        ("Mniejszej niż 5 metrów", "Mniejszej niż 10 metrów", "Mniejszej niż 20 metrów"),
        AnswerKey.B,
    ),
    (
        2,
        _DUTIES,
        "Przy jakiej widoczności wolno włączyć tylne światła przeciwmgłowe?",
        ("Mniejszej niż 50 metrów", "Mniejszej niż 100 metrów", "Mniejszej niż 200 metrów"),
        AnswerKey.A,
    ),
    (
        2,
        _SPEED,
        "Z jaką największą prędkością holujesz pojazd w obszarze zabudowanym?",
        ("30 km/h", "50 km/h", "60 km/h"),
        AnswerKey.A,
    ),
    (
        2,
        _PRIORITY,
        "Wyjeżdżasz ze strefy zamieszkania. Komu ustępujesz pierwszeństwa?",
        ("Nikomu", "Tylko pojazdom z prawej strony", "Wszystkim uczestnikom ruchu"),
        AnswerKey.C,
    ),
    (
        2,
        _TECHNIQUE,
        "Dlaczego na długim zjeździe hamujesz silnikiem?",
        (
            "Żeby nie przegrzać hamulców",
            "Żeby naładować akumulator",
            "Żeby rozgrzać opony",
        ),
        AnswerKey.A,
    ),
    (
        2,
        _TECHNIQUE,
        "Do czego przydaje się hamulec postojowy przy ruszaniu pod górę?",
        (
            "Zwiększa moc silnika",
            "Zapobiega stoczeniu się pojazdu",
            "Skraca drogę hamowania",
        ),
        AnswerKey.B,
    ),
    (
        2,
        _VEHICLE,
        "Co robi układ ABS?",
        (
            "Zapobiega blokowaniu kół przy hamowaniu",
            "Utrzymuje stałą prędkość",
            "Ogrzewa tarcze hamulcowe",
        ),
        AnswerKey.A,
    ),
    (
        1,
        _VEHICLE,
        "Do czego służy płyn chłodniczy?",
        (
            "Smaruje skrzynię biegów",
            "Czyści szyby",
            "Odprowadza ciepło z silnika",
        ),
        AnswerKey.C,
    ),
    (
        1,
        _VEHICLE,
        "O czym informuje kontrolka akumulatora świecąca podczas jazdy?",
        (
            "O problemie z ładowaniem",
            "O niskim poziomie paliwa",
            "O otwartych drzwiach",
        ),
        AnswerKey.A,
    ),
    (
        1,
        _VEHICLE,
        "Gdzie sprawdzisz zalecane ciśnienie w oponach?",
        (
            "W dowodzie rejestracyjnym",
            "W instrukcji pojazdu lub na naklejce w drzwiach",
            "Na tablicy rejestracyjnej",
        ),
        AnswerKey.B,
    ),
    (
        1,
        _TECHNIQUE,
        "Co pomaga zużywać mniej paliwa?",
        (
            "Wcześniejsza zmiana biegu na wyższy",
            "Jazda na wysokich obrotach",
            "Gwałtowne przyspieszanie",
        ),
        AnswerKey.A,
    ),
)


def _build(external_id: str, scope: str, points: int, category: str, **content):
    return ImportedTheoryQuestion(
        external_id=external_id,
        scope=scope,
        points=points,
        category=category,
        license_categories=list(SAMPLE_LICENSE_CATEGORIES),
        media_type="",
        media_url="",
        media_mime_type="",
        media_title="",
        media_alt="",
        **content,
    )


def build_sample_theory_questions() -> list[ImportedTheoryQuestion]:
    basic = [
        _build(
            f"sample-basic-{number:03d}",
            QuestionScope.BASIC,
            points,
            category,
            text=text,
            correct_answer=AnswerKey.YES if is_true else AnswerKey.NO,
            options=[dict(option) for option in YES_NO_OPTIONS],
        )
        for number, (points, category, text, is_true) in enumerate(_BASIC, start=1)
    ]
    specialist = [
        _build(
            f"sample-specialist-{number:03d}",
            QuestionScope.SPECIALIST,
            points,
            category,
            text=text,
            correct_answer=correct_answer,
            options=[
                {"key": key, "label": label, "order": order}
                for order, (key, label) in enumerate(
                    zip((AnswerKey.A, AnswerKey.B, AnswerKey.C), labels, strict=True)
                )
            ],
        )
        for number, (points, category, text, labels, correct_answer) in enumerate(
            _SPECIALIST, start=1
        )
    ]
    return basic + specialist
