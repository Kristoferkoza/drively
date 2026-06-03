from datetime import timedelta

from apps.schools.models import SchoolAnnouncement


def create_demo_announcements(*, auto_start, v_max, author, now):
    demo_announcements = [
        {
            "school": auto_start,
            "title": "Zmiana godzin pracy biura w tym tygodniu",
            "content": (
                "Biuro OSK AutoStart Warszawa będzie czynne od 8:00 do 17:00. "
                "W sprawach pilnych prosimy o kontakt telefoniczny."
            ),
            "pinned": True,
            "published_at": now - timedelta(days=2),
        },
        {
            "school": auto_start,
            "title": "Nowy pojazd szkoleniowy dla kategorii B",
            "content": (
                "Do floty dołączyła Toyota Yaris. Pojazd jest dostępny "
                "dla jazd dziennych od przyszłego tygodnia."
            ),
            "pinned": False,
            "published_at": now - timedelta(days=1),
        },
        {
            "school": v_max,
            "title": "Szkolenie BHP dla instruktorów V-Max",
            "content": (
                "Przypominamy o obowiązkowym szkoleniu BHP dla instruktorów. "
                "Potwierdź obecność u koordynatora do piątku."
            ),
            "pinned": True,
            "published_at": now - timedelta(days=3),
        },
    ]

    for item in demo_announcements:
        SchoolAnnouncement.objects.update_or_create(
            school=item["school"],
            title=item["title"],
            defaults={
                "content": item["content"],
                "author": author,
                "pinned": item["pinned"],
                "published_at": item["published_at"],
            },
        )
