import uuid
from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import (
    CourseClosureReason,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
    CourseInstructorAssignmentHistoryAction,
    CourseTheoryMode,
    DataSensitivity,
    InstructorAssignmentProposalReason,
    InstructorAssignmentProposalStatus,
)


class CourseEnrollment(models.Model):
    """One trained person in one school - also their row in the record book.

    § 18 keeps the register ten years, far longer than the lesson card, so this row outlives the official entries and `user` is ``PROTECT``.
    """

    # Two floors, like every table holding paperwork: the row level policy
    # inside a request, this manager outside one, where a global read says so.
    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        "schools.SchoolCourseOffer",
        related_name="course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    course_variant = models.ForeignKey(
        "schools.SchoolCourseVariant",
        related_name="course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_enrollments",
        on_delete=models.PROTECT,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="course_enrollments",
        on_delete=models.CASCADE,
    )
    # Denormalized "home branch" (oddział macierzysty): a student
    # belongs to exactly one branch. Nullable during rollout; PROTECT keeps a
    # referenced branch alive.
    branch = models.ForeignKey(
        "schools.Branch",
        related_name="course_enrollments",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    category = models.CharField(max_length=16)
    course_label = models.CharField(max_length=120, blank=True)
    status = models.CharField(
        max_length=20,
        choices=CourseEnrollmentStatus.choices,
        default=CourseEnrollmentStatus.ACTIVE,
    )
    # Where this student came from, server-set because an attribution the
    # measured party can edit measures nothing, and defaulting to the school's
    # own channel so a forgetful path counts as leakage rather than as a sale.
    source = models.CharField(
        max_length=20,
        choices=CourseEnrollmentSource.choices,
        default=CourseEnrollmentSource.SCHOOL_DIRECT,
        db_index=True,
    )
    # Who put this person on the course, when a person did: an enrolment
    # reaches a name, a phone and a training history, so it is not anonymous.
    # Null for a checkout, where the learner enrolled themselves.
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    preferred_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="preferred_course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    preferred_instructor_name = models.CharField(max_length=255, blank=True)
    assigned_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="assigned_course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    assigned_instructor_at = models.DateTimeField(null=True, blank=True)
    instructor_assignment_note = models.CharField(max_length=255, blank=True)
    instructor_name = models.CharField(max_length=255, blank=True)
    # Filled at closing and at anonymisation, whichever comes first: the
    # register reads the name off the account, so without a copy an erasure
    # would empty a book that may not lose its entries.
    student_name = models.CharField(max_length=255, blank=True)
    student_birth_date = models.DateField(null=True, blank=True)
    instructor_phone = models.CharField(max_length=32, blank=True)
    selected_service_addons = models.JSONField(default=list, blank=True)
    theory_mode = models.CharField(
        max_length=16,
        choices=CourseTheoryMode.choices,
        default=CourseTheoryMode.ONLINE,
    )
    theory_mode_label = models.CharField(max_length=120, blank=True)
    theory_price_delta = models.IntegerField(default=0)
    total_price = models.PositiveIntegerField(default=0)
    # What the learner had already paid before this school moved in, in whole
    # zloty. Not a payment: that money went through somebody else's system, so
    # booking it here would put last year's revenue into this year's report.
    prepaid_before_import = models.PositiveIntegerField(default=0)
    started_at = models.DateField()
    last_lesson_at = models.DateTimeField(null=True, blank=True)
    next_lesson_at = models.DateTimeField(null=True, blank=True)

    theory_done = models.PositiveSmallIntegerField(default=0)
    theory_required = models.PositiveSmallIntegerField(default=30)
    first_aid_done = models.PositiveSmallIntegerField(default=0)
    # The checkout sets this from the enrolled category, so the default only
    # covers a row created outside that path, and 0 claims no obligation rather
    # than asserting a wrong one.
    first_aid_required = models.PositiveSmallIntegerField(default=0)
    practice_done = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    practice_required = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("30.00"),
        validators=[
            MinValueValidator(Decimal("1.00")),
            MaxValueValidator(Decimal("100.00")),
        ],
    )

    # Record book, not progress. `practice_done` tracks how far the student is;
    # these carry the hours rewritten from a destroyed lesson card under
    # § 18 ust. 3, which is why they only ever grow.
    record_book_practice_minutes = models.PositiveIntegerField(default=0)
    hours_carried_over_at = models.DateTimeField(null=True, blank=True)
    # § 17 wants a register entry after training ends or is interrupted, and
    # art. 27 ust. 1 pkt 4 starts a 14-day clock there, so the moment is named
    # and the hours freeze: the counters keep moving, the register does not.
    closed_at = models.DateTimeField(null=True, blank=True)
    closure_reason = models.CharField(
        max_length=20,
        choices=CourseClosureReason.choices,
        blank=True,
    )
    closure_note = models.CharField(max_length=255, blank=True)
    closed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="closed_course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    closed_theory_hours = models.PositiveSmallIntegerField(null=True, blank=True)
    closed_practice_hours = models.DecimalField(
        max_digits=6, decimal_places=2, null=True, blank=True
    )
    # The ordinal, the instructor name and the record number freeze at closing
    # like the hours above: recomputed live, a later entry renumbered the book
    # and a reassignment rewrote an instructor into a course already finished.
    closed_ordinal = models.PositiveIntegerField(null=True, blank=True)
    closed_instructor_name = models.CharField(max_length=255, blank=True)
    closed_instructor_record_number = models.CharField(max_length=64, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("status", "-started_at", "-created_at")
        constraints = [
            # One live enrolment per person per offer, the checkout having no
            # idempotency key, so a second tab produced two active courses.
            # Resuming after a closed course still works, closure leaving ACTIVE.
            models.UniqueConstraint(
                fields=("user", "course_offer"),
                condition=models.Q(status=CourseEnrollmentStatus.ACTIVE),
                name="uniq_active_enrollment_per_offer",
            ),
        ]
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(fields=("school", "status")),
            models.Index(
                fields=("school", "assigned_instructor", "status"),
                name="course_enroll_assigned_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user} - kat. {self.category} ({self.status})"


class CourseRequirementStatus(models.Model):
    # holds the PKK number and the medical-certificate state. The spec
    # listed documents and payments but missed this one, and it is where the
    # identifier actually lives.
    data_sensitivity = DataSensitivity.PERSONAL

    enrollment = models.OneToOneField(
        CourseEnrollment,
        related_name="requirement_status",
        on_delete=models.CASCADE,
    )
    # The number and whereabouts belong to the profile, which serves a person
    # and a category and survives a change of school (§ 8); what stays here is
    # whether this course has the paperwork it needs.
    candidate_profile = models.ForeignKey(
        "schools.CandidateProfile",
        related_name="course_requirements",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    pkk_completed = models.BooleanField(default=False)
    medical_certificate_completed = models.BooleanField(default=False)
    # The office used to record "delivered" as a fact without an end, the gap
    # instructors and vehicles had already closed. Optional, because a category
    # B exam with no bounded certificate deserves no alert rather than a false.
    medical_certificate_valid_until = models.DateField(null=True, blank=True)
    guardian_consent_completed = models.BooleanField(default=False)
    psychological_certificate_completed = models.BooleanField(default=False)
    theory_completed = models.BooleanField(default=False)
    theory_passed_in_word = models.BooleanField(default=False)
    first_aid_completed = models.BooleanField(default=False)
    internal_exam_required = models.BooleanField(default=True)
    internal_theory_exam_passed = models.BooleanField(default=False)
    internal_practical_exam_passed = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="updated_course_requirements",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "course requirement status"
        verbose_name_plural = "course requirement statuses"
        indexes = [
            models.Index(fields=("enrollment",), name="course_req_enroll_idx"),
        ]

    def __str__(self) -> str:
        return f"Requirements for {self.enrollment}"


class InstructorAssignmentProposal(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        CourseEnrollment,
        related_name="instructor_assignment_proposals",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="instructor_assignment_proposals",
        on_delete=models.CASCADE,
    )
    proposed_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="proposed_instructor_assignments",
        on_delete=models.CASCADE,
    )
    previous_preferred_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="assignment_proposals_as_previous_preference",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    previous_assigned_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="assignment_proposals_as_previous_assignment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_instructor_assignment_proposals",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=20,
        choices=InstructorAssignmentProposalStatus.choices,
        default=InstructorAssignmentProposalStatus.PENDING,
    )
    reason = models.CharField(
        max_length=32,
        choices=InstructorAssignmentProposalReason.choices,
        default=InstructorAssignmentProposalReason.LONG_WAIT,
    )
    message = models.TextField(blank=True)
    response_note = models.TextField(blank=True)
    expires_at = models.DateTimeField()
    responded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "-id")
        constraints = [
            models.UniqueConstraint(
                fields=("enrollment",),
                condition=models.Q(status=InstructorAssignmentProposalStatus.PENDING),
                name="unique_pending_instr_proposal",
            ),
        ]
        indexes = [
            models.Index(
                fields=("enrollment", "status", "-created_at"),
                name="instr_prop_enroll_status_idx",
            ),
            models.Index(
                fields=("school", "status", "expires_at"),
                name="instr_prop_school_status_idx",
            ),
            models.Index(
                fields=("proposed_instructor", "status"),
                name="instr_prop_instructor_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"Instructor proposal {self.status} for {self.enrollment}"


class CourseInstructorAssignmentHistory(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        CourseEnrollment,
        related_name="instructor_assignment_history",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="instructor_assignment_history",
        on_delete=models.CASCADE,
    )
    previous_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="previous_instructor_assignment_history",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    assigned_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="new_instructor_assignment_history",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="changed_course_instructor_assignments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    action = models.CharField(
        max_length=20,
        choices=CourseInstructorAssignmentHistoryAction.choices,
    )
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("enrollment", "-created_at"),
                name="course_instr_hist_enroll_idx",
            ),
            models.Index(
                fields=("school", "-created_at"),
                name="course_instr_hist_school_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"Instructor assignment {self.action} for {self.enrollment}"
