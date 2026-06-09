from apps.driver_zone.models import DriverZoneTag

DEMO_LICENSE_CATEGORY_TAG_SLUGS = {"kat-a", "kat-b", "kat-c", "kat-c-e", "kat-d"}
DEMO_DRIVER_ZONE_TAG_LABELS = {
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


def get_demo_driver_zone_tags(slugs: list[str]):
    return [
        DriverZoneTag.objects.get_or_create(
            slug=slug,
            defaults={"label": DEMO_DRIVER_ZONE_TAG_LABELS[slug]},
        )[0]
        for slug in slugs
    ]


def remove_legacy_license_category_tags():
    DriverZoneTag.objects.filter(slug__in=DEMO_LICENSE_CATEGORY_TAG_SLUGS).delete()
