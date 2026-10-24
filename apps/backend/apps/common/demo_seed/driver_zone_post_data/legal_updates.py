from datetime import timedelta

from apps.common.brand import BRAND_NAME
from apps.driver_zone.choices import (
    DriverZoneContentFreshnessStatus,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZonePostKind,
)


def build_demo_legal_update_posts(
    *,
    editorial_author,
    now,
):
    return [
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Nowe zasady dokumentów wymaganych przed egzaminem WORD",
            "is_featured": True,
            "is_legal_alert": True,
            "legal_alert_title": "Sprawdź dokumenty przed zapisem do WORD",
            "legal_alert_summary": (
                "Zmiana jest oznaczona jako alert, bo może wpłynąć na termin egzaminu praktycznego."
            ),
            "legal_alert_expires_at": now + timedelta(days=10),
            "excerpt": (
                "Krótki przegląd dokumentów, które warto sprawdzić przed zapisem "
                "na egzamin państwowy, żeby uniknąć odwołania terminu."
            ),
            "content": (
                "Przed zapisem na egzamin państwowy kursant powinien upewnić się, "
                "że profil PKK, dane osobowe oraz wymagane orzeczenia są kompletne. "
                "Brak orzeczenia albo błąd w danych może oznaczać przesunięcie terminu."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Komunikat redakcyjny",
            "source_url": "https://www.gov.pl/web/infrastruktura",
            "legal_scope": DriverZoneLegalUpdateScope.LOCAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now + timedelta(days=7)).date(),
            "summary_for_learners": (
                "Przed zapisem na egzamin sprawdź profil PKK i dokument tożsamości, "
                "bo brak danych może oznaczać konieczność zmiany terminu."
            ),
            "summary_for_schools": (
                "Warto przypomnieć kursantom o kontroli danych przed wysłaniem ich "
                "na egzamin państwowy."
            ),
            "summary_for_instructors": (
                "Instruktor może dodać kontrolę dokumentów do rozmowy po ostatniej "
                "jeździe przed egzaminem."
            ),
            "city": "Warszawa",
            "license_category": "B",
            "tags": ["formalnosci", "word", "egzamin-praktyczny"],
            "published_at": now - timedelta(days=1, hours=2),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak działa numer PKK i kiedy trzeba go uzupełnić",
            "content_freshness_status": DriverZoneContentFreshnessStatus.NEEDS_REVIEW,
            "content_freshness_note": "Redakcja powinna sprawdzić ten poradnik przy kolejnej zmianie procesu PKK.",
            "content_last_reviewed_at": now - timedelta(days=45),
            "excerpt": (
                "Praktyczne przypomnienie, po co kursantowi profil kandydata na "
                "kierowcę i kiedy warto sprawdzić jego kompletność."
            ),
            "content": (
                "Profil kandydata na kierowcę porządkuje dane potrzebne szkole jazdy, "
                "urzędowi i ośrodkowi egzaminowania. Przed "
                "ważnymi etapami kursu warto sprawdzić poprawność danych osobowych, "
                "orzeczeń oraz kategorii prawa jazdy zapisanej w profilu."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.INFORMATIONAL,
            "effective_from": (now - timedelta(days=1)).date(),
            "summary_for_learners": (
                "PKK jest nadal podstawowym identyfikatorem kursanta, więc przed "
                "ważnymi etapami kursu sprawdź jego kompletność w szkole lub urzędzie."
            ),
            "license_category": "B",
            "tags": ["formalnosci", "word"],
            "published_at": now - timedelta(days=2, hours=3),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Egzamin teoretyczny krok po kroku",
            "excerpt": (
                "Krótki opis przebiegu egzaminu teoretycznego, czasu i sposobu "
                "przygotowania ostatniej powtórki."
            ),
            "content": (
                "Egzamin teoretyczny rozwiązujesz na komputerze w ośrodku egzaminacyjnym: "
                "32 pytania w 25 minut. Na pytanie z części podstawowej masz 20 sekund na "
                "zapoznanie się z treścią i 15 sekund na odpowiedź, w części "
                "specjalistycznej 50 sekund na całość. Weź dokument tożsamości i przyjdź "
                "przed wyznaczoną godziną."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Aktualność redakcyjna",
            "source_url": "https://www.gov.pl/web/infrastruktura/prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=4)).date(),
            "summary_for_learners": (
                "Zapamiętaj strukturę egzaminu i dokumenty, które musisz mieć przy "
                "sobie, zamiast uczyć się zasad organizacyjnych w dniu egzaminu."
            ),
            "license_category": "B",
            "tags": ["egzamin-teoretyczny", "word", "checklista"],
            "published_at": now - timedelta(days=4),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Co zrobić po zdanym egzaminie praktycznym",
            "excerpt": (
                "Najważniejsze kroki po pozytywnym wyniku: opłata, status dokumentu "
                "i bezpieczne rozpoczęcie samodzielnej jazdy."
            ),
            "content": (
                "Po zdanym egzaminie ośrodek egzaminacyjny przekazuje wynik do urzędu, "
                "który zamawia dokument. Status sprawy sprawdzisz w profilu kandydata na "
                "kierowcę, a dokument odbierzesz w urzędzie, w którym złożono wniosek."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=6)).date(),
            "summary_for_learners": (
                "Po pozytywnym wyniku zaplanuj opłatę za dokument i sprawdzaj status "
                "sprawy, zanim zaczniesz samodzielnie jeździć."
            ),
            "license_category": "B",
            "tags": ["po-egzaminie", "formalnosci", "bezpieczenstwo"],
            "published_at": now - timedelta(days=6, hours=4),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak czytać komunikaty o zmianach w egzaminach praktycznych",
            "content_freshness_status": DriverZoneContentFreshnessStatus.ARCHIVAL,
            "content_freshness_note": "Wpis wyjaśnia, jak czytać komunikaty, i nie opisuje bieżącej zmiany prawnej.",
            "content_last_reviewed_at": now - timedelta(days=60),
            "excerpt": (
                "Na co patrzeć w komunikacie o zmianie w egzaminie: kto go wydał, od "
                "kiedy obowiązuje i na jakiej podstawie."
            ),
            "content": (
                "Zmiana obowiązuje od daty wskazanej w komunikacie, nie od dnia jego "
                "publikacji. Zanim zmienisz plan nauki, sprawdź, czy komunikat wydał "
                "ośrodek egzaminacyjny, ministerstwo albo urząd i czy podaje podstawę "
                "prawną. Wpis w mediach społecznościowych bez źródła to jeszcze nie zmiana."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": f"Zasady publikacji {BRAND_NAME}",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_SCHOOLS,
            "effective_from": (now - timedelta(days=8)).date(),
            "summary_for_learners": (
                "Przy zmianach egzaminacyjnych najpierw sprawdź datę publikacji, "
                "datę obowiązywania i źródło komunikatu."
            ),
            "summary_for_schools": (
                "To przypomnienie, żeby materiały dla kursantów rozdzielały poradę "
                "redakcyjną od komunikatów urzędowych."
            ),
            "summary_for_instructors": (
                "Instruktorzy mogą wykorzystywać wpis jako checklistę rozmowy o tym, "
                "jak odróżniać plotki egzaminacyjne od potwierdzonych zmian."
            ),
            "tags": ["egzamin-praktyczny", "word"],
            "published_at": now - timedelta(days=8),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak wyrobić PKK przed kursem prawa jazdy",
            "excerpt": (
                "Przewodnik formalny po profilu kandydata na kierowcę: badania, "
                "zdjęcie, urząd i dane, które warto sprawdzić przed wyborem OSK."
            ),
            "content": (
                "Profil kandydata na kierowcę zakładasz w urzędzie przed zapisem do "
                "szkoły. Potrzebujesz orzeczenia lekarskiego, aktualnego zdjęcia i "
                "dokumentu tożsamości, a osoba niepełnoletnia także zgody rodzica lub "
                "opiekuna. Wniosek złożysz w urzędzie albo przez internet, a numer PKK "
                "podasz szkole przy zapisie."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=3)).date(),
            "summary_for_learners": (
                "Przed zapisem do szkoły przygotuj badanie, zdjęcie i dane potrzebne "
                "do profilu PKK, a potem sprawdź, czy kategoria jest poprawna."
            ),
            "summary_for_schools": (
                "Szkoła może kierować nowych kursantów do wpisu jako neutralnej "
                "checklisty startowej przed pierwszym kontaktem z biurem."
            ),
            "summary_for_instructors": (
                "Instruktorzy mogą wykorzystać wpis do wyjaśnienia, dlaczego bez "
                "poprawnego PKK nie warto odkładać formalności na ostatnią chwilę."
            ),
            "license_category": "B",
            "tags": ["formalnosci", "pkk", "checklista"],
            "published_at": now - timedelta(days=3, hours=4),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Jak zapisać się na egzamin w WORD",
            "excerpt": (
                "Krok po kroku: potwierdzenie gotowości, dokumenty, wybór terminu, "
                "opłata i sprawdzenie danych przed egzaminem państwowym."
            ),
            "content": (
                "Na egzamin państwowy zapiszesz się w WORD osobiście, telefonicznie albo "
                "przez internet, gdy szkoła potwierdzi ukończenie kursu w profilu PKK. "
                "Przy zapisie wybierasz termin i wnosisz opłatę. Zasady zmiany terminu "
                "bez utraty opłaty sprawdź w regulaminie swojego ośrodka."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/infrastruktura/prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=2)).date(),
            "summary_for_learners": (
                "Przed wyborem terminu upewnij się, że szkoła potwierdziła gotowość, "
                "dane w PKK są poprawne, a Ty znasz zasady odwołania lub zmiany terminu."
            ),
            "summary_for_schools": (
                "Biuro szkoły może używać wpisu jako neutralnej listy rzeczy do "
                "przypomnienia kursantom przed wysłaniem ich do WORD."
            ),
            "summary_for_instructors": (
                "Instruktor może dodać rozmowę o terminie i dojeździe do ostatniej "
                "jazdy kontrolnej przed egzaminem."
            ),
            "city": "Warszawa",
            "license_category": "B",
            "tags": ["formalnosci", "zapis-na-egzamin", "word"],
            "published_at": now - timedelta(days=2, hours=5),
        },
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "title": "Co zrobić po niezdanym egzaminie państwowym",
            "excerpt": (
                "Plan po wyniku negatywnym: analiza arkusza, rozmowa z "
                "instruktorem, dobór jazd dodatkowych i ponowny termin."
            ),
            "content": (
                "Po niezdanym egzaminie od razu zapisz, za co egzaminator go przerwał "
                "albo które zadania ocenił negatywnie. Z tą listą idź do instruktora, "
                "umów jazdy dodatkowe pod te sytuacje, a nowy termin w WORD wybierz, "
                "gdy błędy przestaną się powtarzać."
            ),
            "author": editorial_author,
            "author_name": f"Redakcja {BRAND_NAME}",
            "organization_name": BRAND_NAME,
            "source_label": "Poradnik redakcyjny",
            "source_url": "https://www.gov.pl/web/infrastruktura/prawo-jazdy",
            "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
            "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "effective_from": (now - timedelta(days=5)).date(),
            "summary_for_learners": (
                "Najpierw zapisz konkretny powód wyniku negatywnego, a dopiero potem "
                "dobierz jazdy dodatkowe i kolejny termin egzaminu."
            ),
            "summary_for_schools": (
                "Szkoła może proponować wpis jako punkt startowy do rozmowy z kursantem "
                "po wyniku negatywnym."
            ),
            "summary_for_instructors": (
                "Instruktor może przełożyć wynik egzaminu na dwie lub trzy sytuacje do "
                "przećwiczenia zamiast powtarzać cały kurs bez planu."
            ),
            "license_category": "B",
            "tags": ["po-egzaminie", "niezdany-egzamin", "formalnosci"],
            "published_at": now - timedelta(days=5, hours=2),
        },
    ]
