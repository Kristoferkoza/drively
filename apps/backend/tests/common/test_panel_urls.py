"""Links into the web panel are addressed by slug and point at routes that exist.

The audit of 2026-08-07 found seven senders writing these addresses by hand: all
seven keyed the school by uuid while the web routes are keyed by slug, and two
also aimed at paths that do not exist. 165 of the 1164 notifications in the demo
database answered "Nie znaleziono strony".

These tests pin the shape rather than the wording, so the failure message says
what broke: a uuid where a slug belongs, or a path the web does not serve.
"""

from types import SimpleNamespace

import pytest

from apps.common import panel_urls

# Mirrors apps/web/src/lib/routes/schools.ts and my-courses.ts. When a web route
# moves, this list is the second half of the change.
CANONICAL_SCHOOL_PATHS = {
    "": "dashboard",
    "/analityka": "analytics",
    "/szkola/ogloszenia": "announcements",
    "/kursanci/dokumenty": "documents",
    "/pracownicy/oczekujacy": "staffRequests",
    "/lekcje/nadchodzace": "lessonTab(nadchodzace)",
    "/lekcje/do-uzupelnienia": "lessonTab(do-uzupelnienia)",
}

_SCHOOL = SimpleNamespace(slug="warszawa-autowera", uuid="ddf16963-8ae6-4110-b21e-9e98d5fa7a8c")
_ENROLLMENT = SimpleNamespace(uuid="ae2d170a-e916-4c95-9f8f-ab1eee69071a", school=_SCHOOL)

_SCHOOL_BUILDERS = [
    panel_urls.school_dashboard_url,
    panel_urls.school_analytics_url,
    panel_urls.school_announcements_url,
    panel_urls.school_student_documents_url,
    panel_urls.school_staff_requests_url,
    panel_urls.school_upcoming_lessons_url,
    panel_urls.school_outstanding_documentation_url,
]

_ENROLLMENT_BUILDERS = [
    panel_urls.school_student_instructor_url,
    panel_urls.school_course_chat_url,
    panel_urls.student_course_url,
    panel_urls.student_course_lessons_url,
    panel_urls.student_course_chat_url,
]


@pytest.mark.parametrize("build", _SCHOOL_BUILDERS)
def test_school_link_uses_the_slug_not_the_uuid(build):
    url = build(_SCHOOL)
    assert _SCHOOL.slug in url
    # The web panel answers to the slug alone. The API accepts both on purpose
    # (build_school_lookup, L26-STD-03), which is exactly why a link built from
    # the uuid looks fine in code and dies in a browser.
    assert _SCHOOL.uuid not in url, f"{build.__name__} still addresses the school by uuid"


@pytest.mark.parametrize("build", _ENROLLMENT_BUILDERS)
def test_enrollment_link_never_carries_the_school_uuid(build):
    assert _SCHOOL.uuid not in build(_ENROLLMENT)


def test_school_links_cover_the_canonical_paths():
    """Every school link lands on a path the web actually serves."""
    built = {build(_SCHOOL).removeprefix(f"/szkoly/{_SCHOOL.slug}") for build in _SCHOOL_BUILDERS}
    assert built == set(CANONICAL_SCHOOL_PATHS)


def test_lesson_reminder_points_at_the_course_not_a_bare_lesson():
    """/moje-kursy/jazdy/{lesson_uuid} was never a route; the course one is."""
    url = panel_urls.student_course_lessons_url(_ENROLLMENT)
    assert url == f"/moje-kursy/{_ENROLLMENT.uuid}/jazdy"
    assert not url.startswith("/moje-kursy/jazdy/")
