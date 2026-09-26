import pytest

from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

ACCOUNT_URL = "/api/v1/auth/account/"
CONFIRMED = {"confirmation": "USUŃ KONTO", "currentPassword": "StrongPass123!"}


def _delete_account(user):
    return authenticated_client(user).delete(ACCOUNT_URL, CONFIRMED, format="json")


def test_the_last_full_access_member_cannot_delete_their_account():
    school = create_school("OSK Ostatni Wlasciciel")
    owner = create_user("last-owner@example.com")
    create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_user("last-owner-instructor@example.com")
    create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)

    response = _delete_account(owner)

    assert response.status_code == 403
    assert response.data["codes"] == "last_full_access_account_deletion"
    assert "OSK Ostatni Wlasciciel" in response.data["detail"]
    assert "Najpierw nadaj pełny dostęp komuś innemu" in response.data["detail"]
    owner.refresh_from_db()
    assert owner.is_active is True
    assert owner.anonymized_at is None


def test_a_full_access_member_deletes_their_account_when_another_one_remains():
    school = create_school("OSK Dwoch Wlascicieli")
    owner = create_user("co-owner-a@example.com")
    create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    create_membership(create_user("co-owner-b@example.com"), school, MANAGER_WORK_PERMISSIONS)
    instructor = create_user("co-owner-instructor@example.com")
    create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)

    owner_response = _delete_account(owner)
    instructor_response = _delete_account(instructor)

    assert owner_response.status_code == 204
    assert instructor_response.status_code == 204
    owner.refresh_from_db()
    assert owner.anonymized_at is not None


def test_a_deleted_account_does_not_count_as_the_other_full_access_holder():
    school = create_school("OSK Po Usunieciu")
    first_owner = create_user("deleted-co-owner-a@example.com")
    second_owner = create_user("deleted-co-owner-b@example.com")
    create_membership(first_owner, school, MANAGER_WORK_PERMISSIONS)
    create_membership(second_owner, school, MANAGER_WORK_PERMISSIONS)

    first = _delete_account(first_owner)
    second = _delete_account(second_owner)

    assert first.status_code == 204
    assert second.status_code == 403
    assert second.data["codes"] == "last_full_access_account_deletion"
    second_owner.refresh_from_db()
    assert second_owner.is_active is True
