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

    § 18 of Dz.U. 2018 poz. 1885 keeps the register of trained people for ten
    years, far longer than the lesson card it summarizes, so this row outlives
    the official entries and `user` is ``PROTECT``: once a card is destroyed
    there are no entries left to guard the account.
    """

    # Two floors, like every other table holding a person's paperwork: the
    # policy from migration 0109 inside a request, and this manager outside one,
    # where nothing proved anything and a global read has to say so through
    # `global_scope()` (L26-SEC-09).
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
    # Denormalized "home branch" (oddział macierzysty, IDENT-02): a student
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
    # AN-08: where this student came from. Server-set at creation, never
    # writable by the school, an attribution the measured party can edit
    # measures nothing. Defaults to the school's own channel, so a path that
    # forgets to say otherwise is counted as leakage rather than as a sale the
    # platform can claim.
    source = models.CharField(
        max_length=20,
        choices=CourseEnrollmentSource.choices,
        default=CourseEnrollmentSource.SCHOOL_DIRECT,
        db_index=True,
    )
    # Who put this person on the course, when a person did (PANEL-01). Null for
    # every row that predates the panel path and for a checkout, where the
    # learner enrolled themselves. An enrolment reaches somebody's name, phone
    # and whole training history, so the one thing it must not be is anonymous.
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
    # Filled at closing (QA-WEB-077) and at anonymisation, whichever comes
    # first. The training register is a document the regulation makes the
    # school keep, and it reads the name and the birth date off the account, so
    # without a copy here the erasure would empty a book that may not lose its
    # entries, and a closed entry would keep following a name the trainee later
    # changed. Same reason as the instructor snapshot below.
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
    # zloty like ``total_price`` beside it (L26-SUPPLY-02).
    #
    # Deliberately not a payment. That money went through somebody else's
    # system: there is no transaction behind it, no commission, no document,
    # and recording it as a Drively payment would put last year's revenue in
    # this year's report and hand out access somebody paid for elsewhere.
    # This field answers one question, "how much is left to pay", and takes
    # part in nothing else.
    prepaid_before_import = models.PositiveIntegerField(default=0)
    started_at = models.DateField()
    last_lesson_at = models.DateTimeField(null=True, blank=True)
    next_lesson_at = models.DateTimeField(null=True, blank=True)

    theory_done = models.PositiveSmallIntegerField(default=0)
    theory_required = models.PositiveSmallIntegerField(default=30)
    first_aid_done = models.PositiveSmallIntegerField(default=0)
    # QA-WEB-086: 6 matched no category's legal minimum
    # (apps.licensing.services.FIRST_AID_REQUIRED_HOURS_BY_CATEGORY tops out at
    # 4h). The checkout always sets this explicitly from the enrolled category,
    # so the default only covers a row created outside that path; 0 claims no
    # obligation instead of asserting a wrong one.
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
    # L26-KUR-03: a course used to run forever, nothing in the product ever
    # ended one. § 17 requires an entry in the training register after training
    # ends *or is interrupted*, and art. 27 ust. 1 pkt 4 puts a 14-day clock on
    # reporting to the starosta; both start at a moment the product could not
    # name. The hours are snapshotted here rather than read live later: the
    # register records what was realised by the closing date, and the counters
    # keep moving.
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
    # QA-WEB-077: the register entry is more than its hours. The ordinal used to
    # be recomputed from the live sort order on every read, so a course entered
    # into the register with an earlier start date renumbered every closed entry
    # after it; the instructor name and record number were read straight off the
    # live assignment, so reassigning an instructor on a closed course rewrote a
    # book that is supposed to be done. All three freeze at closing, the same way
    # the hours above already do. `student_name`/`student_birth_date` already
    # exist for this exact purpose (previously written only at anonymisation) and
    # are reused here rather than duplicated.
    closed_ordinal = models.PositiveIntegerField(null=True, blank=True)
    closed_instructor_name = models.CharField(max_length=255, blank=True)
    closed_instructor_record_number = models.CharField(max_length=64, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("status", "-started_at", "-created_at")
        constraints = [
            # One live enrolment per person per offer. The checkout has no
            # idempotency key, so a slow response plus a Back-and-submit (or a
            # second tab) charged twice and produced two active courses for the
            # same offer, each with its own document checklist and register row.
            # Resuming after a closed course is untouched: closure moves the
            # enrolment out of ACTIVE, which is what the condition keys on.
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
    # ABAC-03: holds the PKK number and the medical-certificate state. The spec
    # listed documents and payments but missed this one, and it is where the
    # identifier actually lives.
    data_sensitivity = DataSensitivity.PERSONAL

    enrollment = models.OneToOneField(
        CourseEnrollment,
        related_name="requirement_status",
        on_delete=models.CASCADE,
    )
    # The number and the whereabouts of the profile belong to the profile, not
    # to this course: one profile serves a person and a category, and it
    # survives a change of school (§ 8). What stays here is the school's own
    # question, whether this course has the paperwork it needs.
    candidate_profile = models.ForeignKey(
        "schools.CandidateProfile",
        related_name="course_requirements",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    pkk_completed = models.BooleanField(default=False)
    medical_certificate_completed = models.BooleanField(default=False)
    # QA-WEB-031: the office recorded "delivered" as a fact without an end,
    # the same gap the school had already closed for instructors
    # (`SchoolStaffMembership.medical_exam_valid_until`) and vehicles. Optional:
    # a category B exam that never issued a bounded certificate leaves this
    # empty and gets no alert for it, rather than a false one.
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
