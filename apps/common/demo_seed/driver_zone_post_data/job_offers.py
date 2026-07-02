from datetime import timedelta

from apps.driver_zone.choices import (
    DriverZoneEmployerVerificationStatus,
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZonePostKind,
)


def build_demo_job_offer_posts(
    *,
    job_author,
    now,
):
    return [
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
            "employer_description": "Partner Drivingo prowadzący miejskie dostawy dla sklepów i restauracji w dużych miastach.",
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
            "job_application_deadline": (now + timedelta(days=5)).date(),
            "expires_at": now + timedelta(days=3),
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
            "employer_description": "Partner Drivingo publikujący oferty dla kierowców C+E zainteresowanych transportem międzynarodowym.",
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
    ]
