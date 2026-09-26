"""Addresses of web screens, built in one place.

The web keeps its own registry and is the source of truth, this mirrors the entries the backend links to, and ``tests/common/test_panel_urls.py`` is what makes the mirror visible rather than silently stale. Schools are addressed by slug, never by uuid: the API accepts both, the panel answers to the slug alone.
"""

from __future__ import annotations

# --- panel szkoły ---------------------------------------------------------


def school_dashboard_url(school) -> str:
    return f"/szkoly/{school.slug}"


def school_analytics_url(school) -> str:
    return f"/szkoly/{school.slug}/analityka"


def school_announcements_url(school) -> str:
    return f"/szkoly/{school.slug}/szkola/ogloszenia"


def school_student_documents_url(school) -> str:
    return f"/szkoly/{school.slug}/kursanci/dokumenty"


def school_staff_requests_url(school) -> str:
    return f"/szkoly/{school.slug}/pracownicy/oczekujacy"


def school_upcoming_lessons_url(school) -> str:
    return f"/szkoly/{school.slug}/lekcje/nadchodzace"


def school_outstanding_documentation_url(school) -> str:
    return f"/szkoly/{school.slug}/lekcje/do-uzupelnienia"


def school_student_instructor_url(enrollment) -> str:
    return f"/szkoly/{enrollment.school.slug}/kursanci/{enrollment.uuid}/instruktor"


def school_course_chat_url(enrollment) -> str:
    return f"/szkoly/{enrollment.school.slug}/wiadomosci/{enrollment.uuid}"


# --- strefa kursanta ------------------------------------------------------


def student_course_url(enrollment) -> str:
    return f"/moje-kursy/{enrollment.uuid}"


def student_course_lessons_url(enrollment) -> str:
    """Where a lesson reminder sends the student.

    Keyed by the enrollment rather than the lesson, the web having no per-lesson screen for a student.
    """
    return f"/moje-kursy/{enrollment.uuid}/jazdy"


def student_course_exams_url(enrollment) -> str:
    return f"/moje-kursy/{enrollment.uuid}/egzaminy"


def student_course_review_url(enrollment) -> str:
    """The exams tab, which carries the review form next to the results."""
    return f"/moje-kursy/{enrollment.uuid}/egzaminy"


def student_course_chat_url(enrollment) -> str:
    return f"/moje-kursy/{enrollment.uuid}/wiadomosci"
