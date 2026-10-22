from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.utils import timezone

from apps.common.brand import BRAND_NAME
from apps.payments.permissions import PAYMENT_ADMIN_GROUP
from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from apps.users.models import SocialAccount, SocialAuthProvider

from .constants import (
    ADMIN_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    DEMO_EMAILS,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    DEPRECATED_DEMO_EMAILS,
    ENROLLED_USER_EMAIL,
    EXAM_READY_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    MANAGER_USER_EMAIL,
    NEW_USER_EMAIL,
    OWNER_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    PASSED_USER_EMAIL,
    PAYMENTS_STAFF_USER_EMAIL,
    RECONSENT_USER_EMAIL,
    SUPPORT_USER_EMAIL,
    THEORY_HEAVY_USER_EMAIL,
)
from .media import save_demo_avatar

DEMO_SOCIAL_ACCOUNT_SPECS = {
    "student": {
        "provider": SocialAuthProvider.GOOGLE,
        "provider_user_id": "demo-google-student",
        "avatar_url": "https://lh3.googleusercontent.com/a/demo-student",
    },
    "candidate": {
        "provider": SocialAuthProvider.FACEBOOK,
        "provider_user_id": "demo-facebook-candidate",
        "avatar_url": "https://graph.facebook.com/demo-facebook-candidate/picture",
    },
}


# A `summary` names what the run gave the persona; its placeholders are filled by
# `write_demo_seed_summary`.
DEMO_USER_SPECS = (
    {
        "key": "new",
        "email": NEW_USER_EMAIL,
        "first_name": "Natalia",
        "last_name": "Nowa",
        "birth_date": date(2004, 4, 17),
        "phone": "+48 500 010 020",
        "summary": "nowe konto bez kursu, postępu teorii i płatności",
    },
    {
        "key": "student",
        "email": DEMO_USER_EMAIL,
        "first_name": "Jan",
        "last_name": "Testowy",
        "birth_date": date(1997, 5, 12),
        "phone": "+48 500 100 200",
        "summary": (
            "historia egzaminów, statystyki, aktywne błędy, propozycję jazdy, panel "
            "{school} i przykładowe powiązanie Google"
        ),
    },
    {
        "key": "theory_heavy",
        "email": THEORY_HEAVY_USER_EMAIL,
        "first_name": "Tomasz",
        "last_name": "Teoretyczny",
        "birth_date": date(1999, 10, 3),
        "phone": "+48 500 210 220",
        "summary": "{correct_answers} poprawnych i {wrong_answers} błędnych odpowiedzi w historii teorii",
    },
    {
        "key": "enrolled",
        "email": ENROLLED_USER_EMAIL,
        "first_name": "Anna",
        "last_name": "Zapisana",
        "birth_date": date(2001, 9, 21),
        "phone": "+48 500 300 400",
        "summary": "pierwszy kurs kat. B, pierwsza lekcja zaplanowana i płatność do ponowienia",
    },
    {
        "key": "paperwork",
        "email": PAPERWORK_USER_EMAIL,
        "first_name": "Karolina",
        "last_name": "Dokumenty",
        "birth_date": date(2002, 1, 19),
        "phone": "+48 500 310 320",
        "summary": "kurs B automat z dokumentami do poprawy i anulowanym terminem wewnętrznym",
    },
    {
        "key": "exam_ready",
        "email": EXAM_READY_USER_EMAIL,
        "first_name": "Michał",
        "last_name": "Gotowy",
        "birth_date": date(1998, 12, 5),
        "phone": "+48 500 410 420",
        "summary": (
            "kursant po pełnym programie jazd, z zaliczoną teorią WORD i zaplanowaną praktyką"
        ),
    },
    {
        "key": "failed_exam",
        "email": FAILED_EXAM_USER_EMAIL,
        "first_name": "Ewa",
        "last_name": "Poprawka",
        "birth_date": date(1995, 6, 24),
        "phone": "+48 500 430 440",
        "summary": (
            "kursant po nieudanym egzaminie praktycznym WORD i z pakietem jazd doszkalających"
        ),
    },
    {
        "key": "passed",
        "email": PASSED_USER_EMAIL,
        "first_name": "Piotr",
        "last_name": "Zdany",
        "birth_date": date(1994, 2, 8),
        "phone": "+48 500 500 600",
        "summary": (
            "zakończony kurs kat. B, zdane egzaminy WORD i zdane egzaminy próbne bez aktywnych "
            "błędów"
        ),
    },
    {
        "key": "owner",
        "email": OWNER_USER_EMAIL,
        "first_name": "Marta",
        "last_name": "Właścicielka",
        "birth_date": date(1986, 8, 13),
        "phone": "+48 501 010 020",
        "summary": "właścicielka {school} z pełnym dostępem, jazdami i podglądem operacji",
    },
    {
        "key": "manager",
        "email": MANAGER_USER_EMAIL,
        "first_name": "Marta",
        "last_name": "Manager",
        "birth_date": date(1988, 3, 14),
        "phone": "+48 501 100 200",
        "summary": "manager szkoły z pełnym dostępem do panelu",
    },
    {
        "key": "instructor",
        "email": INSTRUCTOR_USER_EMAIL,
        "first_name": "Adam",
        "last_name": "Instruktor",
        "birth_date": date(1985, 7, 9),
        "phone": "+48 501 300 400",
        "summary": "instruktor z lekcjami i kursantami",
    },
    {
        "key": "instructor_two_schools",
        "email": INSTRUCTOR_TWO_SCHOOLS_USER_EMAIL,
        "first_name": "Łukasz",
        "last_name": "Mobilny",
        "birth_date": date(1983, 4, 11),
        "phone": "+48 501 330 340",
        "summary": "instruktor aktywny w {school} i {secondary_school}",
    },
    {
        "key": "support",
        "email": SUPPORT_USER_EMAIL,
        "first_name": "Olga",
        "last_name": "Biuro",
        "birth_date": date(1992, 11, 2),
        "phone": "+48 501 500 600",
        "summary": "pracownik biura z ograniczonymi uprawnieniami",
    },
    {
        "key": "payments_staff",
        "email": PAYMENTS_STAFF_USER_EMAIL,
        "first_name": "Paweł",
        "last_name": "Płatności",
        "birth_date": date(1990, 5, 28),
        "phone": "+48 501 550 560",
        "summary": "staff płatności do reklamacji i ręcznych dostępów",
        "is_staff": True,
    },
    {
        "key": "candidate",
        "email": CANDIDATE_USER_EMAIL,
        "first_name": "Kamil",
        "last_name": "Kandydat",
        "birth_date": date(1996, 8, 18),
        "phone": "+48 501 700 800",
        "summary": (
            "konto z oczekującym zgłoszeniem do szkoły i przykładowym powiązaniem Facebook"
        ),
    },
    {
        "key": "reconsent",
        "email": RECONSENT_USER_EMAIL,
        "first_name": "Renata",
        "last_name": "Zgodna",
        "birth_date": date(1991, 2, 11),
        "phone": "+48 501 900 100",
        "summary": (
            "konto z zaległą zgodą na nową politykę prywatności, po zalogowaniu trafia na "
            "bramkę zgód"
        ),
    },
)

# The privacy policy version the reconsent account accepted: one behind
# `CURRENT_PRIVACY_VERSION`, so the consent gate (`/zgody`) has an account to
# show itself to. Nothing else in the demo world owes an acceptance.
OUTDATED_PRIVACY_VERSION = "1.0"


def reset_demo_users():
    """Remove the demo accounts, and everything PROTECT keeps attached to them.

    Memberships, enrollments and training documentation are `PROTECT`-guarded, so they no longer follow the account and are destroyed here, on every seed.
    """
    from apps.schools.models import CourseEnrollment, DrivingLesson, SchoolStaffMembership
    from apps.schools.services.lesson_documentation import purge_lesson_documentation

    users = get_user_model().objects.filter(
        email__in=(*DEMO_EMAILS, *DEPRECATED_DEMO_EMAILS),
    )
    purge_lesson_documentation(
        lessons=DrivingLesson.objects.filter(enrollment__user__in=users),
        enrollments=CourseEnrollment.objects.filter(user__in=users).values_list("pk", flat=True),
    )
    CourseEnrollment.objects.filter(user__in=users).delete()
    SchoolStaffMembership.objects.filter(user__in=users).delete()
    users.delete()


def create_demo_user(
    *,
    email: str,
    first_name: str,
    last_name: str,
    birth_date: date,
    phone: str,
    is_staff: bool = False,
):
    now = timezone.now()
    user = get_user_model().objects.create_user(
        email=email,
        password=DEMO_PASSWORD,
        first_name=first_name,
        last_name=last_name,
        birth_date=birth_date,
        phone=phone,
        data_confirmed_at=now,
        terms_accepted_at=now,
        privacy_accepted_at=now,
        terms_accepted_version=CURRENT_TERMS_VERSION,
        privacy_accepted_version=CURRENT_PRIVACY_VERSION,
        email_verified_at=now,
        is_staff=is_staff,
    )
    user.avatar_url = save_demo_avatar(
        user_key=email.split("@", maxsplit=1)[0],
        first_name=first_name,
        last_name=last_name,
    )
    user.save(update_fields=["avatar_url"])
    return user


def create_demo_social_accounts(users):
    now = timezone.now()
    for user_key, social_spec in DEMO_SOCIAL_ACCOUNT_SPECS.items():
        user = users[user_key]
        SocialAccount.objects.create(
            user=user,
            provider=social_spec["provider"],
            provider_user_id=social_spec["provider_user_id"],
            email=user.email,
            display_name=f"{user.first_name} {user.last_name}",
            avatar_url=social_spec["avatar_url"],
            last_login_at=now,
        )


def grant_payment_admin_group(user):
    """Put the payments account in the group its screens actually ask for.

    The permission comes with the group and the flag alone is not enough, so without this the payments account is redirected away from the two screens it exists for.
    """
    group = Group.objects.filter(name=PAYMENT_ADMIN_GROUP).first()
    if group:
        user.groups.add(group)


def create_demo_users(personas=None):
    """``personas`` maps a persona key to the first and last name a presentation profile gives it."""
    users = {}
    for spec in DEMO_USER_SPECS:
        first_name, last_name = (personas or {}).get(
            spec["key"], (spec["first_name"], spec["last_name"])
        )
        users[spec["key"]] = create_demo_user(
            email=spec["email"],
            first_name=first_name,
            last_name=last_name,
            birth_date=spec["birth_date"],
            phone=spec["phone"],
            is_staff=spec.get("is_staff", False),
        )
    # Version and timestamp move together, as the acceptance endpoint writes
    # them: an old version accepted "just now" is a pair no real account has.
    users["reconsent"].privacy_accepted_version = OUTDATED_PRIVACY_VERSION
    users["reconsent"].privacy_accepted_at = timezone.now() - timedelta(days=365)
    users["reconsent"].save(update_fields=["privacy_accepted_version", "privacy_accepted_at"])
    grant_payment_admin_group(users["payments_staff"])
    create_demo_social_accounts(users)
    return users


def create_demo_admin_user(*, now):
    user = get_user_model().objects.create_superuser(
        email=ADMIN_USER_EMAIL,
        password=DEMO_PASSWORD,
        first_name="Admin",
        last_name=BRAND_NAME,
        birth_date=date(1990, 1, 1),
        phone="+48 500 700 800",
        data_confirmed_at=now,
        terms_accepted_at=now,
        privacy_accepted_at=now,
        terms_accepted_version=CURRENT_TERMS_VERSION,
        privacy_accepted_version=CURRENT_PRIVACY_VERSION,
        email_verified_at=now,
    )
    user.avatar_url = save_demo_avatar(
        user_key="admin",
        first_name="Admin",
        last_name=BRAND_NAME,
    )
    user.save(update_fields=["avatar_url"])
    return user
