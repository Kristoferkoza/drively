from apps.theory.models import AnswerKey, QuestionCategory, QuestionScope

YES_NO_OPTIONS = [
    {"key": AnswerKey.YES, "label": "Tak", "order": 0},
    {"key": AnswerKey.NO, "label": "Nie", "order": 1},
]


def specialist_options(a: str, b: str, c: str):
    return [
        {"key": AnswerKey.A, "label": a, "order": 0},
        {"key": AnswerKey.B, "label": b, "order": 1},
        {"key": AnswerKey.C, "label": c, "order": 2},
    ]


def infer_question_category(external_id: str) -> str:
    vehicle_keywords = (
        "tyre",
        "engine-oil",
        "oil-warning",
        "clean-plates",
        "wipers",
        "clean-lights",
        "fluid-check",
    )
    first_aid_keywords = (
        "first-aid",
        "emergency-vehicle",
        "alcohol",
        "seatbelts",
        "child",
        "school-bus",
    )
    technique_keywords = (
        "mirror",
        "following-distance",
        "roundabout",
        "braking-distance",
        "aquaplaning",
        "engine-braking",
        "abs",
        "blind-spot",
        "fatigue",
        "eco-driving",
        "skid",
        "trailer",
        "night-driving",
        "route-planning",
        "calm-driving",
        "fuel-economy",
    )

    if any(keyword in external_id for keyword in vehicle_keywords):
        return QuestionCategory.VEHICLE_MAINTENANCE
    if any(keyword in external_id for keyword in first_aid_keywords):
        return QuestionCategory.ACCIDENT_AND_FIRST_AID
    if any(keyword in external_id for keyword in technique_keywords):
        return QuestionCategory.DRIVING_TECHNIQUE
    return QuestionCategory.ROAD_RULES


def enrich_question_categories() -> None:
    for question in QUESTIONS:
        question.setdefault("category", infer_question_category(question["external_id"]))
        question.setdefault("topic", "")


QUESTIONS = [
    # Basic, 3 points.
    {
        "external_id": "basic-3-pedestrian-crossing-approach",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy zbliżając się do przejścia dla pieszych masz obowiązek zachować szczególną ostrożność?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-red-traffic-light",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy wolno Ci wjechać za sygnalizator, jeżeli nadawany jest sygnał czerwony?",
        "correct_answer": AnswerKey.NO,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-emergency-vehicle",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy masz obowiązek ułatwić przejazd pojazdowi uprzywilejowanemu wysyłającemu sygnały świetlne i dźwiękowe?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-rail-crossing",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy przy czerwonym sygnale na przejeździe kolejowym wolno kontynuować jazdę?",
        "correct_answer": AnswerKey.NO,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-alcohol-driving",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy po spożyciu alkoholu możesz prowadzić pojazd mechaniczny?",
        "correct_answer": AnswerKey.NO,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-seatbelts",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy kierujący i pasażerowie powinni korzystać z pasów bezpieczeństwa, jeśli pojazd jest w nie wyposażony?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-speed-limit",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy przekroczenie dopuszczalnej prędkości zwiększa ryzyko wypadku?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-stop-sign",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy znak STOP nakazuje zatrzymanie pojazdu przed wjazdem na skrzyżowanie?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-phone-driving",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy trzymanie telefonu w ręku podczas jazdy może odwrócić uwagę kierującego?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-school-bus",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy w pobliżu autobusu szkolnego należy zachować zwiększoną ostrożność?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-fog-lights",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy tylne światła przeciwmgłowe wolno włączać tylko w warunkach znacznie ograniczonej widoczności?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-3-cyclist-overtake",
        "scope": QuestionScope.BASIC,
        "points": 3,
        "text": "Czy podczas wyprzedzania rowerzysty należy zachować bezpieczny odstęp boczny?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    # Basic, 2 points.
    {
        "external_id": "basic-2-low-beam-day",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy w Polsce kierujący pojazdem powinien używać świateł mijania również w dzień przez cały rok?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-2-mirror-check",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy przed zmianą pasa ruchu należy upewnić się, że manewr nie spowoduje zagrożenia?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-2-tyre-pressure",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy zbyt niskie ciśnienie w oponach może pogorszyć prowadzenie pojazdu?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-2-engine-oil",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy zignorowanie czerwonej kontrolki ciśnienia oleju może doprowadzić do uszkodzenia silnika?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-2-following-distance",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy zachowanie zbyt małego odstępu od poprzedzającego pojazdu skraca czas reakcji?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-2-child-seat",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy dziecko powinno być przewożone w urządzeniu przytrzymującym odpowiednim do jego wzrostu i masy?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-2-bus-lane",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy pas oznaczony jako BUS jest co do zasady przeznaczony dla autobusów i innych wskazanych pojazdów?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-2-hazard-lights",
        "scope": QuestionScope.BASIC,
        "points": 2,
        "text": "Czy światła awaryjne służą do ostrzegania innych uczestników ruchu o zagrożeniu lub postoju awaryjnym?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    # Basic, 1 point.
    {
        "external_id": "basic-1-clean-plates",
        "scope": QuestionScope.BASIC,
        "points": 1,
        "text": "Czy tablice rejestracyjne powinny być czytelne?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-1-fuel-economy",
        "scope": QuestionScope.BASIC,
        "points": 1,
        "text": "Czy płynna jazda może zmniejszyć zużycie paliwa?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-1-first-aid",
        "scope": QuestionScope.BASIC,
        "points": 1,
        "text": "Czy znajomość zasad pierwszej pomocy może pomóc ofiarom wypadku?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-1-wipers",
        "scope": QuestionScope.BASIC,
        "points": 1,
        "text": "Czy sprawne wycieraczki poprawiają widoczność podczas opadów?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    {
        "external_id": "basic-1-calm-driving",
        "scope": QuestionScope.BASIC,
        "points": 1,
        "text": "Czy spokojny styl jazdy sprzyja bezpieczeństwu?",
        "correct_answer": AnswerKey.YES,
        "options": YES_NO_OPTIONS,
    },
    # Specialist, 3 points.
    {
        "external_id": "specialist-3-roundabout-exit",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Jak należy zasygnalizować zamiar opuszczenia ronda?",
        "correct_answer": AnswerKey.A,
        "options": specialist_options(
            "Prawym kierunkowskazem przed zjazdem",
            "Lewym kierunkowskazem przez cały przejazd",
            "Nie trzeba sygnalizować",
        ),
    },
    {
        "external_id": "specialist-3-braking-distance",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Co dzieje się z drogą hamowania na mokrej nawierzchni?",
        "correct_answer": AnswerKey.B,
        "options": specialist_options(
            "Zawsze się skraca", "Zwykle się wydłuża", "Nie zależy od nawierzchni"
        ),
    },
    {
        "external_id": "specialist-3-aquaplaning",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Jak należy zareagować przy podejrzeniu aquaplaningu?",
        "correct_answer": AnswerKey.A,
        "options": specialist_options(
            "Unikać gwałtownych ruchów i stopniowo zmniejszać prędkość",
            "Gwałtownie hamować",
            "Szybko skręcić kierownicą",
        ),
    },
    {
        "external_id": "specialist-3-engine-braking",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Kiedy hamowanie silnikiem może być szczególnie przydatne?",
        "correct_answer": AnswerKey.C,
        "options": specialist_options(
            "Tylko podczas postoju",
            "Wyłącznie na autostradzie",
            "Podczas długiego zjazdu ze wzniesienia",
        ),
    },
    {
        "external_id": "specialist-3-abs",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Do czego służy układ ABS?",
        "correct_answer": AnswerKey.A,
        "options": specialist_options(
            "Pomaga zachować sterowność podczas hamowania",
            "Zwiększa moc silnika",
            "Automatycznie parkuje pojazd",
        ),
    },
    {
        "external_id": "specialist-3-blind-spot",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Co należy zrobić przed zmianą pasa ruchu?",
        "correct_answer": AnswerKey.B,
        "options": specialist_options(
            "Sprawdzić tylko prędkościomierz",
            "Sprawdzić lusterka i martwe pole",
            "Zawsze zatrzymać pojazd",
        ),
    },
    {
        "external_id": "specialist-3-fatigue",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Co najlepiej ogranicza ryzyko zaśnięcia podczas długiej jazdy?",
        "correct_answer": AnswerKey.A,
        "options": specialist_options(
            "Regularne przerwy i odpoczynek",
            "Głośniejsza muzyka bez odpoczynku",
            "Jazda szybciej niż zwykle",
        ),
    },
    {
        "external_id": "specialist-3-child-transport",
        "scope": QuestionScope.SPECIALIST,
        "points": 3,
        "text": "Jak dobrać fotelik dziecięcy?",
        "correct_answer": AnswerKey.C,
        "options": specialist_options(
            "Tylko do koloru tapicerki",
            "Wyłącznie do marki auta",
            "Do wzrostu, masy i wieku dziecka",
        ),
    },
    # Specialist, 2 points.
    {
        "external_id": "specialist-2-eco-driving",
        "scope": QuestionScope.SPECIALIST,
        "points": 2,
        "text": "Które zachowanie sprzyja ekonomicznej jeździe?",
        "correct_answer": AnswerKey.A,
        "options": specialist_options(
            "Płynne przyspieszanie i przewidywanie sytuacji",
            "Gwałtowne przyspieszanie i hamowanie",
            "Utrzymywanie zbyt niskiego ciśnienia w oponach",
        ),
    },
    {
        "external_id": "specialist-2-oil-warning",
        "scope": QuestionScope.SPECIALIST,
        "points": 2,
        "text": "Co zrobić po zapaleniu czerwonej kontrolki ciśnienia oleju?",
        "correct_answer": AnswerKey.B,
        "options": specialist_options(
            "Kontynuować jazdę do końca dnia",
            "Zatrzymać pojazd w bezpiecznym miejscu i sprawdzić przyczynę",
            "Zwiększyć prędkość obrotową silnika",
        ),
    },
    {
        "external_id": "specialist-2-skid",
        "scope": QuestionScope.SPECIALIST,
        "points": 2,
        "text": "Co pomaga uniknąć poślizgu?",
        "correct_answer": AnswerKey.A,
        "options": specialist_options(
            "Dostosowanie prędkości do warunków", "Gwałtowne manewry", "Jazda na zużytych oponach"
        ),
    },
    {
        "external_id": "specialist-2-trailer",
        "scope": QuestionScope.SPECIALIST,
        "points": 2,
        "text": "Jak jazda z przyczepą wpływa na manewrowanie?",
        "correct_answer": AnswerKey.C,
        "options": specialist_options(
            "Nie zmienia zachowania pojazdu",
            "Zawsze skraca drogę hamowania",
            "Wymaga większej ostrożności i miejsca",
        ),
    },
    {
        "external_id": "specialist-2-night-driving",
        "scope": QuestionScope.SPECIALIST,
        "points": 2,
        "text": "Co jest szczególnie ważne podczas jazdy nocą?",
        "correct_answer": AnswerKey.B,
        "options": specialist_options(
            "Jazda wyłącznie na światłach pozycyjnych",
            "Dostosowanie prędkości do ograniczonej widoczności",
            "Wyłączenie oświetlenia tablicy",
        ),
    },
    # Specialist, 1 point.
    {
        "external_id": "specialist-1-clean-lights",
        "scope": QuestionScope.SPECIALIST,
        "points": 1,
        "text": "Dlaczego warto utrzymywać światła w czystości?",
        "correct_answer": AnswerKey.A,
        "options": specialist_options(
            "Dla lepszej widoczności i widzialności pojazdu",
            "Aby zwiększyć hałas silnika",
            "Aby zmniejszyć skuteczność hamowania",
        ),
    },
    {
        "external_id": "specialist-1-route-planning",
        "scope": QuestionScope.SPECIALIST,
        "points": 1,
        "text": "Co może pomóc w bezpiecznej dłuższej podróży?",
        "correct_answer": AnswerKey.B,
        "options": specialist_options(
            "Brak przerw", "Zaplanowanie trasy i odpoczynku", "Ignorowanie prognozy pogody"
        ),
    },
    {
        "external_id": "specialist-1-fluid-check",
        "scope": QuestionScope.SPECIALIST,
        "points": 1,
        "text": "Co warto sprawdzić przed dłuższą podróżą?",
        "correct_answer": AnswerKey.C,
        "options": specialist_options(
            "Tylko kolor lakieru",
            "Wyłącznie muzykę w radiu",
            "Poziomy podstawowych płynów eksploatacyjnych",
        ),
    },
]


enrich_question_categories()
