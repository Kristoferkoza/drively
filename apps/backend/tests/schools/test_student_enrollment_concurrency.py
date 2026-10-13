"""Two offices entering the same new address at once: the second insert of the account loses
the unique email race, and that must read as the course the first one created, not as a 500.
PostgreSQL only.
"""

import threading

import pytest
from django.contrib.auth import get_user_model
from django.db import connection, connections
from django.urls import reverse
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.schools.models import CourseEnrollment, SchoolCourseOffer
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services import student_enrollment
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = [
    # serialized_rollback keeps the restore in tests/conftest.py consistent, since the flush
    # after a transactional test also empties what the data migrations wrote.
    pytest.mark.django_db(transaction=True, serialized_rollback=True),
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="the unique email race needs two real transactions; SQLite serialises writers",
    ),
]

EMAIL = "rownolegla.kursantka@example.com"


def test_two_concurrent_enrolments_of_one_new_email_give_one_course_and_a_polish_400(
    monkeypatch,
):
    category, _ = LicenseCategory.objects.get_or_create(
        code="B",
        defaults={
            "name": "Kategoria B",
            "description": "Prawo jazdy kategorii B",
            "min_age_years": 18,
        },
    )
    school = create_school("OSK Równoległy Zapis")
    office = create_user("parallel-office@example.com")
    create_membership(office, school, MANAGER_WORK_PERMISSIONS)
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )
    url = reverse("school-student-enrollment-create", args=[school.uuid])
    payload = {
        "email": EMAIL,
        "firstName": "Lena",
        "lastName": "Kowalska",
        "offerUuid": str(offer.uuid),
        "totalPrice": 3800,
        "startedAt": timezone.localdate().isoformat(),
    }

    # Both requests have looked the address up and found nothing before either inserts it.
    barrier = threading.Barrier(2)
    create_account = student_enrollment.ensure_learner_account

    def ensure_after_both_looked(**fields):
        barrier.wait(timeout=10)
        return create_account(**fields)

    monkeypatch.setattr(student_enrollment, "ensure_learner_account", ensure_after_both_looked)

    responses = []
    responses_lock = threading.Lock()

    def enrol():
        try:
            response = authenticated_client(office).post(url, payload, format="json")
            with responses_lock:
                responses.append(response)
        finally:
            connections.close_all()

    threads = [threading.Thread(target=enrol) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=30)

    assert sorted(response.status_code for response in responses) == [201, 400]
    refused = next(response for response in responses if response.status_code == 400)
    assert "course_already_active" in str(refused.data)
    assert get_user_model().objects.filter(email__iexact=EMAIL).count() == 1
    assert CourseEnrollment.objects.filter(school=school, user__email__iexact=EMAIL).count() == 1
