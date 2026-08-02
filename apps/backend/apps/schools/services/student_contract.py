"""The training contract between a school and a student (L26-LEX-02).

The act does not require a written contract — this is consumer value, not a
statutory duty, which is why the task sat at P2. What it buys is that both sides
have the same piece of paper: scope, price, what the school owes and what the
student owes.

Two honesty rules the document keeps:

* **The template is a draft until a lawyer says otherwise.** It carries its
  version and says so. A product that printed "umowa" without that line would be
  claiming a legal review nobody has done.
* **It is generated, not signed.** There is no electronic signature here; the
  document leaves room for two handwritten ones, which is what schools do today.

The financial terms come from the instalment schedule (L26-FIN-02) when one
exists, so the contract and the panel cannot disagree about what was agreed.

The document also carries the privacy notice (L26-LEX-01). The research behind
that task overturned its original framing: a driving school does not process a
student's data **on consent**. It processes it because the law obliges it to
(art. 6 ust. 1 lit. c RODO — the training register, the reports to the starosta)
and because it is performing a contract (lit. b). Asking for consent would be
worse than useless: it would suggest the student can withdraw it and have the
data erased, when art. 17 ust. 3 lit. b explicitly rules that out for records the
school must keep. So the product **informs** (art. 13) instead of collecting a
consent it would then have to honour and could not.
"""

from ..models import CourseInstallment
from ..presenters.users import get_user_display_name
from .document_templates import (
    STUDENT_CONTRACT,
    assert_required_fields,
    describe_template,
    get_template,
)

PRIVACY_NOTICE_VERSION = (
    "informacja o przetwarzaniu danych · wersja robocza v1 (2026-07) — "
    "projekt do weryfikacji prawnej"
)

# Art. 13 RODO: what the student has to be told, in the order they need it.
PRIVACY_NOTICE_POINTS = (
    "Administratorem danych jest ośrodek szkolenia kierowców wskazany w § 1.",
    "Dane przetwarzamy, aby wykonać umowę szkolenia (art. 6 ust. 1 lit. b RODO) "
    "oraz wypełnić obowiązki ciążące na ośrodku — prowadzenie książki ewidencji "
    "osób szkolonych i zgłoszenia do starosty (art. 6 ust. 1 lit. c RODO).",
    "Podanie danych jest warunkiem zawarcia umowy i rozpoczęcia szkolenia; bez "
    "nich ośrodek nie może zgłosić uczestnika ani wydać zaświadczenia.",
    "Dane z dokumentacji szkolenia przechowujemy przez okres wymagany przepisami "
    "(książka ewidencji osób szkolonych — 10 lat).",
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
    }

    assert_required_fields(template, payload)
    return payload
