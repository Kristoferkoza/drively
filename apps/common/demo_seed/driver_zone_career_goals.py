from apps.driver_zone.choices import DriverZoneJobOfferType
from apps.driver_zone.models import DriverZoneCareerGoal, DriverZoneCareerGoalCostLevel

DEMO_DRIVER_ZONE_CAREER_GOALS = [
    {
        "slug": "dostawy-miejskie-kat-b",
        "title": "Chcę zacząć od dostaw miejskich",
        "description": (
            "Najprostsza ścieżka wejścia w płatną jazdę: lokalne dostawy, "
            "kurierka albo praca mobilna na samochodzie do 3,5 t."
        ),
        "license_categories": ["B"],
        "required_qualifications": [
            "Prawo jazdy kat. B",
            "Dobra organizacja dnia i punktualność",
            "Podstawowa znajomość miasta albo praca z nawigacją",
        ],
        "required_documents": [
            "Prawo jazdy",
            "Dowód osobisty",
            "Dokumenty wymagane przez pracodawcę lub platformę",
        ],
        "medical_requirements": [
            "Standardowe badania wymagane przez pracodawcę, jeśli stanowisko ich wymaga",
        ],
        "suggested_steps": [
            "Zadbaj o praktykę parkowania i jazdy w ruchu miejskim",
            "Sprawdź oferty dla początkujących kierowców kat. B",
            "Przygotuj pytania o auto, paliwo, grafik i rozliczanie tras",
        ],
        "estimated_timeline": "Możliwy start po uzyskaniu prawa jazdy i spełnieniu wymagań pracodawcy.",
        "cost_level": DriverZoneCareerGoalCostLevel.LOW,
        "job_offer_type": DriverZoneJobOfferType.DELIVERY_DRIVER,
        "material_search_tag": "pierwsza-praca-kierowcy",
        "order": 10,
    },
    {
        "slug": "dystrybucja-regionalna-kat-c",
        "title": "Chcę jeździć ciężarówką w dystrybucji regionalnej",
        "description": (
            "Ścieżka dla osób, które chcą przejść z kategorii B do pojazdów "
            "ciężarowych i pracować na trasach lokalnych lub regionalnych."
        ),
        "license_categories": ["C"],
        "required_qualifications": [
            "Prawo jazdy kat. C",
            "Kwalifikacja zawodowa / kod 95, jeśli praca obejmuje transport drogowy",
            "Znajomość podstaw czasu pracy kierowcy",
        ],
        "required_documents": [
            "Prawo jazdy z właściwą kategorią",
            "Świadectwo kwalifikacji zawodowej albo wpis kodu 95",
            "Dokumenty potwierdzające badania wymagane dla kierowcy zawodowego",
        ],
        "medical_requirements": [
            "Badanie lekarskie kierowcy zawodowego",
            "Badanie psychologiczne, jeśli jest wymagane dla stanowiska",
        ],
        "suggested_steps": [
            "Porównaj koszt kursu C i kwalifikacji zawodowej",
            "Sprawdź materiały o tachografie i dokumentach przewozowych",
            "Przejrzyj oferty dystrybucji regionalnej i zanotuj powtarzające się wymagania",
        ],
        "estimated_timeline": "Zwykle wymaga dodatkowego kursu, badań i kwalifikacji zawodowej.",
        "cost_level": DriverZoneCareerGoalCostLevel.MEDIUM,
        "job_offer_type": DriverZoneJobOfferType.DRIVER_CATEGORY_C,
        "material_search_tag": "kwalifikacje",
        "order": 20,
    },
    {
        "slug": "transport-miedzynarodowy-ce",
        "title": "Chcę jeździć zestawem w transporcie międzynarodowym",
        "description": (
            "Najbardziej rozbudowana ścieżka zawodowa: zestawy, trasy UE, "
            "planowanie odpoczynku, tachograf i większa odpowiedzialność."
        ),
        "license_categories": ["C", "C+E"],
        "required_qualifications": [
            "Prawo jazdy kat. C+E",
            "Kwalifikacja zawodowa / kod 95",
            "Praktyczna znajomość tachografu i czasu pracy kierowcy",
        ],
        "required_documents": [
            "Prawo jazdy z kategorią C+E",
            "Karta kierowcy do tachografu cyfrowego",
            "Dokumenty potwierdzające kwalifikację zawodową",
        ],
        "medical_requirements": [
            "Badanie lekarskie kierowcy zawodowego",
            "Badanie psychologiczne kierowcy zawodowego",
        ],
        "suggested_steps": [
            "Zaplanuj ścieżkę C -> C+E -> kwalifikacja zawodowa",
            "Przerób materiały o czasie pracy i odpoczynku",
            "Szukaj ofert, które opisują system pracy, bazę i typ tras",
        ],
        "estimated_timeline": "Najdłuższa ścieżka wejścia, ale daje najszerszy rynek ofert zawodowych.",
        "cost_level": DriverZoneCareerGoalCostLevel.HIGH,
        "job_offer_type": DriverZoneJobOfferType.DRIVER_CATEGORY_CE,
        "material_search_tag": "tachograf",
        "order": 30,
    },
    {
        "slug": "przewoz-osob-autobus",
        "title": "Chcę pracować przy przewozie osób",
        "description": (
            "Ścieżka dla przyszłych kierowców autobusów miejskich, lokalnych "
            "linii regularnych albo przewozów specjalnych."
        ),
        "license_categories": ["D"],
        "required_qualifications": [
            "Prawo jazdy kat. D",
            "Kwalifikacja zawodowa / kod 95 dla przewozu osób",
            "Wysoka odpowiedzialność za bezpieczeństwo pasażerów",
        ],
        "required_documents": [
            "Prawo jazdy z kategorią D",
            "Dokumenty potwierdzające kwalifikację zawodową",
            "Zaświadczenia wymagane przez przewoźnika lub organizatora przewozów",
        ],
        "medical_requirements": [
            "Badanie lekarskie kierowcy zawodowego",
            "Badanie psychologiczne kierowcy zawodowego",
        ],
        "suggested_steps": [
            "Sprawdź wymagania lokalnych przewoźników",
            "Porównaj oferty kursów D i kwalifikacji dla przewozu osób",
            "Zwróć uwagę na grafik, linie, szkolenie stanowiskowe i odpowiedzialność za pasażerów",
        ],
        "estimated_timeline": "Wymaga dodatkowej kategorii, badań i kwalifikacji dla przewozu osób.",
        "cost_level": DriverZoneCareerGoalCostLevel.HIGH,
        "job_offer_type": DriverZoneJobOfferType.BUS_DRIVER,
        "material_search_tag": "kwalifikacje",
        "order": 40,
    },
]


def create_demo_driver_zone_career_goals():
    for item in DEMO_DRIVER_ZONE_CAREER_GOALS:
        DriverZoneCareerGoal.objects.update_or_create(
            slug=item["slug"],
            defaults=item,
        )
