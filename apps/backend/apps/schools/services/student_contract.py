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
"""

from ..models import CourseInstallment

TEMPLATE_VERSION = (
    "umowa o szkolenie · wzór roboczy v1 (2026-07) — "
    "projekt do weryfikacji prawnej, nieoznaczony jako zgodny"
)


def build_student_contract(enrollment) -> dict:
    student = enrollment.user
    school = enrollment.school
    installments = list(CourseInstallment.objects.filter(enrollment=enrollment))

    return {
        "templateVersion": TEMPLATE_VERSION,
        "school": {
            "name": school.name,
            "city": school.city,
            "street": school.street,
            "registryNumber": school.registry_number,
            "phone": school.phone,
            "email": school.email,
        },
        "student": {
            "fullName": f"{student.first_name} {student.last_name}".strip() or student.email,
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
