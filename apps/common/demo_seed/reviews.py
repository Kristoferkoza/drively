from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP

from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolReview, SchoolReviewStatus


REVIEW_BLUEPRINTS = {
    "auto_start": {
        "public": [
            ("Anna K.", 5, "Świetne przygotowanie do jazdy po centrum i spokojne tłumaczenie błędów."),
            ("Michał B.", 5, "Dużo wolnych terminów popołudniowych i bardzo dobry kontakt z biurem."),
            ("Klaudia R.", 4, "Instruktorzy konkretni, a samochody podobne do tych używanych na egzaminie."),
            ("Piotr W.", 5, "Najbardziej pomogły mi jazdy po trasach przy WORD Odlewnicza."),
            ("Natalia M.", 4, "Dobry harmonogram kursu, chociaż czasem trzeba było poczekać na sobotni termin."),
            ("Tomasz Z.", 5, "Po każdej jeździe dostawałem jasne wskazówki, co poprawić."),
            ("Julia P.", 5, "Bardzo cierpliwe podejście do osób, które zaczynają od zera."),
            ("Kamil N.", 4, "Plac manewrowy dobrze przygotowany, a materiały online były przydatne."),
            ("Ewa S.", 5, "Egzamin praktyczny zdałam za pierwszym razem po jazdach doszkalających."),
            ("Marcin L.", 3, "Kurs był dobry, ale kilka terminów zostało przełożonych."),
            ("Oliwia J.", 5, "Duży plus za jazdy wieczorne i powtórkę parkowania przed egzaminem."),
            ("Patryk C.", 4, "Biuro szybko pomogło mi uporządkować dokumenty przed WORD."),
            ("Weronika T.", 5, "Instruktor dużo uwagi poświęcał obserwacji skrzyżowań i płynności jazdy."),
            ("Bartosz H.", 4, "Samochody czyste, sprawne i dobrze opisane w aplikacji."),
            ("Magda G.", 5, "Bardzo dobra szkoła do testowania pełnego flow kursanta."),
            ("Robert F.", 2, "Kontakt telefoniczny mógłby być szybszy w godzinach popołudniowych."),
            ("Zofia D.", 5, ""),
            ("Adam U.", 4, ""),
        ],
        "pending": [
            ("Kursant oczekujący A", 5, "Opinia czeka na moderację po ukończeniu kursu."),
            ("Kursant oczekujący B", 4, "Chcę jeszcze dopisać szczegóły po egzaminie."),
            ("Kursant oczekujący C", 5, ""),
        ],
        "hidden": [
            ("Ukryta opinia A", 1, "Komentarz ukryty do weryfikacji przez zespół szkoły."),
            ("Ukryta opinia B", 2, "Nieaktualna opinia z poprzedniej wersji kursu."),
        ],
    },
    "v_max": {
        "public": [
            ("Karolina W.", 5, "Bardzo szeroka oferta kategorii i dobre przygotowanie do egzaminów WORD."),
            ("Marek P.", 5, "Kurs A prowadzony konkretnie, z dużą liczbą ćwiczeń na placu."),
            ("Szymon K.", 4, "V-Max dobrze ogarnia kursy zawodowe i dokumenty dla kategorii C."),
            ("Monika S.", 5, "Manager szkoły szybko odpowiadał na pytania o harmonogram jazd."),
            ("Jakub R.", 5, "Dużo pojazdów i bezproblemowa zamiana terminu jazdy."),
            ("Paulina C.", 4, "Największy plus za jazdy po trasach egzaminacyjnych w różnych godzinach."),
            ("Wiktor A.", 5, "Instruktor od motocykla dokładnie omawiał każde ćwiczenie."),
            ("Alicja L.", 5, "Dobry kontakt z biurem i czytelne informacje o płatnościach."),
            ("Grzegorz M.", 4, "Kurs C wymagał sporo pracy, ale plan był dobrze rozpisany."),
            ("Joanna E.", 5, "Polecam osobom, które chcą testować kilka kategorii w jednej szkole."),
            ("Rafał O.", 3, "Merytorycznie dobrze, ale w sezonie robi się tłoczno na placu."),
            ("Iga Y.", 5, "Świetne jazdy doszkalające przed egzaminem praktycznym."),
            ("Damian Q.", 4, "Flota jest zróżnicowana i łatwo sprawdzić pojazdy w panelu."),
            ("Lena V.", 5, "Instruktorzy byli punktualni, a aplikacja dobrze pokazywała kolejne zajęcia."),
            ("Filip X.", 4, "Dobre miejsce do testowania workflow managera szkoły."),
            ("Nina O.", 5, ""),
            ("Maks B.", 2, "Kilka jazd zostało odwołanych przez pogodę."),
            ("Teresa I.", 5, "Bardzo dobre przygotowanie do egzaminu praktycznego."),
            ("Hubert Z.", 4, "Przydałoby się więcej terminów w soboty, ale kurs oceniam dobrze."),
            ("Kinga N.", 5, ""),
        ],
        "pending": [
            ("Kursant V-Max 1", 5, "Opinia do zatwierdzenia po zakończeniu kursu C."),
            ("Kursant V-Max 2", 4, "Czekam na wynik egzaminu, potem uzupełnię komentarz."),
            ("Kursant V-Max 3", 3, ""),
            ("Kursant V-Max 4", 5, "Opinia z panelu testowego."),
        ],
        "hidden": [
            ("Ukryta V-Max 1", 1, "Treść wymaga moderacji."),
            ("Ukryta V-Max 2", 2, "Opinia archiwalna z nieaktualnym cennikiem."),
            ("Ukryta V-Max 3", 1, "Komentarz ukryty administracyjnie."),
        ],
    },
}

STATUS_BY_GROUP = {
    "public": SchoolReviewStatus.PUBLIC,
    "pending": SchoolReviewStatus.PENDING,
    "hidden": SchoolReviewStatus.HIDDEN,
}


def create_reviews_for_school(*, school, school_key, categories, start_date):
    blueprint = REVIEW_BLUEPRINTS[school_key]
    known_authors = [
        author_name
        for review_group in blueprint.values()
        for author_name, _, _ in review_group
    ]
    SchoolReview.objects.filter(
        school=school,
        author_name__in=known_authors,
    ).delete()

    category_cycle = [categories[code] for code in categories]
    created_index = 0
    for group, reviews in blueprint.items():
        status = STATUS_BY_GROUP[group]
        for author_name, rating, comment in reviews:
            review_date = start_date - timedelta(days=created_index * 3)
            SchoolReview.objects.create(
                school=school,
                author=None,
                author_name=author_name,
                author_avatar_url="",
                category=category_cycle[created_index % len(category_cycle)],
                rating=rating,
                date=review_date,
                comment=comment,
                status=status,
            )
            created_index += 1


def refresh_review_cache(school):
    public_reviews = list(
        school.reviews.filter(status=SchoolReviewStatus.PUBLIC).only("rating")
    )
    review_count = len(public_reviews)
    rating = Decimal("0.00")
    if review_count:
        rating = (
            Decimal(sum(review.rating for review in public_reviews))
            / Decimal(review_count)
        ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    school.review_count = review_count
    school.rating = rating
    school.save(update_fields=["review_count", "rating", "updated_at"])


def create_demo_reviews(*, auto_start, v_max, now):
    categories = LicenseCategory.objects.in_bulk(
        ["A", "A1", "A2", "B", "B+E", "C", "C+E"],
        field_name="code",
    )
    create_reviews_for_school(
        school=auto_start,
        school_key="auto_start",
        categories={code: categories[code] for code in ["A1", "B", "B+E"]},
        start_date=now.date(),
    )
    create_reviews_for_school(
        school=v_max,
        school_key="v_max",
        categories={code: categories[code] for code in ["A", "A2", "B", "C", "C+E"]},
        start_date=now.date(),
    )
    refresh_review_cache(auto_start)
    refresh_review_cache(v_max)

# Public school search seed data.

REVIEW_TEMPLATES = [
    {
        "author_name": "Karolina W.",
        "rating": 5,
        "date": date(2026, 5, 12),
        "comment": "Dużo terminów jazd i bardzo konkretne przygotowanie do egzaminu.",
    },
    {
        "author_name": "Michał K.",
        "rating": 5,
        "date": date(2026, 4, 28),
        "comment": "Instruktorzy cierpliwi, a biuro szybko odpowiada na pytania o dokumenty.",
    },
    {
        "author_name": "Natalia S.",
        "rating": 4,
        "date": date(2026, 4, 9),
        "comment": "Bardzo dobre materiały online i sensowny harmonogram jazd.",
    },
    {
        "author_name": "Piotr R.",
        "rating": 5,
        "date": date(2026, 3, 22),
        "comment": "",
    },
    {
        "author_name": "Aleksandra M.",
        "rating": 3,
        "date": date(2026, 3, 3),
        "comment": "Jazdy były merytoryczne, ale kilka razy musiałam przekładać termin.",
    },
    {
        "author_name": "Tomasz B.",
        "rating": 2,
        "date": date(2026, 2, 14),
        "comment": "Kontakt z biurem mógłby być szybszy, szczególnie przed egzaminem.",
    },
    {
        "author_name": "Julia P.",
        "rating": 1,
        "date": date(2026, 1, 30),
        "comment": "Nie udało mi się dopasować terminów jazd do pracy zmianowej.",
    },
]

POSITIVE_REVIEW_COMMENTS = [
    "Instruktor spokojnie tłumaczył manewry i dawał konkretne wskazówki.",
    "Duży plus za możliwość wyboru terminów wieczornych i weekendowych.",
    "Plac manewrowy był dobrze przygotowany, a samochody czyste i sprawne.",
    "Po każdej jeździe wiedziałem, co poprawić przed kolejnym spotkaniem.",
    "Materiały online pomogły mi szybko wrócić do trudniejszych pytań z teorii.",
]

NEUTRAL_REVIEW_COMMENTS = [
    "Kurs ogólnie w porządku, ale czasem trzeba było poczekać na wolny termin.",
    "Instruktorzy pomocni, choć organizacja dokumentów mogłaby być czytelniejsza.",
    "Dobre przygotowanie do miasta, mniej jazd poza głównymi trasami egzaminacyjnymi.",
]

NEGATIVE_REVIEW_COMMENTS = [
    "Kilka jazd zostało przełożonych w ostatniej chwili.",
    "Trudno było dodzwonić się do biura w godzinach popołudniowych.",
    "Oczekiwałem dokładniejszego omówienia błędów po jazdach próbnych.",
]
