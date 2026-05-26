from datetime import date

from django.contrib.auth import get_user_model
from django.utils import timezone

from .constants import (
    ADMIN_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    DEMO_EMAILS,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    FRESH_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    MANAGER_USER_EMAIL,
    PERFECT_USER_EMAIL,
    SUPPORT_USER_EMAIL,
)


def reset_demo_users():
    get_user_model().objects.filter(email__in=DEMO_EMAILS).delete()


def create_demo_user(
    *,
    email: str,
    first_name: str,
    last_name: str,
    birth_date: date,
    phone: str,
):
    now = timezone.now()
    return get_user_model().objects.create_user(
        email=email,
        password=DEMO_PASSWORD,
        first_name=first_name,
        last_name=last_name,
        birth_date=birth_date,
        phone=phone,
        data_confirmed_at=now,
        terms_accepted_at=now,
        privacy_accepted_at=now,
        email_verified_at=now,
    )


def create_demo_users():
    return {
        "student": create_demo_user(
            email=DEMO_USER_EMAIL,
            first_name="Jan",
            last_name="Testowy",
            birth_date=date(1997, 5, 12),
            phone="+48 500 100 200",
        ),
        "fresh": create_demo_user(
            email=FRESH_USER_EMAIL,
            first_name="Anna",
            last_name="Nowa",
            birth_date=date(2001, 9, 21),
            phone="+48 500 300 400",
        ),
        "perfect": create_demo_user(
            email=PERFECT_USER_EMAIL,
            first_name="Piotr",
            last_name="Bezbladny",
            birth_date=date(1994, 2, 8),
            phone="+48 500 500 600",
        ),
        "manager": create_demo_user(
            email=MANAGER_USER_EMAIL,
            first_name="Marta",
            last_name="Manager",
            birth_date=date(1988, 3, 14),
            phone="+48 501 100 200",
        ),
        "instructor": create_demo_user(
            email=INSTRUCTOR_USER_EMAIL,
            first_name="Adam",
            last_name="Instruktor",
            birth_date=date(1985, 7, 9),
            phone="+48 501 300 400",
        ),
        "support": create_demo_user(
            email=SUPPORT_USER_EMAIL,
            first_name="Olga",
            last_name="Biuro",
            birth_date=date(1992, 11, 2),
            phone="+48 501 500 600",
        ),
        "candidate": create_demo_user(
            email=CANDIDATE_USER_EMAIL,
            first_name="Kamil",
            last_name="Kandydat",
            birth_date=date(1996, 8, 18),
            phone="+48 501 700 800",
        ),
    }


def create_demo_admin_user(*, now):
    return get_user_model().objects.create_superuser(
        email=ADMIN_USER_EMAIL,
        password=DEMO_PASSWORD,
        first_name="Admin",
        last_name="Drively",
        birth_date=date(1990, 1, 1),
        phone="+48 500 700 800",
        data_confirmed_at=now,
        terms_accepted_at=now,
        privacy_accepted_at=now,
        email_verified_at=now,
    )
