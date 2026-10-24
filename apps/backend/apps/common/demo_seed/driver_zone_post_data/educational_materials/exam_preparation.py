from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneCommercialLabel,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 35,
            "learning_goal": (
                "Podzielisz parkowanie równoległe na punkty obserwacyjne i przestaniesz korygować tor jazdy na ślepo."
            ),
            "practice_tasks": (
                "Na placu lub mało ruchliwej ulicy przećwicz trzy powtórzenia z nazwaniem punktów obserwacyjnych przed każdym ruchem kierownicą."
            ),
            "recommended_after_problem": "Nieudane parkowanie równoległe, za późne skręcanie albo brak kontroli toru jazdy.",
            "commercial_label": DriverZoneCommercialLabel.PARTNER_MATERIAL,
            "author_school_name": "OSK Demo Partner",
            "author_verification_status": DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER,
            "excerpt": (
                "Krótki poradnik pokazujący punkty obserwacyjne i typowe błędy przy "
                "parkowaniu równoległym."
            ),
            "content": (
                "Zatrzymaj auto równolegle do pojazdu przed wolnym miejscem, tyłem na "
                "wysokości jego tyłu. Cofając, skręć kierownicę do oporu w stronę "
                "krawężnika, aż auto ustawi się pod kątem około 45 stopni, potem "
                "wyprostuj koła, a gdy przód minie tył sąsiedniego pojazdu, skręć w "
                "przeciwną stronę. Przed każdym ruchem kierownicą sprawdź lusterko."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 28,
            "learning_goal": (
                "Rozpoznasz typowe układy rond i będziesz wiedzieć, kiedy patrzeć na znaki, pasy i innych kierowców."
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
                "Pas na rondzie wybierasz przed wjazdem, według znaków na jezdni i nad "
                "nią, a nie według tego, gdzie stoją inni. Kierunkowskaz w prawo włącz "
                "za ostatnim wjazdem przed swoim zjazdem. Przy zjeździe sprawdź lusterko "
                "i martwe pole, bo piesi i rowerzyści na przejściu za rondem mają "
                "pierwszeństwo."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 16,
            "learning_goal": (
                "Ułożysz plan ostatnich dni przed egzaminem i nie zostawisz formalności na rano w dniu egzaminu."
            ),
            "practice_tasks": (
                "Ułóż własną checklistę dnia egzaminu i zaplanuj godzinę wyjścia z domu z zapasem czasu."
            ),
            "recommended_after_problem": "Silny stres egzaminacyjny, pośpiech w dniu egzaminu albo trudność z odpoczynkiem przed terminem.",
            "excerpt": (
                "Prosty zestaw ćwiczeń i zasad organizacyjnych na ostatnie dni przed "
                "egzaminem państwowym."
            ),
            "content": (
                "Dokument tożsamości, okulary i godzinę egzaminu sprawdź wieczorem. "
                "Wyjdź z domu tak, żeby być w ośrodku egzaminacyjnym co najmniej pół "
                "godziny wcześniej: szukanie parkingu nie zabierze Ci wtedy chwili na "
                "oddech. Ostatnią noc przeznacz na sen, nie na testy."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/stres-przed-egzaminem",
            "license_category": "B",
            "tags": ["stres", "egzamin-praktyczny", "checklista"],
            "published_at": now - timedelta(days=9, hours=3),
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Checklista przed egzaminem teoretycznym",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.THEORY_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 12,
            "learning_goal": (
                "Sprawdzisz wszystko przed wejściem na egzamin teoretyczny i rozplanujesz krótką powtórkę."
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
                "Na egzamin teoretyczny weź dokument tożsamości ze zdjęciem i przyjdź "
                "przed wyznaczoną godziną. Dzień wcześniej powtórz pierwszeństwo i "
                "znaki, bo tam pomyłki zdarzają się najczęściej, a w ostatni wieczór "
                "nie zaczynaj nowych działów."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "title": "Checklista przed egzaminem praktycznym",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.PRACTICAL_EXAM,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 14,
            "learning_goal": (
                "Przed praktyką będziesz mieć gotowe dokumenty, plan dojazdu i listę tematów do powtórzenia z instruktorem."
            ),
            "practice_tasks": (
                "Dzień przed egzaminem przygotuj dokument, okulary lub soczewki, potwierdź godzinę i zapisz trzy manewry do krótkiej powtórki."
            ),
            "recommended_after_problem": "Stres organizacyjny, brak dokumentów albo niepewność, co zabrać na egzamin praktyczny.",
            "excerpt": (
                "Praktyczna lista kontrolna przed jazdą egzaminacyjną: dokumenty, "
                "dojazd, okulary, przygotowanie auta i krótka powtórka manewrów."
            ),
            "content": (
                "Dzień przed egzaminem odłóż w jedno miejsce dokument tożsamości oraz "
                "okulary albo soczewki, jeśli masz je wpisane w orzeczeniu lekarskim. "
                "Potwierdź godzinę i dojazd, a na jeździe kontrolnej poproś instruktora "
                "o trzy manewry, które w ostatnim tygodniu szły najsłabiej."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 26,
            "learning_goal": (
                "Rozpoznasz najczęstsze błędy egzaminacyjne i wybierzesz te, które warto przećwiczyć na jeździe kontrolnej."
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
                "Wymuszenie pierwszeństwa, spóźniona obserwacja i zły pas na rondzie "
                "należą do błędów, które najczęściej kończą egzamin praktyczny. Przy "
                "każdym błędzie znajdziesz objaw, jego częstą przyczynę i ćwiczenie do "
                "jazdy z instruktorem."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Rozłożysz powtórkę teorii, jazdę kontrolną, sen i formalności na ostatni tydzień przed terminem."
            ),
            "practice_tasks": (
                "Wpisz w kalendarzu dzień powtórki teorii, jazdę kontrolną, przygotowanie dokumentów i godzinę wyjazdu z zapasem czasu."
            ),
            "recommended_after_problem": "Zbyt wiele powtórek naraz w ostatnich dniach albo brak czasu na odpoczynek przed egzaminem.",
            "excerpt": (
                "Gotowy harmonogram na siedem dni przed egzaminem: teoria, "
                "jazda kontrolna, dokumenty, sen i dojazd z zapasem czasu."
            ),
            "content": (
                "Teorię powtarzaj w pierwszej połowie tygodnia, jazdę kontrolną umów na "
                "dwa, trzy dni przed egzaminem, a dokumenty przygotuj dzień wcześniej. "
                "Ostatni wieczór zostaw wolny: powtarzanie wszystkiego naraz daje zwykle "
                "więcej nerwów niż pewności."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Wybierzesz tematy ostatnich jazd według konkretnych ryzyk egzaminacyjnych."
            ),
            "practice_tasks": (
                "Wybierz dwa tematy w narzędziu planu jazd i wyślij instruktorowi listę pytań przed najbliższą lekcją."
            ),
            "recommended_after_problem": "Przypadkowe ostatnie jazdy przed egzaminem albo brak priorytetów do powtórki.",
            "excerpt": (
                "Checklista do ostatnich jazd: parkowanie, ronda, obserwacja, "
                "stres i pytania, które warto omówić z instruktorem."
            ),
            "content": (
                "Ostatnie jazdy przed egzaminem planuj od błędów, nie od trasy. Wybierz "
                "dwa tematy, które wracają w uwagach instruktora, i poproś, żeby cała "
                "jazda była wokół nich, zamiast powtarzać wszystko po trochu."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 12,
            "learning_goal": (
                "Nazwiesz problem i przygotujesz pytania, dzięki którym rozmowa z instruktorem od razu dotyczy konkretów."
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
                "Zamiast pytać, co masz poprawić, zapytaj o konkretną sytuację: w którym "
                "momencie za późno patrzysz w lusterko przy zmianie pasa. Po jeździe "
                "zapisz jedną odpowiedź instruktora, żeby kolejna lekcja zaczęła się od "
                "niej."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Po lekturze rozbijesz powtórkę teorii na krótkie bloki tematyczne i będziesz śledzić błędy z testów próbnych."
            ),
            "practice_tasks": (
                "Wybierz w narzędziu planu teorii dwa tematy ryzyka, ustaw realny czas dzienny i po każdej sesji zapisz trzy najczęstsze pomyłki."
            ),
            "recommended_after_problem": "Brak planu powtórki teorii, przypadkowe rozwiązywanie testów albo powtarzające się błędy z pierwszeństwa i znaków.",
            "excerpt": (
                "Praktyczny materiał do planu nauki teorii: diagnoza błędów, "
                "bloki tematyczne, egzaminy próbne i lżejsza końcówka przed terminem."
            ),
            "content": (
                "Zacznij od testu próbnego i wypisz działy, w których tracisz najwięcej "
                "punktów. Każdego dnia przerób jeden blok tematyczny i wróć do błędnych "
                "odpowiedzi z poprzedniego dnia. Intensywną naukę zakończ dzień przed "
                "egzaminem, a ostatni wieczór przeznacz na odpoczynek."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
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
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 120,
            "learning_goal": (
                "Utrwalisz najważniejsze działy teorii, rozwiążesz egzaminy próbne i zobaczysz, które błędy wymagają powtórki."
            ),
            "practice_tasks": (
                "Po każdym teście próbnym zapisz trzy najczęstsze błędy i wróć do nich w planie nauki teorii."
            ),
            "recommended_after_problem": "Powtarzające się błędy w testach próbnych albo niska pewność przed egzaminem teoretycznym.",
            "commercial_label": DriverZoneCommercialLabel.PROMOTED,
            "author_school_name": "OSK Demo Partner",
            "author_verification_status": DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER,
            "excerpt": (
                "Płatny pakiet powtórkowy z testami próbnymi, analizą błędów i krótkimi lekcjami do najważniejszych działów teorii."
            ),
            "content": (
                "Pakiet zawiera egzaminy próbne, krótkie lekcje do najważniejszych "
                "działów teorii kat. B i zestawienie błędów po każdym teście. Z "
                "zestawienia od razu przejdziesz do lekcji, która omawia dany błąd."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "OSK Demo Partner",
            "external_url": "https://example.com/materialy/pakiet-teoria-kat-b",
            "license_category": "B",
            "tags": ["porownywarka-materialow", "material-premium", "egzamin-teoretyczny"],
            "published_at": now - timedelta(days=1, hours=6),
            "rating_average": "4.90",
            "rating_count": 42,
            "view_count": 180,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "E-book: parkowanie i manewry bez stresu",
            "material_type": DriverZoneMaterialType.EBOOK,
            "learning_category": DriverZoneLearningCategory.PARKING,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 55,
            "learning_goal": (
                "Zrozumiesz punkty obserwacyjne przy parkowaniu i przygotujesz własną checklistę do jazdy z instruktorem."
            ),
            "practice_tasks": (
                "Wybierz dwa manewry z e-booka i poproś instruktora o ocenę pozycji auta przed rozpoczęciem skrętu."
            ),
            "recommended_after_problem": "Problemy z parkowaniem, korektami i stresem na placu lub w ruchu miejskim.",
            "commercial_label": DriverZoneCommercialLabel.EXTERNAL_OFFER,
            "author_role": "Instruktor kat. B",
            "author_city": "Warszawa",
            "author_verification_status": DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR,
            "excerpt": (
                "Krótki e-book z rysunkami, checklistami i ćwiczeniami do parkowania równoległego, prostopadłego oraz zawracania."
            ),
            "content": (
                "E-book prowadzi przez parkowanie równoległe, prostopadłe i zawracanie "
                "na rysunkach z zaznaczonymi punktami obserwacyjnymi. Po każdym manewrze "
                "jest krótka checklista do sprawdzenia na placu albo w ruchu miejskim."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/ebook-parkowanie",
            "license_category": "B",
            "tags": ["porownywarka-materialow", "material-premium", "parkowanie", "manewry"],
            "published_at": now - timedelta(days=4, hours=1),
            "rating_average": "4.70",
            "rating_count": 28,
            "view_count": 126,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Freemium: stres egzaminacyjny i jazda kontrolna",
            "material_type": DriverZoneMaterialType.EXERCISES,
            "learning_category": DriverZoneLearningCategory.EXAM_STRESS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 40,
            "learning_goal": (
                "Przygotujesz się psychicznie według prostego schematu i umówisz jazdę kontrolną przed egzaminem."
            ),
            "practice_tasks": (
                "Przed jazdą kontrolną wypisz trzy sytuacje, które najbardziej Cię stresują, i omów je z instruktorem."
            ),
            "recommended_after_problem": "Silny stres, pośpiech w dniu egzaminu albo brak planu ostatniej jazdy kontrolnej.",
            "commercial_label": DriverZoneCommercialLabel.PARTNER_MATERIAL,
            "author_school_name": "OSK Demo Partner",
            "author_verification_status": DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER,
            "excerpt": (
                "Darmowy wstęp z ćwiczeniami oddechowymi i płatne rozszerzenie z planem jazdy kontrolnej oraz checklistą dnia egzaminu."
            ),
            "content": (
                "Darmowa część to ćwiczenia oddechowe na poranek w dniu egzaminu i na "
                "chwilę przed wejściem do auta. Płatne rozszerzenie dodaje plan jazdy "
                "kontrolnej i checklistę dnia egzaminu."
            ),
            "author": material_author,
            "author_name": material_author.get_full_name(),
            "organization_name": "OSK Demo Partner",
            "external_url": "https://example.com/materialy/stres-egzaminacyjny",
            "license_category": "B",
            "tags": ["porownywarka-materialow", "material-premium", "stres", "egzamin-praktyczny"],
            "published_at": now - timedelta(days=6, hours=3),
            "rating_average": "4.50",
            "rating_count": 21,
            "view_count": 98,
        },
    ]
