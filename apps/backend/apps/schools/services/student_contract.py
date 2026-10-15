"""The training contract between a school and a student: consumer value, not a duty.

The template says it is a draft and leaves room for two handwritten signatures, and its financial terms come from the instalment schedule so the two cannot disagree. The privacy notice informs under art. 13 rather than asking for a consent the school could not honour: it processes under lit. b and lit. c, and art. 17 ust. 3 lit. b rules erasure out for records it must keep.
"""

from ..models import CourseInstallment
from ..presenters.users import get_user_display_name
from .document_templates import (
    STUDENT_CONTRACT,
    assert_required_fields,
    describe_template,
    get_template,
)
from .installments import build_installment_summary

PRIVACY_NOTICE_VERSION = (
    "informacja o przetwarzaniu danych · wersja robocza v1 (2026-07), "
    "projekt do weryfikacji prawnej"
)

# Art. 13 RODO: what the student has to be told, in the order they need it.
PRIVACY_NOTICE_POINTS = (
    "Administratorem danych jest ośrodek szkolenia kierowców wskazany w § 1.",
    "Dane przetwarzamy, aby wykonać umowę szkolenia (art. 6 ust. 1 lit. b RODO) "
    "oraz wypełnić obowiązki ciążące na ośrodku, prowadzenie książki ewidencji "
    "osób szkolonych i zgłoszenia do starosty (art. 6 ust. 1 lit. c RODO).",
    "Podanie danych jest warunkiem zawarcia umowy i rozpoczęcia szkolenia; bez "
    "nich ośrodek nie może zgłosić uczestnika ani wydać zaświadczenia.",
    "Dane z dokumentacji szkolenia przechowujemy przez okres wymagany przepisami "
    "(książka ewidencji osób szkolonych, 10 lat).",
    "Przysługuje prawo dostępu do danych, ich sprostowania, ograniczenia "
    "przetwarzania oraz wniesienia skargi do Prezesa Urzędu Ochrony Danych "
    "Osobowych.",
    "Prawo do usunięcia danych nie obejmuje dokumentacji, którą ośrodek ma "
    "obowiązek przechowywać (art. 17 ust. 3 lit. b RODO).",
)


def build_student_contract(enrollment) -> dict:
    student = enrollment.user
    school = enrollment.school
    installments = list(CourseInstallment.objects.filter(enrollment=enrollment))
    summary = build_installment_summary(enrollment, installments=installments)
    template = get_template(STUDENT_CONTRACT)

    payload = {
        "template": describe_template(template),
        "templateVersion": template.version_label,
        "privacyNoticeVersion": PRIVACY_NOTICE_VERSION,
        "privacyNoticePoints": list(PRIVACY_NOTICE_POINTS),
        "school": {
            "name": school.name,
            "city": school.city,
            "street": school.street,
            "registryNumber": school.registry_number,
            "phone": school.phone,
            "email": school.email,
        },
        "student": {
            "fullName": get_user_display_name(student),
            "birthDate": student.birth_date,
            "email": student.email,
            "phone": student.phone,
        },
        "course": {
            "category": enrollment.category,
            "courseLabel": enrollment.course_label,
            "startedAt": enrollment.started_at,
            "theoryRequired": enrollment.theory_required,
            "firstAidRequired": enrollment.first_aid_required,
            "practiceRequired": enrollment.practice_required,
            "totalPrice": enrollment.total_price,
        },
        # Empty when the school did not agree a schedule: the contract then
        # states the price and stays silent about instalments rather than
        # inventing terms nobody agreed to.
        "installments": [
            {
                "amount": item.amount,
                "dueOn": item.due_on,
                "note": item.note,
            }
            for item in installments
        ],
        "scheduledAmount": summary["scheduledAmount"],
        "unscheduledAmount": summary["unscheduledAmount"],
    }

    assert_required_fields(template, payload)
    return payload
