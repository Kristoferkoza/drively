"""The Django admin does not edit a status, an amount or a payment or expiry date: a service writes
them with its trail (an audit row, an amendment, the operator's event), which an admin form skips.
ADMIN_EDITABLE names the fields the team does move here, each with its reason."""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib import admin
from django.contrib.auth import get_user_model
from django.forms import MultiWidget
from django.test import Client, RequestFactory
from django.urls import reverse
from django.utils import timezone

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    DrivingLessonStatus,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
)
from tests.helpers.schools import create_lesson_fixture
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

ADMIN_EDITABLE = {
    ("common.SupportReport", "status"): "the team works support reports here (support-reports.md)",
    ("schools.SchoolLead", "status"): "the sales pipeline is worked in this admin and nowhere else",
    ("users.UserNotification", "status"): "the tone a notification is shown in, not a lifecycle",
    ("schools.SchoolCourseOffer", "verified_at"): "Drively verifies an offer here (finances.md)",
}
GUARDED_DATES = {
    "paid_at",
    "refunded_at",
    "verified_at",
    "locked_at",
    "expires_at",
    "current_period_end",
}


def _guarded(name):
    return (
        name in ("status", "amount")
        or name.endswith("_amount")
        or name in ("purchased_units", "used_units")
        or name in GUARDED_DATES
    )


def _superuser_request():
    request = RequestFactory().get("/admin/")
    request.user = get_user_model()(email="gate@example.com", is_staff=True, is_superuser=True)
    return request


def _editable_fields(model_admin, request):
    if not (model_admin.has_add_permission(request) or model_admin.has_change_permission(request)):
        return
    for name in model_admin.get_form(request).base_fields:
        yield model_admin.model, name
    for inline in model_admin.get_inline_instances(request):
        for name in inline.get_formset(request).form.base_fields:
            yield inline.model, name


# Building every form also builds URL fields that predate the Django 6 scheme default.
@pytest.mark.filterwarnings("ignore::django.utils.deprecation.RemovedInDjango60Warning")
def test_no_admin_form_edits_a_field_a_service_changes_with_its_trail():
    request = _superuser_request()

    editable = {
        (model._meta.label, name)
        for model_admin in admin.site._registry.values()
        for model, name in _editable_fields(model_admin, request)
        if _guarded(name)
    }

    assert editable == set(ADMIN_EDITABLE)


@pytest.fixture
def admin_client():
    client = Client()
    client.force_login(create_user("admin-gate@example.com", is_staff=True, is_superuser=True))
    return client


def _save_in_admin(client, obj, **changes):
    """Post the object's change form as the admin renders it, with `changes` on top."""
    form = admin.site._registry[type(obj)].get_form(_superuser_request(), obj)(instance=obj)
    data = {}
    for name, field in form.fields.items():
        value = form[name].value()
        widget = getattr(field.widget, "widget", field.widget)
        if isinstance(widget, MultiWidget):
            parts = enumerate(widget.decompress(value))
            data.update({f"{name}_{index}": part for index, part in parts if part is not None})
        elif value is not None and value is not False:
            data[name] = value
    data.update(changes)
    opts = obj._meta
    return client.post(
        reverse(f"admin:{opts.app_label}_{opts.model_name}_change", args=[obj.pk]), data
    )


def test_an_admin_save_keeps_the_lesson_status(admin_client):
    lesson = create_lesson_fixture()[-1]

    response = _save_in_admin(
        admin_client, lesson, status=DrivingLessonStatus.COMPLETED, start_location="Plac manewrowy"
    )

    assert response.status_code == 302, response.content.decode()
    lesson.refresh_from_db()
    assert lesson.start_location == "Plac manewrowy"
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    assert lesson.completed_at is None


def test_an_admin_save_keeps_the_course_document_status(admin_client):
    enrollment = create_lesson_fixture()[3]
    document = CourseDocument.objects.create(
        enrollment=enrollment, type="PKK", status=CourseDocumentStatus.RECEIVED
    )

    response = _save_in_admin(
        admin_client,
        document,
        status=CourseDocumentStatus.ACCEPTED,
        document_number="PKK/2026/7",
    )

    assert response.status_code == 302, response.content.decode()
    document.refresh_from_db()
    assert document.document_number == "PKK/2026/7"
    assert document.status == CourseDocumentStatus.RECEIVED
    assert document.verified_at is None


def _signed_entry(locked=False):
    _, _, school, enrollment, _, lesson = create_lesson_fixture()
    now = timezone.now()
    return LessonOfficialEntry.objects.create(
        lesson=lesson,
        school=school,
        enrollment=enrollment,
        category_snapshot="B",
        lesson_date=timezone.localtime(lesson.starts_at).date(),
        started_at=lesson.starts_at,
        ended_at=lesson.starts_at + timedelta(minutes=90),
        duration_minutes=90,
        practice_units=Decimal("2.00"),
        status=LessonOfficialEntryStatus.LOCKED if locked else LessonOfficialEntryStatus.SIGNED,
        instructor_signed_at=now,
        student_signed_at=now,
        locked_at=now if locked else None,
    )


@pytest.mark.parametrize("locked", [True, False], ids=["locked", "signed"])
def test_a_signed_entry_is_read_only_in_admin(admin_client, locked):
    entry = _signed_entry(locked)
    locked_at = entry.locked_at

    changed = _save_in_admin(
        admin_client, entry, locked_at_0="", locked_at_1="", duration_minutes=45
    )
    deleted = admin_client.post(
        reverse("admin:schools_lessonofficialentry_delete", args=[entry.pk]), {"post": "yes"}
    )

    assert changed.status_code == 403
    assert deleted.status_code == 403
    entry.refresh_from_db()
    assert entry.locked_at == locked_at
    assert entry.duration_minutes == 90


@pytest.mark.parametrize(
    "status",
    [LessonEntryAmendmentStatus.PENDING, LessonEntryAmendmentStatus.APPROVED],
    ids=["pending", "resolved"],
)
def test_an_amendment_is_read_only_in_admin(admin_client, status):
    entry = _signed_entry()
    resolved_at = None if status == LessonEntryAmendmentStatus.PENDING else timezone.now()
    amendment = LessonEntryAmendment.objects.create(
        official_entry=entry,
        school=entry.school,
        lesson=entry.lesson,
        status=status,
        field_name="kilometers",
        field_label="Kilometry",
        old_value_hash="a" * 64,
        new_value="12.0",
        reason="Pomyłka w przebiegu.",
        resolved_at=resolved_at,
    )
    url = reverse("admin:schools_lessonentryamendment_change", args=[amendment.pk])

    viewed = admin_client.get(url)
    added = admin_client.get(reverse("admin:schools_lessonentryamendment_add"))
    changed = _save_in_admin(
        admin_client, amendment, new_value="120.0", resolved_at_0="", resolved_at_1=""
    )
    deleted = admin_client.post(
        reverse("admin:schools_lessonentryamendment_delete", args=[amendment.pk]), {"post": "yes"}
    )

    assert viewed.status_code == 200
    assert (added.status_code, changed.status_code, deleted.status_code) == (403, 403, 403)
    amendment.refresh_from_db()
    assert amendment.new_value == "12.0"
    assert amendment.resolved_at == resolved_at
