from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneCommercialLabel,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneEmployerVerificationStatus,
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneLearningCategory,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.models import DriverZonePost, DriverZoneTag

DEMO_LICENSE_CATEGORY_TAG_SLUGS = {"kat-a", "kat-b", "kat-c", "kat-c-e", "kat-d"}


def get_demo_driver_zone_tags(slugs: list[str]):
    tag_labels = {
        "aplikowanie": "Aplikowanie",
        "bezpieczenstwo": "Bezpieczeństwo",
        "bezpieczna-jazda": "Bezpieczna jazda",
        "bledy-egzaminacyjne": "Błędy egzaminacyjne",
        "checklista": "Checklista",
        "dostawy-miejskie": "Dostawy miejskie",
        "egzamin-praktyczny": "Egzamin praktyczny",
        "egzamin": "Egzamin",
        "egzamin-teoretyczny": "Egzamin teoretyczny",
        "eksploatacja": "Eksploatacja",
        "formalnosci": "Formalności",
        "pkk": "PKK",
        "kariera": "Kariera",
        "karta-kierowcy": "Karta kierowcy",
        "kod-95": "Kod 95",
        "kwalifikacje": "Kwalifikacje",
        "kurier": "Kurier",
        "niezdany-egzamin": "Niezdany egzamin",
        "manewry": "Manewry",
        "material-pdf": "PDF",
        "material-wideo": "Wideo",
        "motocykle": "Motocykle",
        "oc": "OC",
        "parkowanie": "Parkowanie",
        "pierwsza-jazda": "Pierwsza jazda",
        "pierwsza-praca": "Pierwsza praca",
        "pierwszy-samochod": "Pierwszy samochód",
        "plan-nauki": "Plan nauki",
        "po-egzaminie": "Po egzaminie",
        "po-zdaniu": "Po zdaniu",
        "praca-kierowcy": "Praca kierowcy",
        "przeglad": "Przegląd",
        "przewoz-osob": "Przewóz osób",
        "ronda": "Ronda",
        "slownik": "Słownik",
        "stres": "Stres",
        "transport-ciezki": "Transport ciężki",
        "transport-miedzynarodowy": "Transport międzynarodowy",
        "trasy-egzaminacyjne": "Trasy egzaminacyjne",
        "ubezpieczenie": "Ubezpieczenie",
        "word": "WORD",
        "zapis-na-egzamin": "Zapis na egzamin",
    }

    return [
        DriverZoneTag.objects.get_or_create(
            slug=slug,
            defaults={"label": tag_labels[slug]},
        )[0]
        for slug in slugs
    ]


def remove_legacy_license_category_tags():
    DriverZoneTag.objects.filter(slug__in=DEMO_LICENSE_CATEGORY_TAG_SLUGS).delete()


def get_demo_driver_zone_post_expires_at(item):
    if item["kind"] != DriverZonePostKind.JOB_OFFER:
        return item.get("expires_at")

    published_at = item.get("published_at")
    if not published_at:
        return item.get("expires_at")

    return item.get("expires_at", published_at + timedelta(days=30))


def get_demo_content_freshness_metadata(item, now):
    return {
        "content_freshness_status": item.get(
            "content_freshness_status",
            DriverZoneContentFreshnessStatus.CURRENT,
        ),
        "content_freshness_note": item.get("content_freshness_note", ""),
        "content_last_reviewed_at": item.get("content_last_reviewed_at", now),
    }


def get_demo_legal_update_metadata(item, now):
    if item["kind"] != DriverZonePostKind.LEGAL_UPDATE:
        return {}

    return {
        "legal_scope": item.get("legal_scope", DriverZoneLegalUpdateScope.NATIONAL),
        "legal_impact_level": item.get(
            "legal_impact_level",
            DriverZoneLegalImpactLevel.INFORMATIONAL,
        ),
        "effective_from": item.get("effective_from", (now - timedelta(days=1)).date()),
        "summary_for_learners": item.get(
            "summary_for_learners",
            "Sprawdź, czy dana zmiana dotyczy Twojego etapu kursu i zachowaj link do źródła przed kontaktem z urzędem albo WORD-em.",
        ),
        "summary_for_schools": item.get(
            "summary_for_schools",
            "Szkoła może wykorzystać wpis jako przypomnienie dla kursantów i instruktorów, ale powinna zweryfikować szczegóły w źródle urzędowym.",
        ),
        "summary_for_instructors": item.get(
            "summary_for_instructors",
            "Instruktor może omówić zmianę na najbliższych jazdach, zwłaszcza jeśli wpływa na przygotowanie do egzaminu.",
        ),
        "summary_for_professional_drivers": item.get(
            "summary_for_professional_drivers",
            "Jeśli zmiana dotyczy pracy zawodowej, sprawdź dodatkowe wymagania dokumentowe i terminy w źródle pierwotnym.",
        ),
        "last_verified_at": item.get("last_verified_at", now),
        "checked_by_name": item.get("checked_by_name", "Redakcja Drively"),
        "checked_by_role": item.get("checked_by_role", "Zespół redakcyjny"),
        "is_legal_alert": item.get("is_legal_alert", False),
        "legal_alert_title": item.get("legal_alert_title", ""),
        "legal_alert_summary": item.get("legal_alert_summary", ""),
        "legal_alert_expires_at": item.get("legal_alert_expires_at"),
    }


def get_demo_material_metadata(item):
    if item["kind"] != DriverZonePostKind.EDUCATIONAL_MATERIAL:
        return {}

    return {
        "material_type": item.get("material_type", DriverZoneMaterialType.ARTICLE),
        "learning_category": item.get(
            "learning_category",
            DriverZoneLearningCategory.PRACTICAL_EXAM,
        ),
        "course_stage": item.get(
            "course_stage",
            DriverZoneCourseStage.BEFORE_STATE_EXAM,
        ),
        "price_type": item.get("price_type", DriverZoneMaterialPriceType.FREE),
        "material_difficulty_level": item.get(
            "material_difficulty_level",
            DriverZoneMaterialDifficultyLevel.BASIC,
        ),
        "estimated_learning_minutes": item.get("estimated_learning_minutes", 20),
        "learning_goal": item.get(
            "learning_goal",
            "Po przerobieniu materiału kursant wie, co powtórzyć na najbliższej jeździe i jak ocenić własne przygotowanie.",
        ),
        "practice_tasks": item.get(
            "practice_tasks",
            "Zapisz trzy najważniejsze wnioski i omów je z instruktorem podczas kolejnej jazdy.",
        ),
        "recommended_after_problem": item.get("recommended_after_problem", ""),
        "price_amount": item.get("price_amount"),
        "price_currency": item.get("price_currency", "PLN"),
        "purchase_url": item.get("purchase_url", ""),
        "is_drively_intermediated": item.get("is_drively_intermediated", False),
        "commercial_label": item.get("commercial_label", ""),
        "author_role": item.get("author_role", "Instruktor nauki jazdy"),
        "author_city": item.get("author_city", "Warszawa"),
        "author_school_name": item.get("author_school_name", ""),
        "author_url": item.get("author_url", "https://example.com/autor/adam-instruktor"),
        "author_bio": item.get(
            "author_bio",
            "Praktyk szkolenia kierowców, który przygotowuje krótkie materiały "
            "pomagające kursantom uporządkować naukę przed jazdami i egzaminem.",
        ),
        "author_verification_status": item.get(
            "author_verification_status",
            DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR,
        ),
    }


def get_demo_job_offer_metadata(item, now):
    if item["kind"] != DriverZonePostKind.JOB_OFFER:
        return {}

    return {
        "employer_verification_status": item.get(
            "employer_verification_status",
            DriverZoneEmployerVerificationStatus.UNVERIFIED,
        ),
        "employer_description": item.get(
            "employer_description",
            "Pracodawca demonstracyjny używany w seedzie Drively do testowania ofert pracy i prezentacji filtrów w Strefie kierowcy.",
        ),
        "employer_website_url": item.get("employer_website_url", ""),
        "job_contract_type": item.get(
            "job_contract_type",
            DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
        ),
        "job_benefits": item.get(
            "job_benefits",
            "Wdrożenie stanowiskowe, podstawowe narzędzia pracy i jasne zasady rozliczania tras.",
        ),
        "job_application_deadline": item.get(
            "job_application_deadline",
            (now + timedelta(days=21)).date(),
        ),
        "is_remote_recruitment": item.get("is_remote_recruitment", False),
    }


def create_demo_driver_zone_posts(
    *,
    editorial_author,
    material_author,
    job_author,
    now,
):
    remove_legacy_license_category_tags()

    demo_posts = [
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Nowe zasady dokumentów wymaganych przed egzaminem WORD",
            "is_featured": True,
            "is_legal_alert": True,
            "legal_alert_title": "Sprawdź dokumenty przed zapisem do WORD",
            "legal_alert_summary": (
                "Zmiana jest oznaczona jako alert, bo może wpłynąć na termin egzaminu praktycznego."
            ),
            "legal_alert_expires_at": now + timedelta(days=10),
            "excerpt": (
                "Krótki przegląd dokumentów, które warto sprawdzić przed zapisem "
                "na egzamin państwowy, żeby uniknąć odwołania terminu."
            ),
            "content": (
                "Przed zapisem na egzamin państwowy kursant powinien upewnić się, "
                "że profil PKK, dane osobowe oraz wymagane orzeczenia są kompletne. "
                "Wpis jest przykładową aktualnością administracyjną w Strefie kierowcy."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Komunikat redakcyjny",
            "source_url": "https://www.gov.pl/web/infrastruktura",
            "legal_scope": DriverZoneLegalUpdateScope.LOCAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now + timedelta(days=7)).date(),
            "summary_for_learners": (
                "Przed zapisem na egzamin sprawdź profil PKK i dokument tożsamości, "
                "bo brak danych może oznaczać konieczność zmiany terminu."
            ),
            "summary_for_schools": (
                "Warto przypomnieć kursantom o kontroli danych przed wysłaniem ich "
                "na egzamin państwowy."
            ),
            "summary_for_instructors": (
                "Instruktor może dodać kontrolę dokumentów do rozmowy po ostatniej "
                "jeździe przed egzaminem."
            ),
            "city": "Warszawa",
            "license_category": "B",
            "tags": ["formalnosci", "word", "egzamin-praktyczny"],
            "published_at": now - timedelta(days=1, hours=2),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak działa numer PKK i kiedy trzeba go uzupełnić",
            "content_freshness_status": DriverZoneContentFreshnessStatus.NEEDS_REVIEW,
            "content_freshness_note": "Redakcja powinna sprawdzić ten poradnik przy kolejnej zmianie procesu PKK.",
            "content_last_reviewed_at": now - timedelta(days=45),
            "excerpt": (
                "Praktyczne przypomnienie, po co kursantowi profil kandydata na "
                "kierowcę i kiedy warto sprawdzić jego kompletność."
            ),
            "content": (
                "Profil kandydata na kierowcę porządkuje dane potrzebne szkole jazdy, "
                "urzędowi i ośrodkowi egzaminowania. W demo przypominamy, że przed "
                "ważnymi etapami kursu warto sprawdzić poprawność danych osobowych, "
                "orzeczeń oraz kategorii prawa jazdy zapisanej w profilu."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.INFORMATIONAL,
            "effective_from": (now - timedelta(days=1)).date(),
            "summary_for_learners": (
                "PKK jest nadal podstawowym identyfikatorem kursanta, więc przed "
                "ważnymi etapami kursu sprawdź jego kompletność w szkole lub urzędzie."
            ),
            "license_category": "B",
            "tags": ["formalnosci", "word"],
            "published_at": now - timedelta(days=2, hours=3),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Egzamin teoretyczny krok po kroku",
            "excerpt": (
                "Krótki opis przebiegu egzaminu teoretycznego, czasu i sposobu "
                "przygotowania ostatniej powtórki."
            ),
            "content": (
                "Wpis pokazuje przykładowy format aktualności prawno-organizacyjnej. "
                "Użytkownik widzi najważniejsze informacje o zapisach, czasie egzaminu, "
                "dokumentach i przygotowaniu bez mieszania tej treści z materiałami "
                "od twórców zewnętrznych."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Aktualność redakcyjna",
            "source_url": "https://www.gov.pl/web/infrastruktura/prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=4)).date(),
            "summary_for_learners": (
                "Zapamiętaj strukturę egzaminu i dokumenty, które musisz mieć przy "
                "sobie, zamiast uczyć się zasad organizacyjnych w dniu egzaminu."
            ),
            "license_category": "B",
            "tags": ["egzamin-teoretyczny", "word", "checklista"],
            "published_at": now - timedelta(days=4),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Co zrobić po zdanym egzaminie praktycznym",
            "excerpt": (
                "Najważniejsze kroki po pozytywnym wyniku: opłata, status dokumentu "
                "i bezpieczne rozpoczęcie samodzielnej jazdy."
            ),
            "content": (
                "Po zdanym egzaminie kursant zwykle chce wiedzieć, kiedy może odebrać "
                "dokument i co powinien sprawdzić w urzędzie. Demo wpis pokazuje, że "
                "Strefa kierowcy może obsługiwać także etap po zakończeniu kursu."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=6)).date(),
            "summary_for_learners": (
                "Po pozytywnym wyniku zaplanuj opłatę za dokument i sprawdzaj status "
                "sprawy, zanim zaczniesz samodzielnie jeździć."
            ),
            "license_category": "B",
            "tags": ["po-egzaminie", "formalnosci", "bezpieczenstwo"],
            "published_at": now - timedelta(days=6, hours=4),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak czytać komunikaty o zmianach w egzaminach praktycznych",
            "content_freshness_status": DriverZoneContentFreshnessStatus.ARCHIVAL,
            "content_freshness_note": "Wpis zostaje widoczny jako materiał wyjaśniający zasady redakcyjne, ale nie opisuje bieżącej zmiany prawnej.",
            "content_last_reviewed_at": now - timedelta(days=60),
            "excerpt": (
                "Wyjaśniamy, dlaczego w Drively aktualności prawne będą publikowane "
                "wyłącznie przez administrację i będą wskazywać źródła."
            ),
            "content": (
                "Aktualności prawne wymagają szczególnej kontroli jakości. Dlatego "
                "ten typ treści jest przeznaczony dla administracji serwisu, a wpisy "
                "powinny mieć jasno wskazaną datę publikacji i źródło."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Zasady publikacji Drively",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_SCHOOLS,
            "effective_from": (now - timedelta(days=8)).date(),
            "summary_for_learners": (
                "Przy zmianach egzaminacyjnych najpierw sprawdź datę publikacji, "
                "datę obowiązywania i źródło komunikatu."
            ),
            "summary_for_schools": (
                "To przypomnienie, żeby materiały dla kursantów rozdzielały poradę "
                "redakcyjną od komunikatów urzędowych."
            ),
            "summary_for_instructors": (
                "Instruktorzy mogą wykorzystywać wpis jako checklistę rozmowy o tym, "
                "jak odróżniać plotki egzaminacyjne od potwierdzonych zmian."
            ),
            "tags": ["egzamin-praktyczny", "word"],
            "published_at": now - timedelta(days=8),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak wyrobić PKK przed kursem prawa jazdy",
            "excerpt": (
                "Przewodnik formalny po profilu kandydata na kierowcę: badania, "
                "zdjęcie, urząd i dane, które warto sprawdzić przed wyborem OSK."
            ),
            "content": (
                "Wpis demonstracyjny porządkuje pierwszy formalny etap kursu. "
                "Pokazuje, że Strefa kierowcy może prowadzić kursanta od decyzji "
                "o kursie do kompletnego profilu PKK bez mieszania tej treści z "
                "ofertą konkretnej szkoły jazdy."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=3)).date(),
            "summary_for_learners": (
                "Przed zapisem do szkoły przygotuj badanie, zdjęcie i dane potrzebne "
                "do profilu PKK, a potem sprawdź, czy kategoria jest poprawna."
            ),
            "summary_for_schools": (
                "Szkoła może kierować nowych kursantów do wpisu jako neutralnej "
                "checklisty startowej przed pierwszym kontaktem z biurem."
            ),
            "summary_for_instructors": (
                "Instruktorzy mogą wykorzystać wpis do wyjaśnienia, dlaczego bez "
                "poprawnego PKK nie warto odkładać formalności na ostatnią chwilę."
            ),
            "license_category": "B",
            "tags": ["formalnosci", "pkk", "checklista"],
            "published_at": now - timedelta(days=3, hours=4),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak zapisać się na egzamin w WORD bez chaosu",
            "excerpt": (
                "Krok po kroku: potwierdzenie gotowości, dokumenty, wybór terminu, "
                "opłata i sprawdzenie danych przed egzaminem państwowym."
            ),
            "content": (
                "Wpis pokazuje przykładowy poradnik organizacyjny dla osób, które "
                "kończą kurs i chcą zapisać się do WORD. Rozdziela kwestie formalne "
                "od samego przygotowania merytorycznego do egzaminu."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/infrastruktura/prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=2)).date(),
            "summary_for_learners": (
                "Przed wyborem terminu upewnij się, że szkoła potwierdziła gotowość, "
                "dane w PKK są poprawne, a Ty znasz zasady odwołania lub zmiany terminu."
            ),
            "summary_for_schools": (
                "Biuro szkoły może używać wpisu jako neutralnej listy rzeczy do "
                "przypomnienia kursantom przed wysłaniem ich do WORD."
            ),
            "summary_for_instructors": (
                "Instruktor może dodać rozmowę o terminie i dojeździe do ostatniej "
                "jazdy kontrolnej przed egzaminem."
            ),
            "city": "Warszawa",
            "license_category": "B",
            "tags": ["formalnosci", "zapis-na-egzamin", "word"],
            "published_at": now - timedelta(days=2, hours=5),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Co zrobić po niezdanym egzaminie państwowym",
            "excerpt": (
                "Spokojny plan po wyniku negatywnym: analiza arkusza, rozmowa z "
                "instruktorem, dobór jazd dodatkowych i ponowny termin."
            ),
            "content": (
                "Wpis pokazuje, jak Strefa kierowcy może wspierać użytkownika także "
                "po niezdanym egzaminie. Nie obiecuje szybkiego sukcesu, tylko porządkuje "
                "kolejność działań i zachęca do pracy na konkretnych błędach."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/infrastruktura/prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=5)).date(),
            "summary_for_learners": (
                "Najpierw zapisz konkretny powód wyniku negatywnego, a dopiero potem "
                "dobierz jazdy dodatkowe i kolejny termin egzaminu."
            ),
            "summary_for_schools": (
                "Szkoła może proponować wpis jako punkt startowy do rozmowy z kursantem "
                "po wyniku negatywnym."
            ),
            "summary_for_instructors": (
                "Instruktor może przełożyć wynik egzaminu na dwie lub trzy sytuacje do "
                "przećwiczenia zamiast powtarzać cały kurs bez planu."
            ),
            "license_category": "B",
            "tags": ["po-egzaminie", "niezdany-egzamin", "formalnosci"],
            "published_at": now - timedelta(days=5, hours=2),
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Nagrania z manewrów na placu dla kategorii B",
            "material_type": DriverZoneMaterialType.VIDEO,
            "learning_category": DriverZoneLearningCategory.MANEUVERING_AREA,
            "course_stage": DriverZoneCourseStage.FIRST_DRIVES,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Kursant rozumie kolejność przygotowania auta i zna punkty kontrolne najczęstszych manewrów na placu."
            ),
            "practice_tasks": (
                "Przed kolejną jazdą wypisz kolejność czynności przy łuku i ruszaniu pod górę, a potem poproś instruktora o krótką symulację egzaminacyjną."
            ),
            "recommended_after_problem": "Problemy z łukiem, ruszaniem pod górę albo przygotowaniem pojazdu.",
            "is_featured": True,
            "excerpt": (
                "Zestaw krótkich nagrań pokazujących przygotowanie auta, łuk, "
                "ruszanie pod górę i najczęstsze błędy kursantów."
            ),
            "content": (
                "Materiał demonstracyjny od instruktora zawiera opis sekwencji "
                "manewrów i wskazówki do samodzielnego powtarzania przed jazdą. "
                "W realnej wersji zgłoszenie trafia do moderacji przed publikacją."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/manewry-kat-b",
            "license_category": "B",
            "tags": ["manewry", "material-wideo", "egzamin-praktyczny"],
            "published_at": now - timedelta(days=2, hours=5),
            "rating_average": "4.80",
            "rating_count": 24,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Checklist przed pierwszą jazdą praktyczną",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.FIRST_DRIVES,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 12,
            "learning_goal": (
                "Kursant wie, co przygotować przed pierwszą jazdą i jakie pytania warto zadać instruktorowi."
            ),
            "practice_tasks": (
                "Zaznacz elementy, które masz już gotowe, i dopisz dwie obawy do omówienia z instruktorem przed startem jazdy."
            ),
            "recommended_after_problem": "Stres przed pierwszym spotkaniem z instruktorem albo brak jasnej listy przygotowań.",
            "excerpt": (
                "Lista rzeczy do sprawdzenia przed pierwszym spotkaniem z instruktorem: "
                "dokumenty, strój, pytania i podstawowe nastawienie."
            ),
            "content": (
                "Materiał pomaga kursantowi wejść w pierwszą jazdę spokojniej. "
                "Checklistę można docelowo rozwinąć w interaktywną listę odhaczania, "
                "ale już w seedzie pokazuje typ praktycznych treści w tym module."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/pierwsza-jazda-checklista",
            "license_category": "B",
            "tags": ["pierwsza-jazda", "checklista", "formalnosci"],
            "published_at": now - timedelta(days=3, hours=1),
            "rating_average": "4.60",
            "rating_count": 18,
        },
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
            "title": "Jak zostać kierowcą zawodowym po kategorii B",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 24,
            "learning_goal": (
                "Użytkownik rozumie różnicę między prostymi ofertami po kat. B a ścieżką do kategorii C, C+E lub D."
            ),
            "practice_tasks": (
                "Porównaj trzy oferty pracy i wypisz wymagania, których jeszcze nie spełniasz: kategoria, doświadczenie, badania albo dokumenty."
            ),
            "recommended_after_problem": "Użytkownik zdał egzamin i chce wejść w pracę za kierownicą, ale nie wie od czego zacząć.",
            "excerpt": (
                "Przewodnik po pierwszych decyzjach zawodowych: dostawy, kurierka, "
                "transport ciężki, przewóz osób i kwalifikacje dodatkowe."
            ),
            "content": (
                "Materiał pokazuje możliwe ścieżki po zdobyciu prawa jazdy. "
                "Porównuje szybki start na kat. B z dalszym rozwojem przez kategorie "
                "C, C+E i D oraz wskazuje dokumenty, które pojawiają się w ofertach pracy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/jak-zostac-kierowca-zawodowym",
            "license_category": "B",
            "tags": ["kariera", "praca-kierowcy", "pierwsza-praca"],
            "published_at": now - timedelta(days=10, hours=1),
            "rating_average": "4.20",
            "rating_count": 14,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Kod 95, karta kierowcy i kwalifikacje zawodowe",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 32,
            "learning_goal": (
                "Użytkownik zna podstawowe pojęcia związane z kwalifikacjami zawodowymi i wie, o co pytać szkołę lub pracodawcę."
            ),
            "practice_tasks": (
                "Zapisz trzy dokumenty, które pojawiają się w interesujących Cię ofertach, i sprawdź, czy dotyczą kategorii C, C+E lub D."
            ),
            "recommended_after_problem": "Kandydat widzi wymagania typu kod 95 albo karta kierowcy i nie wie, co oznaczają w praktyce.",
            "excerpt": (
                "Słownik kwalifikacji zawodowych: kod 95, karta kierowcy, "
                "badania, kwalifikacja wstępna i szkolenie okresowe."
            ),
            "content": (
                "Materiał zbiera najważniejsze pojęcia potrzebne przy planowaniu "
                "pracy zawodowej w transporcie. Nie zastępuje porady formalnej, "
                "ale pomaga zadać właściwe pytania przed wyborem kursu lub oferty pracy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/kwalifikacje-zawodowe-kierowcy",
            "license_category": "C",
            "tags": ["kariera", "kwalifikacje", "kod-95", "karta-kierowcy"],
            "published_at": now - timedelta(days=12, hours=2),
            "rating_average": "4.10",
            "rating_count": 11,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Pierwsza praca jako kierowca - dokumenty i rozmowa",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Użytkownik wie, jak przygotować dokumenty, pytania do rekrutera i listę warunków do sprawdzenia w pierwszej pracy."
            ),
            "practice_tasks": (
                "Przed rozmową wypisz pytania o typ umowy, system pracy, wdrożenie, rozliczanie tras, auto służbowe i wymagane dokumenty."
            ),
            "recommended_after_problem": "Pierwsza aplikacja do pracy kierowcy, brak doświadczenia albo niepewność jak czytać ofertę.",
            "excerpt": (
                "Checklista pierwszej aplikacji: dokumenty, pytania do firmy, "
                "typ umowy, system pracy i elementy, na które warto uważać."
            ),
            "content": (
                "Materiał wspiera osoby, które po kursie chcą wejść w pierwszą pracę "
                "za kierownicą. Pomaga przygotować rozmowę, porównać oferty i zwrócić "
                "uwagę na warunki, które często decydują o jakości pracy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/pierwsza-praca-kierowcy",
            "license_category": "B",
            "tags": ["kariera", "pierwsza-praca", "aplikowanie"],
            "published_at": now - timedelta(days=13, hours=2),
            "rating_average": "4.00",
            "rating_count": 7,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Checklista formalna przed startem kursu",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.BEFORE_COURSE,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 15,
            "learning_goal": (
                "Kandydat wie, jakie formalności sprawdzić przed pierwszym kontaktem ze szkołą jazdy."
            ),
            "practice_tasks": (
                "Przygotuj badanie, zdjęcie, numer PKK, dane kontaktowe i listę pytań do biura szkoły."
            ),
            "recommended_after_problem": "Brak jasności, co przygotować przed zapisem do szkoły jazdy.",
            "excerpt": (
                "Lista startowa: badanie, zdjęcie, PKK, wybór kategorii, pytania do "
                "szkoły i dokumenty potrzebne przed rozpoczęciem kursu."
            ),
            "content": (
                "Materiał uzupełnia formalny przewodnik o krótką listę rzeczy do "
                "sprawdzenia przed kursem. W demo pozwala przetestować stronę "
                "Formalności i filtrowanie checklist po tagu formalności."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/checklista-start-kursu",
            "license_category": "B",
            "tags": ["formalnosci", "pkk", "checklista"],
            "published_at": now - timedelta(days=2, hours=6),
            "rating_average": "4.60",
            "rating_count": 16,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Po zdanym egzaminie - checklista dokumentu i pierwszej jazdy",
            "is_featured": True,
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 16,
            "learning_goal": (
                "Świeży kierowca wie, co sprawdzić między wynikiem pozytywnym a pierwszą samodzielną jazdą."
            ),
            "practice_tasks": (
                "Sprawdź status dokumentu, opłatę, odbiór prawa jazdy, ubezpieczenie auta i zaplanuj pierwszą trasę bez pośpiechu."
            ),
            "recommended_after_problem": "Użytkownik zdał egzamin i nie wie, kiedy może bezpiecznie zacząć samodzielną jazdę.",
            "excerpt": (
                "Checklista po wyniku pozytywnym: dokument, opłata, status sprawy, "
                "auto, OC i spokojny plan pierwszej jazdy."
            ),
            "content": (
                "Materiał pokazuje zakres widoku Po zdaniu. Łączy formalności z "
                "pierwszymi decyzjami praktycznymi, ale nadal odsyła do źródeł i "
                "przypomina, żeby nie traktować wyniku egzaminu jako końca nauki."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/po-zdanym-egzaminie-checklista",
            "license_category": "B",
            "tags": ["po-zdaniu", "po-egzaminie", "checklista", "formalnosci"],
            "published_at": now - timedelta(days=3, hours=7),
            "rating_average": "4.90",
            "rating_count": 28,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Pierwszy samochód świeżego kierowcy - koszty i kontrola",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 25,
            "learning_goal": (
                "Świeży kierowca potrafi porównać pierwszy samochód przez koszty, bezpieczeństwo i formalności, a nie tylko cenę zakupu."
            ),
            "practice_tasks": (
                "Przygotuj tabelę kosztów: zakup, OC, przegląd, podstawowy serwis, opony, paliwo i rezerwa na pierwsze naprawy."
            ),
            "recommended_after_problem": "Planowanie pierwszego auta bez kontroli kosztów utrzymania i historii pojazdu.",
            "excerpt": (
                "Poradnik zakupowy dla świeżego kierowcy: budżet, OC, historia auta, "
                "przegląd, stan opon i realne koszty pierwszych miesięcy."
            ),
            "content": (
                "Materiał wspiera etap po kursie i pokazuje, że Strefa kierowcy może "
                "pomagać także po odebraniu dokumentu. Skupia się na decyzjach, które "
                "mają wpływ na bezpieczeństwo i koszty, nie na promowaniu konkretnych aut."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/pierwszy-samochod-swiezy-kierowca",
            "license_category": "B",
            "tags": ["pierwszy-samochod", "po-zdaniu", "oc", "ubezpieczenie"],
            "published_at": now - timedelta(days=6, hours=1),
            "rating_average": "4.40",
            "rating_count": 12,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Podstawy eksploatacji auta po kursie",
            "material_type": DriverZoneMaterialType.CHECKLIST,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 20,
            "learning_goal": (
                "Świeży kierowca zna podstawowe kontrole auta i wie, kiedy nie odkładać wizyty w serwisie."
            ),
            "practice_tasks": (
                "Sprawdź ciśnienie w oponach, poziom płynu do spryskiwaczy, światła, termin przeglądu i podstawowe kontrolki w instrukcji auta."
            ),
            "recommended_after_problem": "Pierwsze auto w domu i brak nawyku regularnego sprawdzania podstawowych elementów.",
            "excerpt": (
                "Checklista eksploatacji: opony, płyny, światła, akumulator, kontrolki, "
                "przegląd i rzeczy, które warto mieć w bagażniku."
            ),
            "content": (
                "Materiał nie zastępuje instrukcji pojazdu ani serwisu, ale pomaga "
                "zbudować podstawowy rytuał kontroli auta po kursie."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/podstawy-eksploatacji-auta",
            "license_category": "B",
            "tags": ["eksploatacja", "po-zdaniu", "przeglad", "checklista"],
            "published_at": now - timedelta(days=7, hours=3),
            "rating_average": "4.30",
            "rating_count": 10,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Bezpieczna jazda po kursie: pierwsze trasy bez instruktora",
            "material_type": DriverZoneMaterialType.EXERCISES,
            "learning_category": DriverZoneLearningCategory.CITY_DRIVING,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 22,
            "learning_goal": (
                "Świeży kierowca planuje pierwsze trasy tak, żeby stopniowo zwiększać trudność zamiast od razu testować wszystkie sytuacje."
            ),
            "practice_tasks": (
                "Zaplanuj trzy trasy: krótka znana okolica, spokojna trasa poza miastem i jazda po zmroku z doświadczonym pasażerem."
            ),
            "recommended_after_problem": "Stres przed pierwszymi jazdami bez instruktora albo zbyt ambitne planowanie tras po kursie.",
            "excerpt": (
                "Plan pierwszych samodzielnych tras: noc, deszcz, autostrada, pasażerowie, "
                "przerwy i spokojne zwiększanie trudności."
            ),
            "content": (
                "Materiał przenosi akcent z samego zdania egzaminu na bezpieczne "
                "budowanie doświadczenia po kursie. Zachęca do planowania tras i "
                "unikania presji pasażerów w pierwszych tygodniach jazdy."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/bezpieczna-jazda-po-kursie",
            "license_category": "B",
            "tags": ["bezpieczna-jazda", "po-zdaniu", "bezpieczenstwo"],
            "published_at": now - timedelta(days=8, hours=4),
            "rating_average": "4.50",
            "rating_count": 15,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Słownik świeżego kierowcy: OC, AC, SKP i CEPiK",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.THEORY,
            "course_stage": DriverZoneCourseStage.AFTER_PASSED_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.BASIC,
            "estimated_learning_minutes": 18,
            "learning_goal": (
                "Świeży kierowca rozumie podstawowe pojęcia związane z autem, ubezpieczeniem i badaniem technicznym."
            ),
            "practice_tasks": (
                "Wybierz pięć pojęć ze słownika i sprawdź, gdzie pojawiają się w dokumentach Twojego auta lub ofercie ubezpieczenia."
            ),
            "recommended_after_problem": "Pierwszy samochód i niepewność, czym różni się OC, AC, assistance, SKP albo CEPiK.",
            "excerpt": (
                "Krótki słownik po kursie: OC, AC, assistance, przegląd, SKP, "
                "dowód rejestracyjny, CEPiK, szkoda, mandat i punkty."
            ),
            "content": (
                "Materiał uzupełnia statyczny słownik w widoku Po zdaniu i pokazuje, "
                "że definicje mogą być także normalnymi materiałami edukacyjnymi z "
                "autorem, oceną i możliwością zapisania na później."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/slownik-swiezy-kierowca",
            "license_category": "B",
            "tags": ["slownik", "po-zdaniu", "oc", "ubezpieczenie"],
            "published_at": now - timedelta(days=9, hours=5),
            "rating_average": "4.20",
            "rating_count": 9,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Podstawy jazdy motocyklem przed placem manewrowym",
            "material_type": DriverZoneMaterialType.VIDEO,
            "learning_category": DriverZoneLearningCategory.MANEUVERING_AREA,
            "course_stage": DriverZoneCourseStage.FIRST_DRIVES,
            "price_type": DriverZoneMaterialPriceType.PAID,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 45,
            "learning_goal": (
                "Kandydat na kategorię A rozumie podstawową pracę sprzęgłem, gazem i wzrokiem przed ćwiczeniami placowymi."
            ),
            "practice_tasks": (
                "Przed jazdą przypomnij sobie trzy zasady pracy wzrokiem i omów z instruktorem najczęstsze błędy przy wolnych manewrach."
            ),
            "recommended_after_problem": "Trudności z równowagą, sprzęgłem albo płynną jazdą w wolnych manewrach motocyklowych.",
            "price_amount": "49.00",
            "purchase_url": "https://example.com/materialy/podstawy-motocykla/kup",
            "excerpt": (
                "Materiał dla kandydatów na kategorie motocyklowe: pozycja, wzrok, "
                "sprzęgło i spokojna praca gazem."
            ),
            "content": (
                "Seed pokazuje, że Strefa kierowcy nie musi ograniczać się tylko do "
                "kategorii B. Kategorie prawa jazdy są filtrem, a tagi opisują temat "
                "materiału, np. motocykle albo manewry."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "external_url": "https://example.com/materialy/podstawy-motocykla",
            "license_category": "A",
            "tags": ["motocykle", "manewry", "bezpieczenstwo"],
            "published_at": now - timedelta(days=11, hours=4),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "title": "Kierowca kat. B do dostaw miejskich w Warszawie",
            "is_featured": True,
            "excerpt": (
                "Firma logistyczna szuka kierowców z prawem jazdy kat. B do tras "
                "miejskich, także dla osób krótko po ukończeniu kursu."
            ),
            "content": (
                "Oferta demonstracyjna pokazuje docelowy typ ogłoszenia w Strefie "
                "kierowcy. Wymagane jest czynne prawo jazdy kat. B, punktualność "
                "oraz gotowość do pracy zmianowej."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "Demo Logistics",
            "employer_verification_status": DriverZoneEmployerVerificationStatus.DRIVELY_PARTNER,
            "employer_description": "Partner Drively prowadzący miejskie dostawy dla sklepów i restauracji w dużych miastach.",
            "employer_website_url": "https://example.com/demo-logistics",
            "city": "Warszawa",
            "external_url": "https://example.com/praca/kierowca-kat-b-warszawa",
            "contact_email": "rekrutacja@demo-logistics.example",
            "license_category": "B",
            "job_offer_type": DriverZoneJobOfferType.DRIVER_CATEGORY_B,
            "job_contract_type": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "job_requirements": (
                "Prawo jazdy kat. B, podstawowa znajomość topografii miasta, "
                "punktualność i gotowość do pracy zmianowej."
            ),
            "job_responsibilities": (
                "Realizacja dostaw miejskich, kontakt z klientem, dbanie o "
                "samochód służbowy i przekazywanie statusów zleceń."
            ),
            "job_work_mode": "LOCAL",
            "job_work_system": "Zmiany poranne lub popołudniowe, możliwe weekendy",
            "job_salary": "5 500-7 000 PLN brutto / mies.",
            "job_salary_min": 5500,
            "job_salary_max": 7000,
            "job_benefits": "Szkolenie z aplikacji kurierskiej, telefon służbowy, karta paliwowa i premia za terminowość.",
            "job_application_deadline": (now + timedelta(days=14)).date(),
            "is_remote_recruitment": True,
            "job_experience_level": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
            "tags": ["praca-kierowcy", "dostawy-miejskie", "kurier"],
            "published_at": now - timedelta(days=3, hours=4),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "title": "Kurier z własną dyspozycyjnością w Krakowie",
            "excerpt": (
                "Oferta dla osób z kategorią B, które chcą zacząć od miejskich tras "
                "i pracy zmianowej."
            ),
            "content": (
                "Wymagane jest czynne prawo jazdy, punktualność i podstawowa znajomość "
                "topografii miasta. W realnym module ogłoszenie trafiłoby najpierw "
                "do moderacji, a potem mogłoby wygasnąć po określonym czasie."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "City Delivery Demo",
            "employer_verification_status": DriverZoneEmployerVerificationStatus.VERIFIED_COMPANY,
            "employer_description": "Zweryfikowana firma dostawcza z flotą samochodów miejskich i elastycznym grafikiem zmian.",
            "city": "Kraków",
            "external_url": "https://example.com/praca/kurier-krakow",
            "contact_phone": "+48 500 000 101",
            "license_category": "B",
            "job_offer_type": DriverZoneJobOfferType.COURIER,
            "job_contract_type": DriverZoneJobContractType.MANDATE_CONTRACT,
            "job_requirements": (
                "Prawo jazdy kat. B, dyspozycyjność w wybrane dni tygodnia "
                "i ostrożny styl jazdy w ruchu miejskim."
            ),
            "job_responsibilities": (
                "Odbiór i doręczanie przesyłek na trasach miejskich, kontakt z "
                "odbiorcami oraz rozliczanie zleceń po zmianie."
            ),
            "job_work_mode": "LOCAL",
            "job_work_system": "Grafik ustalany tygodniowo, praca zmianowa",
            "job_salary": "Stawka godzinowa + premia, szczegóły u pracodawcy",
            "job_salary_min": 4500,
            "job_salary_max": 6500,
            "job_benefits": "Elastyczny grafik, wypłaty tygodniowe i możliwość pracy w wybrane weekendy.",
            "job_application_deadline": (now + timedelta(days=10)).date(),
            "is_remote_recruitment": True,
            "job_experience_level": DriverZoneJobExperienceLevel.EXPERIENCE_WELCOME,
            "tags": ["praca-kierowcy", "kurier", "dostawy-miejskie"],
            "published_at": now - timedelta(days=4, hours=6),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "title": "Kierowca busa w przewozach lokalnych w Poznaniu",
            "excerpt": (
                "Praca dla kierowcy busa przy stałych trasach lokalnych i kontakcie "
                "z klientami biznesowymi."
            ),
            "content": (
                "Oferta pokazuje, że ogłoszenia mogą mieć różne miasta, tagi i "
                "wymagania. Docelowo warto dodać oddzielne pola dla widełek, trybu "
                "pracy i daty ważności."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "Demo Transport Poznań",
            "city": "Poznań",
            "external_url": "https://example.com/praca/bus-poznan",
            "contact_email": "poznan@demo-transport.example",
            "license_category": "B",
            "job_offer_type": DriverZoneJobOfferType.VAN_DRIVER,
            "job_requirements": (
                "Prawo jazdy kat. B, kultura osobista, doświadczenie w prowadzeniu "
                "busa mile widziane i gotowość do kontaktu z klientami."
            ),
            "job_responsibilities": (
                "Obsługa stałych tras lokalnych, przewóz pasażerów lub małych "
                "ładunków oraz raportowanie przebiegu trasy."
            ),
            "job_work_mode": "LOCAL",
            "job_work_system": "Stałe trasy od poniedziałku do piątku",
            "job_salary": "6 000-8 000 PLN brutto / mies.",
            "job_salary_min": 6000,
            "job_salary_max": 8000,
            "job_experience_level": DriverZoneJobExperienceLevel.EXPERIENCE_WELCOME,
            "tags": ["praca-kierowcy", "przewoz-osob"],
            "published_at": now - timedelta(days=6, hours=9),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "title": "Kierowca kat. C do dystrybucji regionalnej",
            "excerpt": (
                "Firma transportowa szuka kierowcy do tras regionalnych z codziennym "
                "powrotem do bazy."
            ),
            "content": (
                "Wymagana kategoria C, aktualne badania oraz gotowość do pracy w "
                "systemie dziennym. Seed pozwala sprawdzić filtrowanie po innych "
                "kategoriach niż B."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "Regional Cargo Demo",
            "employer_verification_status": DriverZoneEmployerVerificationStatus.VERIFIED_COMPANY,
            "employer_description": "Regionalny przewoźnik obsługujący stałe trasy dystrybucyjne z codziennym powrotem do bazy.",
            "city": "Wrocław",
            "external_url": "https://example.com/praca/kierowca-c-wroclaw",
            "contact_email": "cargo@regional-demo.example",
            "license_category": "C",
            "job_offer_type": DriverZoneJobOfferType.DRIVER_CATEGORY_C,
            "job_contract_type": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "job_requirements": (
                "Prawo jazdy kat. C, aktualne badania, kod 95 i odpowiedzialność "
                "przy pracy z dokumentami przewozowymi."
            ),
            "job_responsibilities": (
                "Dystrybucja regionalna, załadunek i rozładunek zgodnie z procedurą "
                "oraz codzienny powrót pojazdem do bazy."
            ),
            "job_work_mode": "NATIONAL",
            "job_work_system": "Trasy dzienne, codzienny powrót do bazy",
            "job_salary": "7 500-9 500 PLN brutto / mies.",
            "job_salary_min": 7500,
            "job_salary_max": 9500,
            "job_experience_level": DriverZoneJobExperienceLevel.EXPERIENCE_REQUIRED,
            "tags": ["praca-kierowcy", "transport-ciezki", "kod-95"],
            "published_at": now - timedelta(days=8, hours=2),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "title": "Kierowca C+E w transporcie międzynarodowym",
            "excerpt": (
                "Oferta dla osób z doświadczeniem albo kandydatów planujących rozwój "
                "w kierunku zawodowego transportu ciężkiego."
            ),
            "content": (
                "Ogłoszenie pokazuje przyszłą ścieżkę kariery kierowcy zawodowego. "
                "Wymagane są uprawnienia C+E, karta kierowcy oraz dokumenty potrzebne "
                "do pracy w transporcie międzynarodowym."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "Euro Cargo Demo",
            "employer_verification_status": DriverZoneEmployerVerificationStatus.DRIVELY_PARTNER,
            "employer_description": "Partner Drively publikujący oferty dla kierowców C+E zainteresowanych transportem międzynarodowym.",
            "city": "Gdańsk",
            "external_url": "https://example.com/praca/kierowca-ce-gdansk",
            "contact_email": "ce@euro-cargo.example",
            "license_category": "C+E",
            "job_offer_type": DriverZoneJobOfferType.DRIVER_CATEGORY_CE,
            "job_contract_type": DriverZoneJobContractType.B2B,
            "job_requirements": (
                "Prawo jazdy kat. C+E, karta kierowcy, kod 95 i gotowość do "
                "wyjazdów w trasach międzynarodowych."
            ),
            "job_responsibilities": (
                "Prowadzenie zestawu w transporcie międzynarodowym, pilnowanie "
                "dokumentów przewozowych i współpraca ze spedytorem."
            ),
            "job_work_mode": "INTERNATIONAL",
            "job_work_system": "System 2/1 lub 3/1 do ustalenia",
            "job_salary": "11 000-15 000 PLN brutto / mies.",
            "job_salary_min": 11000,
            "job_salary_max": 15000,
            "job_experience_level": DriverZoneJobExperienceLevel.PROFESSIONAL_EXPERIENCE,
            "tags": [
                "praca-kierowcy",
                "transport-ciezki",
                "transport-miedzynarodowy",
                "karta-kierowcy",
            ],
            "published_at": now - timedelta(days=10, hours=7),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "title": "Kierowca autobusu w komunikacji miejskiej",
            "excerpt": (
                "Przykładowa oferta dla osób zainteresowanych przewozem osób i "
                "rozwojem w kategorii D."
            ),
            "content": (
                "Oferta demonstracyjna rozszerza seed poza najczęstsze przypadki. "
                "W przyszłości podstrona pracy powinna mieć osobne filtry dla rodzaju "
                "przewozu, wynagrodzenia, doświadczenia i trybu pracy."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "MetroBus Demo",
            "city": "Łódź",
            "external_url": "https://example.com/praca/kierowca-autobusu-lodz",
            "contact_phone": "+48 500 000 202",
            "license_category": "D",
            "job_offer_type": DriverZoneJobOfferType.BUS_DRIVER,
            "job_requirements": (
                "Prawo jazdy kat. D, kwalifikacja zawodowa, badania oraz spokojny "
                "kontakt z pasażerami w ruchu miejskim."
            ),
            "job_responsibilities": (
                "Prowadzenie autobusu na liniach miejskich, sprzedaż lub kontrola "
                "biletów zgodnie z zasadami operatora i dbanie o bezpieczeństwo."
            ),
            "job_work_mode": "LOCAL",
            "job_work_system": "Grafik zmianowy, praca także w wybrane weekendy",
            "job_salary": "8 000-10 000 PLN brutto / mies.",
            "job_salary_min": 8000,
            "job_salary_max": 10000,
            "job_experience_level": DriverZoneJobExperienceLevel.EXPERIENCE_REQUIRED,
            "tags": ["praca-kierowcy", "przewoz-osob", "kod-95"],
            "published_at": now - timedelta(days=12, hours=5),
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "status": DriverZonePostStatus.PENDING,
            "title": "Zgłoszenie demo: mapa trudnych rond w centrum miasta",
            "material_type": DriverZoneMaterialType.EXAM_ROUTE,
            "learning_category": DriverZoneLearningCategory.ROUNDABOUTS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.ADVANCED,
            "estimated_learning_minutes": 60,
            "learning_goal": (
                "Kursant potrafi przeanalizować trudne rondo i zaplanować właściwy tor jazdy przed jazdą egzaminacyjną."
            ),
            "practice_tasks": (
                "Wybierz jedno trudne rondo z mapy i opisz w punktach pas, obserwację, sygnalizację oraz możliwe błędy."
            ),
            "recommended_after_problem": "Powtarzające się błędy na rondach i niepewność na trasach egzaminacyjnych.",
            "excerpt": (
                "Przykładowe zgłoszenie oczekujące na moderację, niewidoczne na "
                "publicznych listach Strefy kierowcy."
            ),
            "content": (
                "Ten wpis pokazuje przyszły stan kolejki moderacji dla materiałów "
                "dodawanych przez użytkowników zewnętrznych."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "license_category": "B",
            "tags": ["ronda", "trasy-egzaminacyjne"],
            "published_at": None,
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "status": DriverZonePostStatus.CHANGES_REQUESTED,
            "title": "Demo do poprawek: poradnik jazdy po rondach",
            "excerpt": (
                "Przykładowe zgłoszenie, które moderator oddał autorowi do "
                "uzupełnienia zamiast od razu odrzucać."
            ),
            "content": (
                "Ten wpis pokazuje status Wymaga poprawek w widoku autora. "
                "Treść jest niewidoczna publicznie, ale autor może zobaczyć "
                "notatkę moderatora i przygotować lepszą wersję zgłoszenia."
            ),
            "author": material_author,
            "author_name": "Adam Instruktor",
            "organization_name": "Instruktor niezależny",
            "license_category": "B",
            "material_type": DriverZoneMaterialType.ARTICLE,
            "learning_category": DriverZoneLearningCategory.ROUNDABOUTS,
            "course_stage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "price_type": DriverZoneMaterialPriceType.FREE,
            "material_difficulty_level": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "estimated_learning_minutes": 35,
            "learning_goal": (
                "Kursant potrafi przeanalizować rondo i wskazać najczęstsze błędy przed kolejną jazdą."
            ),
            "practice_tasks": (
                "Dopisz checklistę obserwacji i przykłady sytuacji egzaminacyjnych na rondzie."
            ),
            "recommended_after_problem": "Niepewność przy wyborze pasa i zjazdu z ronda.",
            "tags": ["ronda", "egzamin-praktyczny"],
            "published_at": None,
            "moderation_note": (
                "Dopisz konkretną checklistę obserwacji, przykłady błędów oraz jasny efekt po materiale."
            ),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "status": DriverZonePostStatus.REJECTED,
            "title": "Odrzucone demo: oferta bez danych firmy",
            "excerpt": (
                "Przykładowa oferta odrzucona w moderacji z powodu braku danych "
                "organizacji i zbyt ogólnego opisu."
            ),
            "content": (
                "Ten wpis nie jest publikowany. Ma ułatwić przyszłe testowanie panelu "
                "moderacji i powodów odrzucenia treści."
            ),
            "author": job_author,
            "author_name": "Marta Manager",
            "organization_name": "",
            "city": "Warszawa",
            "license_category": "B",
            "job_experience_level": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
            "tags": ["praca-kierowcy"],
            "published_at": None,
            "rejection_reason": DriverZoneSubmissionRejectionReason.MISSING_AUTHOR_DATA,
            "moderation_note": "Brak danych firmy i konkretnego kontaktu do rekrutacji.",
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "status": DriverZonePostStatus.ARCHIVED,
            "title": "Archiwalne demo: przykładowy komunikat organizacyjny WORD",
            "excerpt": (
                "Przykładowa archiwalna aktualność, ukryta z publicznych list, ale "
                "zostawiona do testów statusów moderacji."
            ),
            "content": (
                "Archiwizacja pozwala ukryć treść bez usuwania historii. Wpis nie "
                "powinien pojawiać się w publicznym API opublikowanych postów."
            ),
            "author": editorial_author,
            "author_name": "Redakcja Drively",
            "organization_name": "Drively",
            "source_label": "Archiwum redakcji",
            "tags": ["word", "formalnosci"],
            "published_at": now - timedelta(days=30),
            "moderation_note": "Treść archiwalna zastąpiona nowszym komunikatem.",
        },
    ]

    for index, item in enumerate(demo_posts):
        tag_slugs = item["tags"]
        status = item.get("status", DriverZonePostStatus.PUBLISHED)
        material_metadata = get_demo_material_metadata(item)
        legal_metadata = get_demo_legal_update_metadata(item, now)
        content_freshness_metadata = get_demo_content_freshness_metadata(item, now)
        job_metadata = get_demo_job_offer_metadata(item, now)
        has_external_cta = bool(
            item.get("external_url")
            or item.get("source_url")
            or material_metadata.get("purchase_url")
            or material_metadata.get("author_url")
            or job_metadata.get("employer_website_url")
        )
        default_view_count = max(0, 240 - index * 9)
        default_cta_click_count = max(0, 48 - index * 3) if has_external_cta else 0

        post, _ = DriverZonePost.objects.update_or_create(
            title=item["title"],
            defaults={
                "kind": item["kind"],
                "status": status,
                "excerpt": item["excerpt"],
                "content": item["content"],
                "author": item["author"],
                "author_name": item["author_name"],
                "organization_name": item.get("organization_name", ""),
                "employer_verification_status": job_metadata.get("employer_verification_status", ""),
                "employer_description": job_metadata.get("employer_description", ""),
                "employer_website_url": job_metadata.get("employer_website_url", ""),
                "source_label": item.get("source_label", ""),
                "source_url": item.get("source_url", ""),
                "content_freshness_status": content_freshness_metadata.get("content_freshness_status"),
                "content_freshness_note": content_freshness_metadata.get("content_freshness_note", ""),
                "content_last_reviewed_at": content_freshness_metadata.get("content_last_reviewed_at"),
                "legal_scope": legal_metadata.get("legal_scope", ""),
                "legal_impact_level": legal_metadata.get("legal_impact_level", ""),
                "effective_from": legal_metadata.get("effective_from"),
                "summary_for_learners": legal_metadata.get("summary_for_learners", ""),
                "summary_for_schools": legal_metadata.get("summary_for_schools", ""),
                "summary_for_instructors": legal_metadata.get("summary_for_instructors", ""),
                "summary_for_professional_drivers": legal_metadata.get("summary_for_professional_drivers", ""),
                "last_verified_at": legal_metadata.get("last_verified_at"),
                "checked_by_name": legal_metadata.get("checked_by_name", ""),
                "checked_by_role": legal_metadata.get("checked_by_role", ""),
                "is_legal_alert": legal_metadata.get("is_legal_alert", False),
                "legal_alert_title": legal_metadata.get("legal_alert_title", ""),
                "legal_alert_summary": legal_metadata.get("legal_alert_summary", ""),
                "legal_alert_expires_at": legal_metadata.get("legal_alert_expires_at"),
                "external_url": item.get("external_url", ""),
                "contact_email": item.get("contact_email", ""),
                "contact_phone": item.get("contact_phone", ""),
                "city": item.get("city", ""),
                "license_category": item.get("license_category", ""),
                "material_type": material_metadata.get("material_type", ""),
                "learning_category": material_metadata.get("learning_category", ""),
                "course_stage": material_metadata.get("course_stage", ""),
                "price_type": material_metadata.get("price_type", ""),
                "material_difficulty_level": material_metadata.get("material_difficulty_level", ""),
                "estimated_learning_minutes": material_metadata.get("estimated_learning_minutes"),
                "learning_goal": material_metadata.get("learning_goal", ""),
                "practice_tasks": material_metadata.get("practice_tasks", ""),
                "recommended_after_problem": material_metadata.get("recommended_after_problem", ""),
                "price_amount": material_metadata.get("price_amount"),
                "price_currency": material_metadata.get("price_currency", ""),
                "purchase_url": material_metadata.get("purchase_url", ""),
                "is_drively_intermediated": material_metadata.get("is_drively_intermediated", False),
                "commercial_label": item.get(
                    "commercial_label",
                    DriverZoneCommercialLabel.EXTERNAL_OFFER
                    if item["kind"] == DriverZonePostKind.JOB_OFFER
                    else material_metadata.get("commercial_label", ""),
                ),
                "author_role": material_metadata.get("author_role", ""),
                "author_city": material_metadata.get("author_city", ""),
                "author_school_name": material_metadata.get("author_school_name", ""),
                "author_url": material_metadata.get("author_url", ""),
                "author_bio": material_metadata.get("author_bio", ""),
                "author_verification_status": material_metadata.get("author_verification_status", ""),
                "job_offer_type": item.get("job_offer_type", ""),
                "job_contract_type": job_metadata.get("job_contract_type", ""),
                "job_requirements": item.get("job_requirements", ""),
                "job_responsibilities": item.get("job_responsibilities", ""),
                "job_work_mode": item.get("job_work_mode", ""),
                "job_work_system": item.get("job_work_system", ""),
                "job_salary": item.get("job_salary", ""),
                "job_salary_min": item.get("job_salary_min"),
                "job_salary_max": item.get("job_salary_max"),
                "job_benefits": job_metadata.get("job_benefits", ""),
                "job_application_deadline": job_metadata.get("job_application_deadline"),
                "is_remote_recruitment": job_metadata.get("is_remote_recruitment", False),
                "job_experience_level": item.get("job_experience_level", ""),
                "rating_average": item.get("rating_average", 0),
                "rating_count": item.get("rating_count", 0),
                "view_count": item.get("view_count", default_view_count),
                "cta_click_count": item.get("cta_click_count", default_cta_click_count),
                "is_featured": item.get("is_featured", False),
                "published_at": item.get("published_at"),
                "expires_at": get_demo_driver_zone_post_expires_at(item),
                "reviewed_by": None
                if status == DriverZonePostStatus.PENDING
                else editorial_author,
                "reviewed_at": None if status == DriverZonePostStatus.PENDING else now,
                "rejection_reason": item.get("rejection_reason", ""),
                "moderation_note": item.get("moderation_note", ""),
            },
        )
        post.tags.set(get_demo_driver_zone_tags(tag_slugs))
