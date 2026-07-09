from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneCommercialLabel,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
)


def build_exam_preparation_material_posts(
    *,
    material_author,
    now,
):
    return [
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Parkowanie równoległe bez zgadywania toru jazdy",
            "material_type": DriverZoneMaterialType.VIDEO,
            "learning_category": DriverZoneLearningCategory.PARKING,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREEMIUM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 35,
            "learning_goal": (
                "Kursant potrafi podzielić parkowanie równoległe na punkty obserwacyjne i unikać korekt wykonywanych na ślepo."
            ),
            "practice_tasks": (
                "Na placu lub spokojnej ulicy przećwicz trzy powtórzenia z nazwaniem punktów obserwacyjnych przed każdym ruchem kierownicą."
            ),
            "recommended_after_problem": "Nieudane parkowanie równoległe, za późne skręcanie albo brak kontroli toru jazdy.",
            "price_amount": "29.00",
            "purchase_url": "https://example.com/materialy/parkowanie-rownolegle/premium",
            "commercial_label": DriverZoneCommercialLabel.PARTNER_MATERIAL,
            "is_drively_intermediated": True,
            "is_premium_included": True,
            "author_school_name": "OSK Demo Partner",
            "author_verification_status": DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER,
            "excerpt": (
                "Krótki poradnik pokazujący punkty obserwacyjne i typowe błędy przy "
                "parkowaniu równoległym."
            ),
            "content": (
                "Ten wpis pokazuje materiał skoncentrowany na jednym problemie. "
                "W przyszłości podobne materiały mogą być polecane po słabszych "
                "wynikach z konkretnego obszaru nauki albo po niezdanym egzaminie."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/parkowanie-rownolegle",
            "license_category": "B",
            "tags": ["parkowanie", "material-wideo", "manewry"],
            "published_at": now - timedelta(days=5, hours=8),
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Ronda na egzaminie praktycznym",
            "content_freshness_status": DriverZoneContentFreshnessStatus.NEEDS_REVIEW,
            "content_freshness_note": "Warto zweryfikować przykłady rond po aktualizacji lokalnych tras egzaminacyjnych.",
            "content_last_reviewed_at": now - timedelta(days=30),
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.ROUNDABOUTS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 28,
            "learning_goal": (
                "Kursant rozpoznaje typowe układy rond i wie, kiedy obserwować znaki, pasy oraz zachowanie innych kierowców."
            ),
            "practice_tasks": (
                "Po obejrzeniu materiału wybierz dwa ronda z miasta egzaminacyjnego i opisz właściwy tor jazdy oraz moment sygnalizacji zjazdu."
            ),
            "recommended_after_problem": "Błędy na rondach, zły pas ruchu albo niepewność przy kierunkowskazach.",
            "excerpt": (
                "Omówienie najczęstszych sytuacji na rondach: pasy, kierunkowskazy, "
                "obserwacja i wybór właściwego zjazdu."
            ),
            "content": (
                "Materiał pokazuje, jak Strefa kierowcy może grupować treści według "
                "konkretnych problemów egzaminacyjnych. Tagi nie powielają kategorii "
                "prawa jazdy, bo kategoria jest oddzielnym filtrem."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/ronda-na-egzaminie",
            "license_category": "B",
            "tags": ["ronda", "egzamin-praktyczny", "trasy-egzaminacyjne"],
            "published_at": now - timedelta(days=7, hours=2),
            "rating_average": "4.40",
            "rating_count": 12,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Jak opanować stres przed egzaminem",
            "material_type": DriverZoneMaterialType.EXERCISES,
            "learning_category": DriverZoneLearningCategory.EXAM_STRESS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 16,
            "learning_goal": (
                "Kursant ma prosty plan ostatnich dni przed egzaminem i potrafi ograniczyć chaos organizacyjny."
            ),
            "practice_tasks": (
                "Ułóż własną checklistę dnia egzaminu i zaplanuj godzinę wyjścia z domu z zapasem czasu."
            ),
            "recommended_after_problem": "Silny stres egzaminacyjny, chaos w dniu egzaminu albo trudność z odpoczynkiem przed terminem.",
            "excerpt": (
                "Prosty zestaw ćwiczeń i zasad organizacyjnych na ostatnie dni przed "
                "egzaminem państwowym."
            ),
            "content": (
                "Materiał nie zastępuje pracy z instruktorem, ale porządkuje rytuały "
                "przedegzaminacyjne: sen, dojazd, dokumenty, powtórkę manewrów i "
                "rozmowę o najczęstszych błędach."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/stres-przed-egzaminem",
            "license_category": "B",
            "tags": ["stres", "egzamin-praktyczny", "checklista"],
            "published_at": now - timedelta(days=9, hours=3),
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Checklist przed egzaminem teoretycznym",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.THEORY_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 12,
            "learning_goal": (
                "Kursant wie, co sprawdzić przed wejściem na egzamin teoretyczny i jak rozplanować krótką powtórkę."
            ),
            "practice_tasks": (
                "Sprawdź dokument tożsamości, godzinę egzaminu, zasady logowania na stanowisku i trzy działy teorii, które najczęściej mylisz."
            ),
            "recommended_after_problem": "Niepewność przed teorią, brak planu powtórki albo pomyłki w pytaniach z pierwszeństwa.",
            "excerpt": (
                "Krótka lista rzeczy do sprawdzenia przed teorią: dokument, "
                "czas, zasady egzaminu i ostatnia powtórka tematów ryzykownych."
            ),
            "content": (
                "Checklist pomaga kursantowi ograniczyć chaos przed egzaminem "
                "teoretycznym. Zawiera kroki organizacyjne, krótką powtórkę "
                "najważniejszych zasad i wskazówki, czego nie zostawiać na ostatnią chwilę."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/checklist-egzamin-teoretyczny",
            "license_category": "B",
            "tags": ["egzamin", "egzamin-teoretyczny", "checklista"],
            "published_at": now - timedelta(days=4, hours=6),
            "rating_average": "4.70",
            "rating_count": 24,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Checklist przed egzaminem praktycznym",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.PRACTICAL_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 14,
            "learning_goal": (
                "Kursant ma uporządkowaną listę dokumentów, zasad dojazdu i tematów do powtórzenia z instruktorem przed praktyką."
            ),
            "practice_tasks": (
                "Dzień przed egzaminem przygotuj dokument, okulary lub soczewki, potwierdź godzinę i zapisz trzy manewry do krótkiej powtórki."
            ),
            "recommended_after_problem": "Stres organizacyjny, brak dokumentów albo niepewność co zabrać na egzamin praktyczny.",
            "excerpt": (
                "Praktyczna lista kontrolna przed jazdą egzaminacyjną: dokumenty, "
                "dojazd, okulary, przygotowanie auta i krótka powtórka manewrów."
            ),
            "content": (
                "Materiał porządkuje ostatnie przygotowania do egzaminu praktycznego. "
                "Może być używany przez kursanta samodzielnie albo jako punkt rozmowy "
                "z instruktorem podczas jazdy kontrolnej."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/checklist-egzamin-praktyczny",
            "license_category": "B",
            "tags": ["egzamin", "egzamin-praktyczny", "checklista"],
            "published_at": now - timedelta(days=4, hours=3),
            "rating_average": "4.80",
            "rating_count": 31,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Najczęstsze błędy na egzaminie praktycznym",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.PRACTICAL_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 26,
            "learning_goal": (
                "Kursant rozpoznaje najczęstsze błędy egzaminacyjne i wie, które sytuacje omówić z instruktorem na jeździe kontrolnej."
            ),
            "practice_tasks": (
                "Wybierz dwa błędy z listy i poproś instruktora o celowe przećwiczenie ich w ruchu miejskim lub na placu."
            ),
            "recommended_after_problem": "Niezdany egzamin praktyczny, błąd na rondzie, wymuszenie pierwszeństwa albo zbyt późna obserwacja.",
            "excerpt": (
                "Baza typowych problemów: pierwszeństwo, obserwacja, ronda, "
                "parkowanie, przygotowanie do jazdy i tor jazdy."
            ),
            "content": (
                "Materiał jest punktem startowym do rozmowy po niezdanym egzaminie "
                "albo przed jazdą kontrolną. Każdy błąd opisuje objaw, możliwą "
                "przyczynę i praktyczny sposób przećwiczenia z instruktorem."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/najczestsze-bledy-egzaminacyjne",
            "license_category": "B",
            "tags": ["bledy-egzaminacyjne", "egzamin-praktyczny", "stres"],
            "published_at": now - timedelta(days=6, hours=5),
            "rating_average": "4.50",
            "rating_count": 17,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Plan ostatniego tygodnia przed egzaminem",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.EXAM_STRESS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Kursant potrafi rozłożyć powtórkę teorii, jazdę kontrolną, sen i formalności w ostatnim tygodniu przed terminem."
            ),
            "practice_tasks": (
                "Wpisz w kalendarzu dzień powtórki teorii, jazdę kontrolną, przygotowanie dokumentów i godzinę spokojnego dojazdu."
            ),
            "recommended_after_problem": "Chaos w ostatnich dniach, zbyt dużo powtórek naraz albo brak czasu na odpoczynek przed egzaminem.",
            "excerpt": (
                "Gotowy harmonogram na siedem dni przed egzaminem: teoria, "
                "jazda kontrolna, dokumenty, sen i spokojny dojazd."
            ),
            "content": (
                "Plan nie zastępuje indywidualnych zaleceń instruktora, ale pomaga "
                "rozłożyć przygotowanie na kilka mniejszych kroków. Dzięki temu "
                "ostatnie dni nie są tylko nerwową powtórką wszystkiego naraz."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/ostatni-tydzien-przed-egzaminem",
            "license_category": "B",
            "tags": ["plan-nauki", "egzamin", "checklista"],
            "published_at": now - timedelta(days=8, hours=7),
            "rating_average": "4.30",
            "rating_count": 9,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Plan jazd przed egzaminem: jak wybrać tematy powtórki",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.PRACTICAL_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Kursant potrafi wybrać tematy ostatnich jazd na podstawie konkretnych ryzyk egzaminacyjnych."
            ),
            "practice_tasks": (
                "Wybierz dwa tematy w narzędziu planu jazd i wyślij instruktorowi listę pytań przed najbliższą lekcją."
            ),
            "recommended_after_problem": "Chaos w ostatnich jazdach przed egzaminem albo brak priorytetów do powtórki.",
            "excerpt": (
                "Checklista do ostatnich jazd: parkowanie, ronda, obserwacja, "
                "stres i pytania, które warto omówić z instruktorem."
            ),
            "content": (
                "Materiał wspiera nowe narzędzia użytkowe. Pokazuje, że ostatnie "
                "jazdy powinny wynikać z konkretnych problemów, a nie z przypadkowej "
                "trasy albo powtarzania wszystkiego naraz."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/plan-jazd-przed-egzaminem",
            "license_category": "B",
            "tags": ["narzedzia", "plan-jazd", "egzamin-praktyczny"],
            "published_at": now - timedelta(days=5, hours=6),
            "rating_average": "4.50",
            "rating_count": 13,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Lista pytań do instruktora przed trudną jazdą",
            "material_type": DriverZoneMaterialType.EXERCISES,
            "learning_category": DriverZoneLearningCategory.EXAM_STRESS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 12,
            "learning_goal": (
                "Kursant potrafi nazwać problem i przygotować pytania, które skracają rozmowę z instruktorem do konkretów."
            ),
            "practice_tasks": (
                "Przed jazdą wybierz jeden temat w generatorze pytań i dopisz własne pytanie po poprzedniej lekcji."
            ),
            "recommended_after_problem": "Stres przed jazdą, niepewność po błędzie albo trudność z opisaniem problemu instruktorowi.",
            "excerpt": (
                "Gotowe pytania o parkowanie, ronda, obserwację i stres, które "
                "pomagają zacząć rozmowę z instruktorem od konkretu."
            ),
            "content": (
                "Materiał uzupełnia generator pytań w narzędziach. Zachęca do "
                "krótkiej rozmowy przed jazdą i notowania wniosków po lekcji, żeby "
                "kolejna powtórka miała jasny cel."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/pytania-do-instruktora",
            "license_category": "B",
            "tags": ["narzedzia", "pytania-do-instruktora", "stres"],
            "published_at": now - timedelta(days=6, hours=8),
            "rating_average": "4.30",
            "rating_count": 11,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Plan nauki teorii na ostatnie dwa tygodnie",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.THEORY_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Kursant potrafi rozbić powtórkę teorii na krótkie bloki tematyczne i kontrolować błędy z testów próbnych."
            ),
            "practice_tasks": (
                "Wybierz w narzędziu planu teorii dwa tematy ryzyka, ustaw realny czas dzienny i po każdej sesji zapisz trzy najczęstsze pomyłki."
            ),
            "recommended_after_problem": "Brak planu powtórki teorii, chaotyczne rozwiązywanie testów albo powtarzające się błędy z pierwszeństwa i znaków.",
            "excerpt": (
                "Praktyczny materiał do planu nauki teorii: diagnoza błędów, "
                "bloki tematyczne, egzaminy próbne i spokojna końcówka przed terminem."
            ),
            "content": (
                "Materiał uzupełnia narzędzie planowania teorii w Strefie kierowcy. "
                "Pokazuje, jak ustalić priorytety, jak wracać do błędnych odpowiedzi "
                "i kiedy zakończyć intensywną naukę, żeby nie budować chaosu przed egzaminem."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/plan-nauki-teorii",
            "license_category": "B",
            "tags": ["narzedzia", "plan-nauki", "plan-nauki-teorii", "egzamin-teoretyczny"],
            "published_at": now - timedelta(days=3, hours=4),
            "rating_average": "4.60",
            "rating_count": 16,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Pakiet premium: teoria i testy próbne kat. B",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.ONLINE_COURSE,
            "learning_category": DriverZoneLearningCategory.THEORY_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.PAID,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 120,
            "learning_goal": (
                "Kursant utrwala najważniejsze działy teorii, rozwiązuje egzaminy próbne i wie, które błędy wymagają powtórki."
            ),
            "practice_tasks": (
                "Po każdym teście próbnym zapisz trzy najczęstsze błędy i wróć do nich w planie nauki teorii."
            ),
            "recommended_after_problem": "Powtarzające się błędy w testach próbnych albo niska pewność przed egzaminem teoretycznym.",
            "price_amount": "79.00",
            "purchase_url": "https://example.com/materialy/pakiet-teoria-kat-b/kup",
            "commercial_label": DriverZoneCommercialLabel.PROMOTED,
            "is_drively_intermediated": True,
            "is_premium_included": True,
            "author_school_name": "OSK Demo Partner",
            "author_verification_status": DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER,
            "excerpt": (
                "Płatny pakiet powtórkowy z testami próbnymi, analizą błędów i krótkimi lekcjami do najważniejszych działów teorii."
            ),
            "content": (
                "Materiał demonstracyjny uzupełnia porównywarkę ofert materiałów. "
                "Pokazuje przykład pełnego płatnego pakietu z ceną, typem materiału, "
                "autorem, oceną i etykietą komercyjną."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "OSK Demo Partner",
            "external_url": "https://example.com/materialy/pakiet-teoria-kat-b",
            "license_category": "B",
            "tags": ["porownywarka-materialow", "material-premium", "egzamin-teoretyczny"],
            "published_at": now - timedelta(days=1, hours=6),
            "rating_average": "4.90",
            "rating_count": 42,
            "view_count": 180,
            "cta_click_count": 37,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "E-book: parkowanie i manewry bez stresu",
            "material_type": DriverZoneMaterialType.EBOOK,
            "learning_category": DriverZoneLearningCategory.PARKING,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.PAID,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 55,
            "learning_goal": (
                "Kursant rozumie punkty obserwacyjne przy parkowaniu i potrafi przygotować checklistę do jazdy z instruktorem."
            ),
            "practice_tasks": (
                "Wybierz dwa manewry z e-booka i poproś instruktora o ocenę pozycji auta przed rozpoczęciem skrętu."
            ),
            "recommended_after_problem": "Problemy z parkowaniem, korektami i stresem na placu lub w ruchu miejskim.",
            "price_amount": "39.00",
            "purchase_url": "https://example.com/materialy/ebook-parkowanie/kup",
            "commercial_label": DriverZoneCommercialLabel.EXTERNAL_OFFER,
            "author_role": "Instruktor kat. B",
            "author_city": "Warszawa",
            "author_verification_status": DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR,
            "excerpt": (
                "Krótki e-book z rysunkami, checklistami i ćwiczeniami do parkowania równoległego, prostopadłego oraz zawracania."
            ),
            "content": (
                "Materiał demonstracyjny pokazuje ofertę zewnętrzną w niższej cenie. "
                "Porównywarka może zestawić go z kursami online oraz materiałami freemium bez dodawania nowego typu wpisu."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/ebook-parkowanie",
            "license_category": "B",
            "tags": ["porownywarka-materialow", "material-premium", "parkowanie", "manewry"],
            "published_at": now - timedelta(days=4, hours=1),
            "rating_average": "4.70",
            "rating_count": 28,
            "view_count": 126,
            "cta_click_count": 19,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Freemium: stres egzaminacyjny i jazda kontrolna",
            "material_type": DriverZoneMaterialType.EXERCISES,
            "learning_category": DriverZoneLearningCategory.EXAM_STRESS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREEMIUM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 40,
            "learning_goal": (
                "Kursant ma prosty schemat przygotowania psychicznego i wie, jak zamówić jazdę kontrolną przed egzaminem."
            ),
            "practice_tasks": (
                "Przed jazdą kontrolną wypisz trzy sytuacje, które najbardziej Cię stresują, i omów je z instruktorem."
            ),
            "recommended_after_problem": "Silny stres, chaos w dniu egzaminu albo brak planu ostatniej jazdy kontrolnej.",
            "price_amount": "19.00",
            "purchase_url": "https://example.com/materialy/stres-egzaminacyjny/freemium",
            "commercial_label": DriverZoneCommercialLabel.PARTNER_MATERIAL,
            "is_drively_intermediated": True,
            "is_premium_included": True,
            "author_school_name": "OSK Demo Partner",
            "author_verification_status": DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER,
            "excerpt": (
                "Darmowy wstęp z ćwiczeniami oddechowymi i płatne rozszerzenie z planem jazdy kontrolnej oraz checklistą dnia egzaminu."
            ),
            "content": (
                "Materiał demonstracyjny pokazuje wariant freemium w porównywarce. "
                "Użytkownik może sprawdzić cenę rozszerzenia, zakres i ocenę bez przechodzenia od razu poza Drivingo."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "OSK Demo Partner",
            "external_url": "https://example.com/materialy/stres-egzaminacyjny",
            "license_category": "B",
            "tags": ["porownywarka-materialow", "material-premium", "stres", "egzamin-praktyczny"],
            "published_at": now - timedelta(days=6, hours=3),
            "rating_average": "4.50",
            "rating_count": 21,
            "view_count": 98,
            "cta_click_count": 14,
        },
    ]
