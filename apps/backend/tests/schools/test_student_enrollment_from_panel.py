"""The office puts a learner on a course without a checkout. The hours come from the school's
price list, not the request, since the regulation ties them to the category.
"""

from datetime import date

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
    SchoolCourseOffer,
    SchoolStaffDataScope,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def _offer(school, *, theory_hours=30, practice_hours=30, price=4200):
    return SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=price,
        theory_hours=theory_hours,
        practice_hours=practice_hours,
    )


def _url(school):
    return reverse("school-student-enrollment-create", args=[school.uuid])


def _office(school, email="office@example.com", permissions=None):
    return create_membership(
        create_user(email),
        school,
        permissions if permissions is not None else OWNER_WORK_PERMISSIONS,
    )


def _payload(offer, **overrides):
    return {
        "email": "nowa.kursantka@example.com",
        "firstName": "Lena",
        "lastName": "Kowalska",
        "offerUuid": str(offer.uuid),
        "totalPrice": 3800,
        **overrides,
    }


def test_the_office_enrols_a_new_person_and_the_hours_come_from_the_offer():
    school = create_school("OSK Zapis")
    offer = _offer(school, theory_hours=30, practice_hours=32)
    office = _office(school)

    response = authenticated_client(office.user).post(_url(school), _payload(offer), format="json")

    assert response.status_code == 201
    enrollment = CourseEnrollment.objects.get(uuid=response.data["uuid"])
    assert enrollment.school_id == school.id
    assert enrollment.status == CourseEnrollmentStatus.ACTIVE
    # Nobody paid Drively for this one, and the source has to say so: it is what
    # separates a panel enrolment from a marketplace sale in every report.
    assert enrollment.source == CourseEnrollmentSource.SCHOOL_DIRECT
    # The advertised thirty hours already contain first aid, so the two are
    # carved out of one number rather than added to it.
    assert enrollment.theory_required + enrollment.first_aid_required == 30
    assert enrollment.practice_required == 32
    # The price is the one the school agreed, not the one it advertises.
    assert enrollment.total_price == 3800
    assert enrollment.branch_id is not None


def test_a_new_learner_gets_an_account_that_cannot_sign_in_yet():
    school = create_school("OSK Konto")
    offer = _offer(school)
    office = _office(school)

    authenticated_client(office.user).post(_url(school), _payload(offer), format="json")

    learner = get_user_model().objects.get(email="nowa.kursantka@example.com")
    # The person agreed to nothing, so the account records no acceptance and no
    # usable password. Giving them a way in is the invitation, deliberately not this.
    assert not learner.has_usable_password()


def test_an_offer_from_another_school_is_not_found():
    school = create_school("OSK Nasza")
    other = create_school("OSK Obca")
    office = _office(school)

    response = authenticated_client(office.user).post(
        _url(school), _payload(_offer(other)), format="json"
    )

    assert response.status_code == 404
    assert not CourseEnrollment.objects.filter(school=school).exists()


def test_reading_the_roster_is_not_enough_to_add_to_it():
    school = create_school("OSK Uprawnienia")
    offer = _offer(school)
    # An instructor sees the learners they teach and may not enrol anybody:
    # `students:view` is the reading gate, `students:manage` the writing one.
    instructor = _office(school, "instructor@example.com", INSTRUCTOR_WORK_PERMISSIONS)

    response = authenticated_client(instructor.user).post(
        _url(school), _payload(offer), format="json"
    )

    assert response.status_code == 403
    assert not CourseEnrollment.objects.filter(school=school).exists()


def test_a_stranger_with_an_account_cannot_be_attached_to_the_school():
    school = create_school("OSK Obca")
    offer = _offer(school)
    office = _office(school)
    # An existing account unrelated to this school: the roster reads name and phone off the
    # account, so attaching it would hand that identity to whoever typed the address.
    stranger = create_user("obcy@example.com", first_name="Jan", last_name="Obcy")

    response = authenticated_client(office.user).post(
        _url(school), _payload(offer, email="obcy@example.com"), format="json"
    )

    assert response.status_code == 400
    assert not CourseEnrollment.objects.filter(user=stranger).exists()
    # The refusal must not confirm whose address it is.
    assert "Jan" not in str(response.data)
    assert "Obcy" not in str(response.data)


def test_a_full_width_domain_does_not_attach_a_stranger_to_the_school():
    school = create_school("OSK Pisownia")
    offer = _offer(school)
    office = _office(school)
    stranger = create_user("obcy@example.com")
    spelled = "obcy@" + chr(0xFF45) + "xample.com"

    response = authenticated_client(office.user).post(
        _url(school), _payload(offer, email=spelled), format="json"
    )

    assert response.status_code == 400
    assert "email_already_registered" in str(response.data["codes"])
    assert not CourseEnrollment.objects.filter(user=stranger).exists()


def test_somebody_the_school_already_teaches_is_enrolled_on_a_second_course():
    school = create_school("OSK Druga kategoria")
    offer = _offer(school)
    office = _office(school)
    returning = create_user("wraca@example.com", first_name="Ewa", last_name="Nowak")
    create_enrollment(
        user=returning,
        school=school,
        category="B",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
    )

    response = authenticated_client(office.user).post(
        _url(school), _payload(offer, email="wraca@example.com"), format="json"
    )

    assert response.status_code == 201
    # No second account for an address the school already knows, and the
    # refusal above does not stand in the way of the school's own learner.
    assert get_user_model().objects.filter(email__iexact="wraca@example.com").count() == 1


def test_a_second_enrolment_on_the_same_offer_answers_with_a_sentence():
    school = create_school("OSK Drugi klik")
    offer = _offer(school)
    client = authenticated_client(_office(school).user)

    first = client.post(_url(school), _payload(offer), format="json")
    second = client.post(_url(school), _payload(offer), format="json")

    assert first.status_code == 201
    assert second.status_code == 400
    assert "course_already_active" in str(second.data["codes"])
    assert "aktywny kurs w tej ofercie" in str(second.data)
    assert (
        CourseEnrollment.objects.filter(
            user__email="nowa.kursantka@example.com",
            course_offer=offer,
            status=CourseEnrollmentStatus.ACTIVE,
        ).count()
        == 1
    )


def test_the_enrolment_records_who_created_it():
    school = create_school("OSK Ślad")
    offer = _offer(school)
    office = _office(school)

    authenticated_client(office.user).post(_url(school), _payload(offer), format="json")

    # An enrolment reaches somebody's name, phone and whole training history,
    # so the one thing it must not be is anonymous.
    assert CourseEnrollment.objects.get(school=school).created_by_id == office.user.id


def _branch_office(email="branch-office@example.com"):
    """A school with branches B1 and B2 and an office that reaches only B1."""

    school = create_school(f"OSK {email}")
    ensure_default_branch(school)
    b1 = Branch.objects.create(school=school, name="B1")
    b2 = Branch.objects.create(school=school, name="B2")
    office = create_membership(
        create_user(email),
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office.branches.set([b1])
    return school, office, b1, b2


def _learner_in(school, branch, email):
    learner = create_user(email, first_name="Ola", last_name="Zdalna")
    create_enrollment(
        user=learner,
        school=school,
        branch=branch,
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
    )
    return learner


def test_a_branch_office_cannot_attach_a_learner_known_only_to_another_branch():
    school, office, _b1, b2 = _branch_office()
    learner = _learner_in(school, b2, "b2@example.com")

    response = authenticated_client(office.user).post(
        _url(school), _payload(_offer(school), email="b2@example.com"), format="json"
    )

    assert response.status_code == 400
    assert "email_already_registered" in str(response.data["codes"])
    assert CourseEnrollment.objects.filter(user=learner).count() == 1
    assert "Ola" not in str(response.data)
    assert "Zdalna" not in str(response.data)


def test_a_branch_office_attaches_a_learner_it_already_sees_in_its_branch():
    school, office, b1, _b2 = _branch_office("b1-office@example.com")
    learner = _learner_in(school, b1, "b1@example.com")

    response = authenticated_client(office.user).post(
        _url(school), _payload(_offer(school), email="b1@example.com"), format="json"
    )

    assert response.status_code == 201
    assert CourseEnrollment.objects.filter(user=learner, branch=b1).count() == 2


def test_a_branch_office_attaches_a_member_of_the_school_staff():
    school, office, b1, _b2 = _branch_office("staff-office@example.com")
    colleague = create_user("kolega@example.com")
    create_membership(colleague, school, INSTRUCTOR_WORK_PERMISSIONS)

    response = authenticated_client(office.user).post(
        _url(school), _payload(_offer(school), email="kolega@example.com"), format="json"
    )

    assert response.status_code == 201
    assert CourseEnrollment.objects.get(user=colleague).branch == b1
