from enum import StrEnum

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.common.db_scope import (
    global_scope,
    operator_scope,
    set_current_school,
    set_current_user,
)
from apps.common.image_uploads import PROFILE_AVATAR_UPLOAD, delete_owned_media_url
from apps.common.models import fit_to_column
from apps.users.models import (
    SocialAccount,
    SocialAuthToken,
    User,
    UserLoginEvent,
    UserNotification,
)

# What replaces the person's name once the account no longer describes anybody.
# It has to read as a state rather than as a name, because it appears in staff
# lists next to real people.
ANONYMIZED_DISPLAY_NAME = "Konto usunięte"


class Erasure(StrEnum):
    """What deleting an account does to the rows behind one key to the user, or to one copy of a name or a contact."""

    # The rows go with the person: nothing the school or the platform has to keep.
    DELETE = "delete"
    # The row stays and stops naming the person: the key or the copy is cleared.
    DETACH = "detach"
    # The row stays: the school's documentation, accounting or the platform's own
    # record. The account it points at is stripped of name, contact and birth date.
    KEEP = "keep"


# Every key to a user, decided. A test walks every such key, so a new model
# pointing at a user fails until it has a line here.
ERASURE: dict[str, Erasure] = {
    "admin.LogEntry.user": Erasure.KEEP,
    "common.SupportReport.handled_by": Erasure.KEEP,
    "common.SupportReport.reporter": Erasure.DELETE,
    "driver_zone.DriverZoneCompletedEducationalMaterial.user": Erasure.DELETE,
    "driver_zone.DriverZoneLegalUpdateSubscription.user": Erasure.DELETE,
    "driver_zone.DriverZonePost.author": Erasure.DETACH,
    "driver_zone.DriverZonePost.reviewed_by": Erasure.KEEP,
    "driver_zone.DriverZonePostStatusHistory.actor": Erasure.KEEP,
    "driver_zone.DriverZoneReminder.user": Erasure.DELETE,
    "driver_zone.DriverZoneSavedEducationalMaterial.user": Erasure.DELETE,
    "driver_zone.LearnerDeclaration.user": Erasure.DELETE,
    "payments.PaymentBillingDocument.user": Erasure.KEEP,
    "payments.PaymentCheckoutSession.user": Erasure.KEEP,
    "payments.PaymentComplaint.handled_by": Erasure.KEEP,
    "payments.PaymentComplaint.user": Erasure.KEEP,
    "payments.PaymentEntitlement.granted_by": Erasure.KEEP,
    "payments.PaymentEntitlement.user": Erasure.KEEP,
    "payments.PaymentOrder.user": Erasure.KEEP,
    "payments.PaymentPromotionRedemption.user": Erasure.KEEP,
    "payments.PaymentSubscription.user": Erasure.KEEP,
    # The PKK number goes onto the school's official documentation.
    "schools.CandidateProfile.user": Erasure.KEEP,
    "schools.ContentReport.reporter": Erasure.KEEP,
    "schools.ContentReport.resolved_by": Erasure.KEEP,
    "schools.CourseChatMessage.sender": Erasure.KEEP,
    "schools.CourseChatReadState.user": Erasure.KEEP,
    "schools.CourseDocument.verified_by": Erasure.KEEP,
    "schools.CourseEnrollment.closed_by": Erasure.KEEP,
    "schools.CourseEnrollment.created_by": Erasure.KEEP,
    "schools.CourseEnrollment.user": Erasure.KEEP,
    "schools.CourseExam.created_by": Erasure.KEEP,
    "schools.CourseExam.examiner_signed_by": Erasure.KEEP,
    "schools.CourseExam.updated_by": Erasure.KEEP,
    "schools.CourseInstallment.created_by": Erasure.KEEP,
    "schools.CourseInstructorAssignmentHistory.changed_by": Erasure.KEEP,
    "schools.CoursePayment.user": Erasure.KEEP,
    "schools.CoursePracticeHoursAddition.created_by": Erasure.KEEP,
    "schools.CourseRequirementStatus.updated_by": Erasure.KEEP,
    "schools.DrivingHourBalance.user": Erasure.KEEP,
    "schools.DrivingLesson.cancelled_by": Erasure.KEEP,
    "schools.DrivingLesson.completed_by": Erasure.KEEP,
    "schools.DrivingLesson.no_show_marked_by": Erasure.KEEP,
    "schools.DrivingLesson.scheduled_backdated_by": Erasure.KEEP,
    "schools.GeneratedDocumentSnapshot.created_by": Erasure.KEEP,
    "schools.InstructorAssignmentProposal.created_by": Erasure.KEEP,
    "schools.LessonDocumentationAuditLog.actor": Erasure.KEEP,
    "schools.LessonDocumentationReminder.recipient": Erasure.KEEP,
    "schools.LessonEntryAmendment.requested_by": Erasure.KEEP,
    "schools.LessonEntryAmendment.resolved_by": Erasure.KEEP,
    "schools.LessonOfficialEntry.created_by": Erasure.KEEP,
    "schools.LessonOfficialEntry.locked_by": Erasure.KEEP,
    "schools.LessonOfficialEntry.updated_by": Erasure.KEEP,
    "schools.LessonTeachingNote.created_by": Erasure.KEEP,
    "schools.LessonTeachingNote.updated_by": Erasure.KEEP,
    "schools.OfficeTask.created_by": Erasure.KEEP,
    "schools.SchoolAnnouncement.author": Erasure.KEEP,
    "schools.SchoolCourseOffer.verified_by": Erasure.KEEP,
    "schools.SchoolLead.assigned_to": Erasure.KEEP,
    "schools.SchoolLead.status_changed_by": Erasure.KEEP,
    # The review stays with its rating; its name and avatar copy are stripped.
    "schools.SchoolReview.author": Erasure.KEEP,
    "schools.SchoolServiceOrder.user": Erasure.KEEP,
    "schools.SchoolStaffJoinRequest.reviewed_by": Erasure.KEEP,
    "schools.SchoolStaffJoinRequest.user": Erasure.KEEP,
    "schools.SchoolStaffMembership.invited_by": Erasure.KEEP,
    "schools.SchoolStaffMembership.user": Erasure.KEEP,
    "schools.SchoolStaffMembershipAudit.actor": Erasure.KEEP,
    "schools.StudentLead.handled_by": Erasure.KEEP,
    "schools.TheoryAttendance.marked_by": Erasure.KEEP,
    "schools.TheorySession.created_by": Erasure.KEEP,
    # The signer's name stays in the certificate's issued_details: it is part of the issued sheet.
    "schools.TrainingCompletionCertificate.issued_by": Erasure.KEEP,
    "schools.TrainingCompletionCertificateRefusal.requested_by": Erasure.KEEP,
    # Theory history stays for statistics: the account it hangs on names nobody.
    "theory.ExamSession.user": Erasure.KEEP,
    "theory.TheoryPracticeAnswer.user": Erasure.KEEP,
    "token_blacklist.OutstandingToken.user": Erasure.KEEP,
    "users.SocialAccount.user": Erasure.DELETE,
    "users.SocialAuthToken.user": Erasure.DELETE,
    # The sign-in stays with its time; the address and the device are cleared.
    "users.UserLoginEvent.user": Erasure.KEEP,
    "users.UserNotification.user": Erasure.DELETE,
    "users.UserNotificationPreferences.user": Erasure.KEEP,
}

_ACCOUNT = "the account row stays for the school's documentation and its own copy is overwritten"
_DELETED_ROW = "the whole row is deleted with the person"
_FORM = "a form fills no account, so a copy sent from the person's address is matched by it"
_INVOICE = "an issued invoice or receipt is accounting evidence whose content may not change"
_NOT_A_PERSON = "names a school, an organisation, a file or a field, never a person"
_PUBLISHED = "the published post stays for its readers and stops naming its author"
_REGISTER = "the register, the lesson documentation and the course closure must keep the name"
_SIGN_IN = "the person's sign-in tokens go with them; one from an unfinished signup has no account"

# Every text column named like a copy of a name or a contact, decided with why. A
# test walks every such column, so a new copy fails until it has a line here.
PERSONAL_COPIES: dict[str, tuple[Erasure, str]] = {
    "common.SupportReport.contact_email": (Erasure.DELETE, _DELETED_ROW),
    "driver_zone.DriverZonePost.author_name": (Erasure.DETACH, _PUBLISHED),
    "driver_zone.DriverZonePost.author_school_name": (Erasure.KEEP, _NOT_A_PERSON),
    "driver_zone.DriverZonePost.checked_by_name": (
        Erasure.KEEP,
        "the editors' own verification byline, tied to no account",
    ),
    "driver_zone.DriverZonePost.contact_email": (Erasure.DETACH, _PUBLISHED),
    "driver_zone.DriverZonePost.contact_phone": (Erasure.DETACH, _PUBLISHED),
    "driver_zone.DriverZonePost.organization_name": (Erasure.KEEP, _NOT_A_PERSON),
    "payments.PaymentBillingDocument.buyer_email": (Erasure.KEEP, _INVOICE),
    "payments.PaymentBillingDocument.buyer_name": (Erasure.KEEP, _INVOICE),
    "payments.PaymentBillingDocument.seller_name": (Erasure.KEEP, _NOT_A_PERSON),
    "payments.PaymentComplaint.contact_email": (
        Erasure.DETACH,
        "the complaint stays for accounting without the address it gave",
    ),
    "payments.PaymentSellerAccount.display_name": (Erasure.KEEP, _NOT_A_PERSON),
    "schools.CourseEnrollment.closed_instructor_name": (Erasure.KEEP, _REGISTER),
    "schools.CourseEnrollment.instructor_name": (Erasure.KEEP, _REGISTER),
    "schools.CourseEnrollment.instructor_phone": (
        Erasure.DETACH,
        "the register keeps an instructor's name, not their number",
    ),
    "schools.CourseEnrollment.preferred_instructor_name": (
        Erasure.KEEP,
        "the school's course record of whom the trainee asked for, like the assigned name",
    ),
    "schools.CourseEnrollment.student_name": (Erasure.KEEP, _REGISTER),
    "schools.DrivingSchool.email": (Erasure.KEEP, _NOT_A_PERSON),
    "schools.DrivingSchool.phone": (Erasure.KEEP, _NOT_A_PERSON),
    "schools.LessonEntryAmendment.field_name": (Erasure.KEEP, _NOT_A_PERSON),
    "schools.LessonOfficialEntry.instructor_name_snapshot": (Erasure.KEEP, _REGISTER),
    "schools.LessonOfficialEntry.student_name_snapshot": (Erasure.KEEP, _REGISTER),
    "schools.SchoolLead.contact_name": (Erasure.DETACH, _FORM),
    "schools.SchoolLead.email": (Erasure.DETACH, _FORM),
    "schools.SchoolLead.phone": (Erasure.DETACH, _FORM),
    "schools.SchoolLead.school_name": (Erasure.KEEP, _NOT_A_PERSON),
    "schools.SchoolReview.author_name": (
        Erasure.DETACH,
        "the review stays with its rating and stops naming its author",
    ),
    "schools.StudentLead.email": (Erasure.DELETE, _FORM),
    "schools.StudentLead.phone": (Erasure.DELETE, _FORM),
    "theory.QuestionCatalogRelease.source_file_name": (Erasure.KEEP, _NOT_A_PERSON),
    "users.EmailSuppression.email": (
        Erasure.KEEP,
        "kept so that nothing is sent again to an address that asked to stop",
    ),
    "users.SocialAccount.display_name": (Erasure.DELETE, _DELETED_ROW),
    "users.SocialAccount.email": (Erasure.DELETE, _DELETED_ROW),
    "users.SocialAuthToken.email": (Erasure.DELETE, _SIGN_IN),
    "users.SocialAuthToken.first_name": (Erasure.DELETE, _SIGN_IN),
    "users.SocialAuthToken.last_name": (Erasure.DELETE, _SIGN_IN),
    "users.User.email": (Erasure.DETACH, _ACCOUNT),
    "users.User.first_name": (Erasure.DETACH, _ACCOUNT),
    "users.User.last_name": (Erasure.DETACH, _ACCOUNT),
    "users.User.phone": (Erasure.DETACH, _ACCOUNT),
    "users.UserNotification.school_name": (Erasure.DELETE, _DELETED_ROW),
}


def _snapshot_identity(user: User) -> None:
    """Copies the name and the birth date onto the trainee's enrollments.

    The register reads both off the account and the school may not lose that book, so the copy is what lets the account be stripped.
    """
    from apps.schools.models import CourseEnrollment
    from apps.schools.presenters.users import get_user_display_name

    # The enrollment table sits behind a policy and this request has proved no
    # school, so without declaring whose rows these are the update is a silent
    # zero and the register loses the name it is required to keep.
    set_current_user(user.pk)
    display_name = fit_to_column(CourseEnrollment, "student_name", get_user_display_name(user))
    CourseEnrollment.objects.filter(user=user).update(
        student_name=display_name,
        student_birth_date=user.birth_date,
    )


def _anonymize_reviews(user: User) -> None:
    """Strips the leaving person out of the public copy their review carries.

    A review carries its own snapshot of the author's name and avatar, so without this a public page keeps showing both; the rating and comment stay.
    """
    from apps.schools.models import SchoolReview

    SchoolReview.objects.filter(author=user).update(
        author_name=ANONYMIZED_DISPLAY_NAME,
        author_avatar_url="",
    )


def _delete_social_accounts(user: User) -> None:
    """Removes the person's linked social identities entirely.

    The row carries no regulatory purpose, only what the provider handed over at login, and leaving it kept its unique key claimed, which blocked the same person from ever linking that account to a new signup.
    """
    SocialAccount.objects.filter(user=user).delete()
    SocialAuthToken.objects.filter(user=user).delete()


def _delete_support_reports(user: User) -> None:
    """Removes the person's problem reports entirely.

    A report carries no regulatory purpose and ``reporter`` is ``SET_NULL``, so leaving the row lets it outlive the account with the real address attached. One filed from the public page has no reporter, only the address, so it is matched by that; the caller runs this before overwriting it.
    """
    from apps.common.models import SupportReport

    sent_by_person = Q(reporter=user)
    # A blank address would match every report that has none.
    if user.email:
        sent_by_person |= Q(contact_email__iexact=user.email)
    SupportReport.objects.filter(sent_by_person).delete()


def _erase_form_leads(user: User) -> None:
    """Deletes the person's inquiries to schools and strips their enquiry to join Drively.

    A form fills no account, so the address is the only link and the caller runs this before overwriting it; an inquiry sits behind its school's policy and the person proved no school, so the erasure acts as the operator.
    """
    from apps.schools.models import SchoolLead, StudentLead
    from apps.schools.services.school_lead_retention import strip_school_lead_contact

    # A blank address would match every inquiry left by phone alone.
    if not user.email:
        return
    with global_scope(), operator_scope():
        StudentLead.objects.filter(email__iexact=user.email).delete()
        strip_school_lead_contact(SchoolLead.objects.filter(email__iexact=user.email))


def _delete_driver_zone_rows(user: User) -> None:
    """Removes what the person kept for themselves in the driver zone.

    Declarations, reminders, law-change subscriptions and saved or finished materials document nothing for a school, and the account row stays, so its cascade never removes them.
    """
    from apps.driver_zone.models import (
        DriverZoneCompletedEducationalMaterial,
        DriverZoneLegalUpdateSubscription,
        DriverZoneReminder,
        DriverZoneSavedEducationalMaterial,
        LearnerDeclaration,
    )

    for model in (
        LearnerDeclaration,
        DriverZoneReminder,
        DriverZoneLegalUpdateSubscription,
        DriverZoneSavedEducationalMaterial,
        DriverZoneCompletedEducationalMaterial,
    ):
        model.objects.filter(user=user).delete()


def _strip_login_events(user: User) -> None:
    """Keeps when the person signed in and drops where from: an IP address is personal data on its own."""
    UserLoginEvent.objects.filter(user=user).update(
        ip_address=None,
        user_agent="",
        device="",
        location="",
    )


def _delete_notifications(user: User) -> None:
    """Removes the person's inbox: a title and a message are free text about them."""
    UserNotification.objects.filter(user=user).delete()


def _detach_driver_zone_posts(user: User) -> None:
    """Keeps the person's published posts, which others read, without their name or contact."""
    from apps.driver_zone.models import DriverZonePost

    DriverZonePost.objects.filter(author=user).update(
        author=None, author_name="", contact_email="", contact_phone=""
    )


def _strip_complaint_contact(user: User) -> None:
    """Keeps the person's payment complaints for accounting without the address they gave."""
    from apps.payments.models import PaymentComplaint

    PaymentComplaint.objects.filter(user=user).exclude(contact_email="").update(contact_email="")


def _clear_instructor_phone(user: User) -> None:
    """Clears the phone copied onto the enrollments the person teaches: the register keeps their name, not their number."""
    from apps.schools.models import CourseEnrollment, SchoolStaffMembership

    for membership in SchoolStaffMembership.objects.filter(user=user):
        # The trainees' enrollments sit behind the school scope, and the
        # person's own membership is the proof of it.
        set_current_school(membership.school_id)
        CourseEnrollment.objects.filter(assigned_instructor=membership).exclude(
            instructor_phone=""
        ).update(instructor_phone="")
    # Leaving the last school named would widen every query after this loop.
    set_current_school(None)


@transaction.atomic
def anonymize_user(user: User) -> User:
    """Strips the person from the account and releases their email address.

    The address is rewritten to a unique unroutable value, which frees the real one for the same person to sign up again while the row stays for the school's documentation, and the password becomes unusable rather than blank.
    """
    if user.anonymized_at:
        return user

    _snapshot_identity(user)
    _anonymize_reviews(user)
    _delete_social_accounts(user)
    _delete_support_reports(user)
    _erase_form_leads(user)
    _delete_driver_zone_rows(user)
    _detach_driver_zone_posts(user)
    _strip_complaint_contact(user)
    _clear_instructor_phone(user)
    _strip_login_events(user)
    _delete_notifications(user)

    # Clearing the field only stops the app linking to the photo, which stays
    # in storage under a public URL caches may already hold: the upload and
    # replace paths delete the old file the same way.
    delete_owned_media_url(
        user.avatar_url, allowed_folder=PROFILE_AVATAR_UPLOAD.folder, owner_uuid=user.uuid
    )

    now = timezone.now()
    user.email = f"usuniete-{user.uuid}@konto.invalid"
    user.first_name = ANONYMIZED_DISPLAY_NAME
    user.last_name = ""
    user.phone = ""
    user.birth_date = None
    user.avatar_url = ""
    user.is_active = False
    user.anonymized_at = now
    user.set_unusable_password()
    user.save(
        update_fields=[
            "email",
            "first_name",
            "last_name",
            "phone",
            "birth_date",
            "avatar_url",
            "is_active",
            "anonymized_at",
            "password",
        ],
    )

    return user
