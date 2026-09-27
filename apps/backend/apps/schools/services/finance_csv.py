import csv

from django.http import HttpResponse
from django.utils import timezone

from ..models import (
    CoursePaymentStatus,
    DataSensitivity,
)
from ..sensitivity import can_export_data
from .finance_reports import build_school_finance_rows

FINANCE_CSV_COLUMNS = (
    "Kursant",
    "Email",
    "Kategoria",
    "Kurs",
    "Status",
    "Kwota brutto",
    "Zwrocono",
    "Prowizja platformy",
    "Oplata operatora",
    "Nalezne szkole",
    "Kod promocyjny",
    "Rabat",
    "Zaleglosc",
    "Data platnosci",
    "Data rozpoczecia",
)


# Characters a spreadsheet executes on open, so a student who controls a text
# field could smuggle =HYPERLINK(...) into a finance export the office opens.
_CSV_FORMULA_TRIGGERS = ("=", "+", "-", "@", "\t", "\r")


def _csv_safe(value):
    """Neutralize CSV/DDE formula injection by quoting a leading trigger.

    Only strings, because a negative amount has to stay a number for the sums to work.
    """
    if isinstance(value, str) and value and value[0] in _CSV_FORMULA_TRIGGERS:
        return "'" + value
    return value


def finance_csv_status_label(status_value):
    return dict(CoursePaymentStatus.choices).get(status_value, "Brak płatności")


def build_school_finance_csv_response(membership, params):
    """Finance export, with the personal columns held to their own ceiling.

    Granting the books is not granting the address book, so the name and e-mail are redacted rather than dropped, because a shifting column count breaks every spreadsheet reading the file.
    """
    can_export_personal = can_export_data(membership, DataSensitivity.PERSONAL, module="students")
    rows = build_school_finance_rows(membership, params)
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{membership.school.uuid}-finanse.csv"'
    response.write("\ufeff")

    writer = csv.writer(response)
    writer.writerow(FINANCE_CSV_COLUMNS)
    for row in rows:
        paid_at = row["paidAt"]
        writer.writerow(
            [
                _csv_safe(row["studentName"]) if can_export_personal else "",
                _csv_safe(row["studentEmail"]) if can_export_personal else "",
                _csv_safe(row["category"]),
                _csv_safe(row["courseLabel"]),
                finance_csv_status_label(row["status"]),
                row["amount"],
                row["refundedAmount"],
                row["platformFeeAmount"],
                row["providerFeeAmount"],
                row["sellerAmount"],
                _csv_safe(row["promotionCode"]),
                row["promotionDiscountAmount"],
                row["outstandingAmount"],
                timezone.localtime(paid_at).date().isoformat() if paid_at is not None else "",
                row["startedAt"].isoformat(),
            ]
        )
    return response
