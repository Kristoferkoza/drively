from datetime import timedelta

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost


def create_demo_driver_zone_posts(
    *,
    editorial_author,
    material_author,
    job_author,
    now,
):
    demo_posts = [
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Nowe zasady dokumentów wymaganych przed egzaminem WORD",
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
            "published_at": now - timedelta(days=1, hours=2),
        },
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "title": "Nagrania z manewrów na placu dla kategorii B",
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
            "published_at": now - timedelta(days=2, hours=5),
        },
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "title": "Kierowca kat. B do dostaw miejskich w Warszawie",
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
            "city": "Warszawa",
            "external_url": "https://example.com/praca/kierowca-kat-b-warszawa",
            "published_at": now - timedelta(days=3, hours=4),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak czytać komunikaty o zmianach w egzaminach praktycznych",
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
            "published_at": now - timedelta(days=5),
        },
    ]

    for item in demo_posts:
        DriverZonePost.objects.update_or_create(
            title=item["title"],
            defaults={
                "kind": item["kind"],
                "status": DriverZonePostStatus.PUBLISHED,
                "excerpt": item["excerpt"],
                "content": item["content"],
                "author": item["author"],
                "author_name": item["author_name"],
                "organization_name": item.get("organization_name", ""),
                "source_label": item.get("source_label", ""),
                "source_url": item.get("source_url", ""),
                "external_url": item.get("external_url", ""),
                "city": item.get("city", ""),
                "published_at": item["published_at"],
                "reviewed_by": editorial_author,
                "reviewed_at": now,
            },
        )
