from apps.driver_zone.models import DriverZoneTag

DEMO_LICENSE_CATEGORY_TAG_SLUGS = {"kat-a", "kat-b", "kat-c", "kat-c-e", "kat-d"}
DEMO_DRIVER_ZONE_TAG_LABELS = {
    "aplikowanie": "Aplikowanie",
    "bezpieczenstwo": "Bezpieczeństwo",
    "bezpieczna-jazda": "Bezpieczna jazda",
    "bledy-egzaminacyjne": "Błędy egzaminacyjne",
    "checklista": "Checklista",
    "dostawy-miejskie": "Dostawy miejskie",
    "egzamin": "Egzamin",
    "egzamin-praktyczny": "Egzamin praktyczny",
    "egzamin-teoretyczny": "Egzamin teoretyczny",
    "eksploatacja": "Eksploatacja",
    "formalnosci": "Formalności",
    "kariera": "Kariera",
    "karta-kierowcy": "Karta kierowcy",
    "kod-95": "Kod 95",
    "koszty-kursu": "Koszty kursu",
    "kurier": "Kurier",
    "kwalifikacje": "Kwalifikacje",
    "manewry": "Manewry",
    "material-pdf": "PDF",
    "material-wideo": "Wideo",
    "motocykle": "Motocykle",
    "narzedzia": "Narzędzia",
    "niezdany-egzamin": "Niezdany egzamin",
    "oc": "OC",
    "parkowanie": "Parkowanie",
    "pierwsza-jazda": "Pierwsza jazda",
    "pierwsza-praca": "Pierwsza praca",
    "pierwszy-samochod": "Pierwszy samochód",
    "pkk": "PKK",
    "plan-jazd": "Plan jazd",
    "plan-nauki": "Plan nauki",
    "plan-nauki-teorii": "Plan nauki teorii",
    "porownywarka-materialow": "Porównywarka materiałów",
    "material-premium": "Materiał premium",
    "po-egzaminie": "Po egzaminie",
    "po-zdaniu": "Po zdaniu",
    "praca-kierowcy": "Praca kierowcy",
    "przeglad": "Przegląd",
    "przewoz-osob": "Przewóz osób",
    "pytania-do-instruktora": "Pytania do instruktora",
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
