"""Invented Warsaw driving schools for the demo: names, addresses, contacts and prices are made up."""

from __future__ import annotations

from typing import Any

from .auto_nurt import AUTO_NURT_SCHOOL
from .auto_przelecz import AUTO_PRZELECZ_SCHOOL
from .autowera import AUTOWERA_SCHOOL
from .moto_brzeg import MOTO_BRZEG_SCHOOL
from .nadrzeczny_osrodek import (
    NADRZECZNY_OSRODEK_SCHOOL,
)
from .nauka_jazdy_klon import NAUKA_JAZDY_KLON_SCHOOL
from .osk_aleja import OSK_ALEJA_SCHOOL
from .osk_bulwar import OSK_BULWAR_SCHOOL
from .osk_dobry_bieg import OSK_DOBRY_BIEG_SCHOOL
from .osk_topola import OSK_TOPOLA_SCHOOL
from .szkola_jazdy_kompas import SZKOLA_JAZDY_KOMPAS_SCHOOL
from .szkola_nauki_jazdy_lipa import SZKOLA_NAUKI_JAZDY_LIPA_SCHOOL
from .tarvo import TARVO_SCHOOL
from .vistula_driving_school import VISTULA_DRIVING_SCHOOL_SCHOOL
from .zielona_auto_szkola import ZIELONA_AUTO_SZKOLA_SCHOOL

WARSAW_SCHOOLS: list[dict[str, Any]] = [
    AUTOWERA_SCHOOL,
    TARVO_SCHOOL,
    AUTO_NURT_SCHOOL,
    ZIELONA_AUTO_SZKOLA_SCHOOL,
    OSK_ALEJA_SCHOOL,
    OSK_BULWAR_SCHOOL,
    VISTULA_DRIVING_SCHOOL_SCHOOL,
    OSK_DOBRY_BIEG_SCHOOL,
    OSK_TOPOLA_SCHOOL,
    MOTO_BRZEG_SCHOOL,
    SZKOLA_JAZDY_KOMPAS_SCHOOL,
    SZKOLA_NAUKI_JAZDY_LIPA_SCHOOL,
    NAUKA_JAZDY_KLON_SCHOOL,
    NADRZECZNY_OSRODEK_SCHOOL,
    AUTO_PRZELECZ_SCHOOL,
]

__all__ = [
    "AUTOWERA_SCHOOL",
    "AUTO_NURT_SCHOOL",
    "AUTO_PRZELECZ_SCHOOL",
    "MOTO_BRZEG_SCHOOL",
    "NADRZECZNY_OSRODEK_SCHOOL",
    "NAUKA_JAZDY_KLON_SCHOOL",
    "OSK_ALEJA_SCHOOL",
    "OSK_BULWAR_SCHOOL",
    "OSK_DOBRY_BIEG_SCHOOL",
    "OSK_TOPOLA_SCHOOL",
    "SZKOLA_JAZDY_KOMPAS_SCHOOL",
    "SZKOLA_NAUKI_JAZDY_LIPA_SCHOOL",
    "TARVO_SCHOOL",
    "VISTULA_DRIVING_SCHOOL_SCHOOL",
    "WARSAW_SCHOOLS",
    "ZIELONA_AUTO_SZKOLA_SCHOOL",
]
