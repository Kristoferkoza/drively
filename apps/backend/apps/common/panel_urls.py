"""Addresses of web screens, built in one place.

Notifications and reminders carry a link into the web panel, and until now every
sender wrote that link by hand. The audit of 2026-08-07 found what hand-written
addresses drift into: seven builders keyed the school by ``uuid`` while the web
routes are keyed by ``slug``, two of them also pointed at paths that do not exist
(``/szkoly/{x}/ogloszenia`` and ``/szkoly/{x}/dokumenty``, both answering 404),
and one - ``weekly_analytics_report`` - already did it correctly, so the codebase
disagreed with itself.

The web keeps its own registry in ``apps/web/src/lib/routes/`` and that is the
source of truth. This module mirrors the entries the backend links to. When a web
route moves, both sides change, and ``tests/common/test_panel_urls.py`` is what
makes the mirror visible rather than silently stale.

**Schools are addressed by slug, never by uuid.** The API accepts both on purpose
(``build_school_lookup``, L26-STD-03: mobile sends the uuid it stores), but the
web panel answers to the slug alone, so a link built from a uuid is a dead link.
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

    Keyed by the enrollment, not the lesson: the web has no per-lesson screen for
    a student. The reminder used to point at ``/moje-kursy/jazdy/{lesson_uuid}``,
    which is not a route at all - 165 of the 1164 notifications in the demo
    database led there, and every one of them answered "Nie znaleziono strony".
    """
    return f"/moje-kursy/{enrollment.uuid}/jazdy"


def student_course_chat_url(enrollment) -> str:
    return f"/moje-kursy/{enrollment.uuid}/wiadomosci"
