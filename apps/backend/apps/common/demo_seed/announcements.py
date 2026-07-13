from datetime import timedelta

from apps.schools.models import SchoolAnnouncement

from .registry import register


def create_demo_announcements(*, school, author, now, scenario_key):
    demo_announcements = [
        {
            "school": school,
            "title": "Zmiana godzin pracy biura w tym tygodniu",
            "content": (
                f"Biuro {school.name} będzie czynne od 8:00 do 17:00. "
                "W sprawach pilnych prosimy o kontakt telefoniczny."
            ),
            "pinned": True,
            "published_at": now - timedelta(days=2),
        },
        {
            "school": school,
            "title": "Nowy pojazd szkoleniowy dla kategorii B",
            "content": (
                "Do floty dołączył dodatkowy pojazd szkoleniowy. Pojazd jest dostępny "
                "dla jazd dziennych od przyszłego tygodnia."
            ),
            "pinned": False,
            "published_at": now - timedelta(days=1),
        },
    ]

    for item in demo_announcements:
        announcement, _ = SchoolAnnouncement.objects.update_or_create(
            school=item["school"],
            title=item["title"],
            defaults={
                "content": item["content"],
                "author": author,
                "pinned": item["pinned"],
                "published_at": item["published_at"],
            },
        )
        register(scenario_key, announcement)
