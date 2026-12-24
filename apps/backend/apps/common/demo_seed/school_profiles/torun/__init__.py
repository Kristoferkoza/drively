"""Invented Toruń driving schools for the demo: names, addresses, contacts and prices are made up."""

from __future__ import annotations

from typing import Any

from .auto_szkola_flisak import AUTO_SZKOLA_FLISAK_SCHOOL
from .centrum_wiatrak import CENTRUM_WIATRAK_SCHOOL
from .osk_baszta import OSK_BASZTA_SCHOOL
from .osk_jesion import OSK_JESION_SCHOOL
from .osk_koga import OSK_KOGA_SCHOOL
from .osk_piernik import OSK_PIERNIK_SCHOOL
from .osk_przeslo import OSK_PRZESLO_SCHOOL
from .osk_spichlerz import OSK_SPICHLERZ_SCHOOL
from .szkola_jazdy_jaskolka import SZKOLA_JAZDY_JASKOLKA_SCHOOL
from .szkola_jazdy_moto_dab import SZKOLA_JAZDY_MOTO_DAB_SCHOOL
from .szkola_jazdy_rosa import SZKOLA_JAZDY_ROSA_SCHOOL
from .szkola_jazdy_wiklina import SZKOLA_JAZDY_WIKLINA_SCHOOL

TORUN_SCHOOLS: list[dict[str, Any]] = [
    SZKOLA_JAZDY_ROSA_SCHOOL,
    OSK_JESION_SCHOOL,
    OSK_KOGA_SCHOOL,
    OSK_SPICHLERZ_SCHOOL,
    OSK_PIERNIK_SCHOOL,
    OSK_BASZTA_SCHOOL,
    AUTO_SZKOLA_FLISAK_SCHOOL,
    SZKOLA_JAZDY_JASKOLKA_SCHOOL,
    SZKOLA_JAZDY_WIKLINA_SCHOOL,
    OSK_PRZESLO_SCHOOL,
    SZKOLA_JAZDY_MOTO_DAB_SCHOOL,
    CENTRUM_WIATRAK_SCHOOL,
]

__all__ = [
    "AUTO_SZKOLA_FLISAK_SCHOOL",
    "CENTRUM_WIATRAK_SCHOOL",
    "OSK_BASZTA_SCHOOL",
    "OSK_JESION_SCHOOL",
    "OSK_KOGA_SCHOOL",
    "OSK_PIERNIK_SCHOOL",
    "OSK_PRZESLO_SCHOOL",
    "OSK_SPICHLERZ_SCHOOL",
    "SZKOLA_JAZDY_JASKOLKA_SCHOOL",
    "SZKOLA_JAZDY_MOTO_DAB_SCHOOL",
    "SZKOLA_JAZDY_ROSA_SCHOOL",
    "SZKOLA_JAZDY_WIKLINA_SCHOOL",
    "TORUN_SCHOOLS",
]
