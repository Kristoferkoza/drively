from datetime import timedelta

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from apps.schools.services.readiness.exams import sync_readiness_from_exams

DEMO_EXAM_SCENARIOS = {
    "student_b": (
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.SCHEDULED,
            "scheduled_offset": timedelta(days=6, hours=2),
            "result_note": "Zaplanowany egzamin wewnętrzny z teorii po domknięciu nauki.",
        },
    ),
    "student_a": (
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=110, hours=3),
            "theory_points": 72,
            "result_note": "Historyczny egzamin wewnętrzny teoretyczny zaliczony.",
        },
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=102, hours=1),
            "practice_passed": True,
            "result_note": "Historyczny egzamin wewnętrzny praktyczny zaliczony.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=92, hours=4),
            "theory_points": 71,
            "result_note": "Egzamin teoretyczny WORD zaliczony w pierwszym terminie.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=82, hours=2),
            "practice_passed": True,
            "result_note": "Egzamin praktyczny WORD zaliczony, kurs przeniesiony do historii.",
        },
    ),
    "enrolled_b": (
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.SCHEDULED,
            "scheduled_offset": timedelta(days=21, hours=4),
            "result_note": "Orientacyjny termin egzaminu wewnętrznego po ukończeniu teorii.",
        },
    ),
    "paperwork_b": (
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.CANCELLED,
            "scheduled_offset": -timedelta(days=1, hours=5),
            "result_note": "Termin anulowany do czasu dostarczenia poprawnego PKK i orzeczenia.",
        },
    ),
    "exam_ready_b": (
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=18, hours=3),
            "theory_points": 74,
            "result_note": "Egzamin wewnętrzny teoretyczny zdany bez błędów.",
        },
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=10, hours=4),
            "practice_passed": True,
            "result_note": "Egzamin wewnętrzny praktyczny zaliczony, kursant gotowy do WORD.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=6, hours=2),
            "theory_points": 72,
            "result_note": "Teoria WORD zaliczona, można rezerwować egzamin praktyczny.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.SCHEDULED,
            "scheduled_offset": timedelta(days=9, hours=1),
            "result_note": "Zaplanowany pierwszy termin egzaminu praktycznego WORD.",
        },
    ),
    "failed_exam_b": (
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=42, hours=3),
            "theory_points": 69,
            "result_note": "Egzamin wewnętrzny teoretyczny zaliczony po dodatkowej powtórce.",
        },
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=31, hours=2),
            "practice_passed": True,
            "result_note": "Egzamin wewnętrzny praktyczny zaliczony.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=24, hours=4),
            "theory_points": 70,
            "result_note": (
                "Teoria WORD zaliczona, wynik ważny dla kolejnego terminu praktycznego."
            ),
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.FAILED,
            "scheduled_offset": -timedelta(days=8, hours=1),
            "practice_passed": False,
            "result_note": "Niepowodzenie na placu manewrowym, zalecono 10 godzin doszkalających.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.SCHEDULED,
            "scheduled_offset": timedelta(days=13, hours=2),
            "result_note": "Drugi termin praktyczny po pakiecie jazd doszkalających.",
        },
    ),
    "passed_b": (
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=64, hours=3),
            "theory_points": 73,
            "result_note": "Egzamin wewnętrzny teoretyczny zaliczony.",
        },
        {
            "kind": CourseExamKind.INTERNAL,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=55, hours=2),
            "practice_passed": True,
            "result_note": "Egzamin wewnętrzny praktyczny zaliczony.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=44, hours=4),
            "theory_points": 74,
            "result_note": "Egzamin teoretyczny WORD zdany z maksymalnym wynikiem.",
        },
        {
            "kind": CourseExamKind.STATE,
            "type": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
            "scheduled_offset": -timedelta(days=28, hours=3),
            "practice_passed": True,
            "result_note": "Egzamin praktyczny WORD zaliczony, kurs zamknięty.",
        },
    ),
}


def create_demo_course_exams(*, enrollments, manager, examiner, now):
    """``examiner`` goes on every internal exam: the exam form refuses to save one without."""
    demo_enrollments = list(enrollments.values())
    CourseExam.objects.filter(enrollment__in=demo_enrollments).delete()

    created_exams = []
    for enrollment_key, scenarios in DEMO_EXAM_SCENARIOS.items():
        enrollment = enrollments[enrollment_key]
        created_exams.extend(
            CourseExam.objects.create(
                enrollment=enrollment,
                school=enrollment.school,
                kind=scenario["kind"],
                type=scenario["type"],
                status=scenario["status"],
                scheduled_at=now + scenario["scheduled_offset"],
                theory_points=scenario.get("theory_points"),
                practice_passed=scenario.get("practice_passed"),
                result_note=scenario["result_note"],
                examiner=examiner if scenario["kind"] == CourseExamKind.INTERNAL else None,
                created_by=manager,
                updated_by=manager,
            )
            for scenario in scenarios
        )
        sync_readiness_from_exams(enrollment, updated_by=manager)

    return created_exams
