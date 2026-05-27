import uuid
from pathlib import Path

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


SCHOOL_JOIN_CODE_LENGTH = 10


def generate_school_join_code():
    return uuid.uuid4().hex[:SCHOOL_JOIN_CODE_LENGTH].upper()


def course_document_attachment_upload_path(instance, filename):
    suffix = Path(filename).suffix.lower()
    return f"course-documents/{instance.document.uuid}/{uuid.uuid4().hex}{suffix}"


class CourseEnrollmentStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SUSPENDED = "SUSPENDED", "Zawieszony"
    INACTIVE = "INACTIVE", "Zakończony"


class CoursePaymentStatus(models.TextChoices):
    SUCCEEDED = "SUCCEEDED", "Opłacona"
    FAILED = "FAILED", "Odrzucona"


class CoursePaymentProvider(models.TextChoices):
    DEMO = "DEMO", "Demo"
    MANUAL = "MANUAL", "Ręczna"
    EXTERNAL = "EXTERNAL", "Zewnętrzna"


class SchoolStaffJoinRequestStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekujące"
    APPROVED = "APPROVED", "Zaakceptowane"
    REJECTED = "REJECTED", "Odrzucone"


class DrivingLessonStatus(models.TextChoices):
    SCHEDULED = "SCHEDULED", "Zaplanowana"
    COMPLETED = "COMPLETED", "Zakończona"
    CANCELLED = "CANCELLED", "Odwołana"


class SchoolVehicleStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SERVICE = "SERVICE", "Serwis"
    RETIRED = "RETIRED", "Wycofany"


class VehicleTransmission(models.TextChoices):
    MANUAL = "MANUAL", "Manualna"
    AUTOMATIC = "AUTOMATIC", "Automatyczna"


class CourseDocumentType(models.TextChoices):
    PKK = "PKK", "Profil Kandydata na Kierowcę"
    MEDICAL_CERTIFICATE = "MEDICAL_CERTIFICATE", "Orzeczenie lekarskie"
    GUARDIAN_CONSENT = "GUARDIAN_CONSENT", "Zgoda rodzica lub opiekuna"
    PSYCHOLOGICAL_CERTIFICATE = (
        "PSYCHOLOGICAL_CERTIFICATE",
        "Orzeczenie psychologiczne",
    )
    OTHER = "OTHER", "Inny dokument"


class CourseDocumentStatus(models.TextChoices):
    MISSING = "MISSING", "Brak"
    RECEIVED = "RECEIVED", "Otrzymany"
    NEEDS_CORRECTION = "NEEDS_CORRECTION", "Do poprawy"
    ACCEPTED = "ACCEPTED", "Zaakceptowany"
    PENDING = "PENDING", "Do weryfikacji"
    REJECTED = "REJECTED", "Odrzucony"




class CourseExamKind(models.TextChoices):
    INTERNAL = "INTERNAL", "Egzamin wewnętrzny"
    STATE = "STATE", "Egzamin WORD"


class CourseExamType(models.TextChoices):
    THEORY = "THEORY", "Teoretyczny"
    PRACTICAL = "PRACTICAL", "Praktyczny"


class CourseExamStatus(models.TextChoices):
    SCHEDULED = "SCHEDULED", "Zaplanowany"
    PASSED = "PASSED", "Zdany"
    FAILED = "FAILED", "Niezdany"
    CANCELLED = "CANCELLED", "Odwołany"


class SchoolAnnouncementVisibility(models.TextChoices):
    STAFF = "STAFF", "Pracownicy"
    PUBLIC = "PUBLIC", "Publiczne"


class AvailabilityWeekday(models.IntegerChoices):
    MONDAY = 0, "Poniedziałek"
    TUESDAY = 1, "Wtorek"
    WEDNESDAY = 2, "Środa"
    THURSDAY = 3, "Czwartek"
    FRIDAY = 4, "Piątek"
    SATURDAY = 5, "Sobota"
    SUNDAY = 6, "Niedziela"


class DrivingSchool(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    join_code = models.CharField(
        max_length=SCHOOL_JOIN_CODE_LENGTH,
        unique=True,
        default=generate_school_join_code,
    )
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, blank=True)
    description = models.TextField(blank=True)
    city = models.CharField(max_length=120)
    street = models.CharField(max_length=255, blank=True)
    postal_code = models.CharField(max_length=16, blank=True)
    phone = models.CharField(max_length=32, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)
    image_url = models.URLField(blank=True)
    opening_hours = models.CharField(max_length=255, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    review_count = models.PositiveIntegerField(default=0)
    pass_rate = models.PositiveSmallIntegerField(default=0)

    registry_number = models.CharField(max_length=120, blank=True)
    registry_authority = models.CharField(max_length=255, blank=True)
    registry_verified_at = models.DateTimeField(null=True, blank=True)
    is_registry_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("name", "city")
        indexes = [
            models.Index(fields=("uuid",)),
            models.Index(fields=("join_code",), name="schools_ds_join_code_idx"),
            models.Index(fields=("is_active", "city")),
            models.Index(fields=("is_active", "is_registry_verified")),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.city})"

    @property
    def address(self) -> str:
        return ", ".join(part for part in [self.street, self.postal_code] if part)


class SchoolCourseOffer(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="course_offers",
        on_delete=models.CASCADE,
    )
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_course_offers",
        on_delete=models.PROTECT,
    )
    name = models.CharField(max_length=255, blank=True)
    base_price = models.PositiveIntegerField(default=0)
    theory_hours = models.PositiveSmallIntegerField(default=30)
    practice_hours = models.PositiveSmallIntegerField(default=30)
    installments_available = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    accepts_enrollments = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("school__name", "category__display_order", "base_price")
        constraints = [
            models.UniqueConstraint(
                fields=("school", "category"),
                name="unique_school_course_offer_category",
            )
        ]
        indexes = [
            models.Index(fields=("uuid",)),
            models.Index(fields=("is_active", "accepts_enrollments")),
        ]

    def __str__(self) -> str:
        return f"{self.school.name} - kat. {self.category.code}"

    @property
    def display_name(self) -> str:
        return self.name or f"Kurs kategorii {self.category.code}"


class SchoolCourseExtra(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        SchoolCourseOffer,
        related_name="extras",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=120)
    description = models.CharField(max_length=255, blank=True)
    price = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return f"{self.name} ({self.course_offer})"


class SchoolInstructor(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="instructors",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=255)
    avatar_url = models.URLField(blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    experience_years = models.PositiveSmallIntegerField(default=0)
    categories = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return f"{self.name} @ {self.school.name}"


class SchoolVehicle(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="vehicles",
        on_delete=models.CASCADE,
    )
    brand = models.CharField(max_length=120)
    model = models.CharField(max_length=120)
    year = models.PositiveSmallIntegerField()
    registration_number = models.CharField(max_length=32, blank=True)
    license_category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_vehicles",
        on_delete=models.PROTECT,
    )
    transmission = models.CharField(
        max_length=20,
        choices=VehicleTransmission.choices,
        default=VehicleTransmission.MANUAL,
    )
    status = models.CharField(
        max_length=20,
        choices=SchoolVehicleStatus.choices,
        default=SchoolVehicleStatus.ACTIVE,
    )
    inspection_valid_until = models.DateField(null=True, blank=True)
    insurance_valid_until = models.DateField(null=True, blank=True)
    service_notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("license_category__display_order", "brand", "model")
        constraints = [
            models.UniqueConstraint(
                fields=("school", "registration_number"),
                condition=~models.Q(registration_number=""),
                name="uniq_school_vehicle_registration",
            ),
        ]
        indexes = [
            models.Index(fields=("school", "status"), name="school_vehicle_status_idx"),
            models.Index(
                fields=("school", "is_active"),
                name="school_vehicle_active_idx",
            ),
        ]

    def __str__(self) -> str:
        registration = (
            f" · {self.registration_number}" if self.registration_number else ""
        )
        return f"{self.brand} {self.model}{registration} ({self.license_category.code})"

    def save(self, *args, **kwargs):
        self.is_active = self.status == SchoolVehicleStatus.ACTIVE
        update_fields = kwargs.get("update_fields")
        if update_fields is not None and "status" in update_fields:
            kwargs["update_fields"] = set(update_fields) | {"is_active"}
        super().save(*args, **kwargs)


class SchoolReview(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="reviews",
        on_delete=models.CASCADE,
    )
    author_name = models.CharField(max_length=255)
    author_avatar_url = models.URLField(blank=True)
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_reviews",
        on_delete=models.PROTECT,
    )
    rating = models.PositiveSmallIntegerField(
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    date = models.DateField()
    comment = models.TextField(blank=True)
    is_public = models.BooleanField(default=True)

    class Meta:
        ordering = ("-date", "-id")

    def __str__(self) -> str:
        return f"{self.author_name} - {self.school.name} ({self.rating})"


class SchoolAnnouncement(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="announcements",
        on_delete=models.CASCADE,
    )
    title = models.CharField(max_length=150)
    content = models.TextField()
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_announcements",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    pinned = models.BooleanField(default=False)
    visibility = models.CharField(
        max_length=20,
        choices=SchoolAnnouncementVisibility.choices,
        default=SchoolAnnouncementVisibility.STAFF,
    )
    published_at = models.DateTimeField(default=timezone.now)
    edited_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-pinned", "-published_at", "-created_at")
        indexes = [
            models.Index(
                fields=("school", "visibility", "pinned", "published_at"),
                name="school_announcement_list_idx",
            ),
            models.Index(fields=("author", "published_at")),
        ]

    def __str__(self) -> str:
        return f"{self.school.name} - {self.title}"


class SchoolStaffMembership(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_staff_memberships",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        DrivingSchool,
        related_name="staff_memberships",
        on_delete=models.CASCADE,
    )
    position = models.CharField(max_length=120, blank=True)
    categories = models.JSONField(default=list, blank=True)
    permissions = models.JSONField(default=dict, blank=True)
    active_students_count = models.PositiveIntegerField(default=0)
    next_lesson_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("school__name",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "school"),
                name="unique_school_staff_membership",
            ),
        ]
        indexes = [
            models.Index(fields=("user", "is_active")),
        ]

    def __str__(self) -> str:
        return f"{self.user} @ {self.school}"


class InstructorAvailabilitySlot(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="availability_slots",
        on_delete=models.CASCADE,
    )
    instructor = models.ForeignKey(
        SchoolStaffMembership,
        related_name="availability_slots",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    weekday = models.PositiveSmallIntegerField(
        choices=AvailabilityWeekday.choices,
        null=True,
        blank=True,
    )
    date = models.DateField(null=True, blank=True)
    starts_at = models.TimeField()
    ends_at = models.TimeField()
    is_available = models.BooleanField(default=True)
    note = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("instructor_id", "date", "weekday", "starts_at")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ends_at__gt=models.F("starts_at")),
                name="availability_slot_end_after_start",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(weekday__isnull=False, date__isnull=True)
                    | models.Q(weekday__isnull=True, date__isnull=False)
                ),
                name="availability_slot_weekday_or_date",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "instructor", "weekday"),
                name="availability_weekly_idx",
            ),
            models.Index(
                fields=("school", "instructor", "date"),
                name="availability_date_idx",
            ),
        ]

    def __str__(self) -> str:
        owner = self.instructor or self.school
        day = self.date if self.date else self.get_weekday_display()
        availability = "dostępny" if self.is_available else "niedostępny"
        return f"{owner} - {day} {self.starts_at:%H:%M}-{self.ends_at:%H:%M} ({availability})"


class SchoolStaffJoinRequest(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="staff_join_requests",
        on_delete=models.CASCADE,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_staff_join_requests",
        on_delete=models.CASCADE,
    )
    status = models.CharField(
        max_length=20,
        choices=SchoolStaffJoinRequestStatus.choices,
        default=SchoolStaffJoinRequestStatus.PENDING,
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="reviewed_school_staff_join_requests",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    requested_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-requested_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "school"),
                condition=models.Q(status=SchoolStaffJoinRequestStatus.PENDING),
                name="unique_pending_staff_join_req",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "status", "requested_at"),
                name="school_join_school_status_idx",
            ),
            models.Index(
                fields=("user", "status"),
                name="school_join_user_status_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user} -> {self.school} ({self.status})"

    def approve(self, reviewer):
        self.status = SchoolStaffJoinRequestStatus.APPROVED
        self.reviewed_by = reviewer
        self.responded_at = timezone.now()
        self.save(update_fields=["status", "reviewed_by", "responded_at"])

    def reject(self, reviewer):
        self.status = SchoolStaffJoinRequestStatus.REJECTED
        self.reviewed_by = reviewer
        self.responded_at = timezone.now()
        self.save(update_fields=["status", "reviewed_by", "responded_at"])


class CourseEnrollment(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        SchoolCourseOffer,
        related_name="course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_enrollments",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        DrivingSchool,
        related_name="course_enrollments",
        on_delete=models.CASCADE,
    )
    category = models.CharField(max_length=16)
    course_label = models.CharField(max_length=120, blank=True)
    status = models.CharField(
        max_length=20,
        choices=CourseEnrollmentStatus.choices,
        default=CourseEnrollmentStatus.ACTIVE,
    )
    instructor_name = models.CharField(max_length=255, blank=True)
    instructor_phone = models.CharField(max_length=32, blank=True)
    selected_extra_uuids = models.JSONField(default=list, blank=True)
    total_price = models.PositiveIntegerField(default=0)
    started_at = models.DateField()
    last_lesson_at = models.DateTimeField(null=True, blank=True)
    next_lesson_at = models.DateTimeField(null=True, blank=True)

    theory_done = models.PositiveSmallIntegerField(default=0)
    theory_required = models.PositiveSmallIntegerField(default=30)
    first_aid_done = models.PositiveSmallIntegerField(default=0)
    first_aid_required = models.PositiveSmallIntegerField(default=6)
    practice_done = models.PositiveSmallIntegerField(default=0)
    practice_required = models.PositiveSmallIntegerField(
        default=30,
        validators=[MinValueValidator(1), MaxValueValidator(100)],
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("status", "-started_at", "-created_at")
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(fields=("school", "status")),
        ]

    def __str__(self) -> str:
        return f"{self.user} - kat. {self.category} ({self.status})"


class CourseRequirementStatus(models.Model):
    enrollment = models.OneToOneField(
        CourseEnrollment,
        related_name="requirement_status",
        on_delete=models.CASCADE,
    )
    pkk_number = models.CharField(max_length=32, blank=True)
    pkk_completed = models.BooleanField(default=False)
    medical_certificate_completed = models.BooleanField(default=False)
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


class CourseDocument(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        CourseEnrollment,
        related_name="documents",
        on_delete=models.CASCADE,
    )
    type = models.CharField(
        max_length=32,
        choices=CourseDocumentType.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=CourseDocumentStatus.choices,
        default=CourseDocumentStatus.MISSING,
    )
    document_number = models.CharField(max_length=64, blank=True)
    note = models.CharField(max_length=255, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="verified_course_documents",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("type", "id")
        constraints = [
            models.UniqueConstraint(
                fields=("enrollment", "type"),
                name="uniq_course_doc_type",
            ),
        ]
        indexes = [
            models.Index(fields=("enrollment", "type"), name="course_doc_enroll_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.enrollment} - {self.type} ({self.status})"


class CourseDocumentAttachment(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    document = models.ForeignKey(
        CourseDocument,
        related_name="attachments",
        on_delete=models.CASCADE,
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="uploaded_course_document_attachments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    file = models.FileField(upload_to=course_document_attachment_upload_path)
    original_filename = models.CharField(max_length=255)
    content_type = models.CharField(max_length=120, blank=True)
    size = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(fields=("document", "-created_at"), name="course_doc_attach_doc_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.original_filename} ({self.document})"


class DrivingLesson(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        CourseEnrollment,
        related_name="driving_lessons",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        DrivingSchool,
        related_name="driving_lessons",
        on_delete=models.CASCADE,
    )
    instructor = models.ForeignKey(
        SchoolStaffMembership,
        related_name="driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    vehicle = models.ForeignKey(
        SchoolVehicle,
        related_name="driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="driving_lessons",
        on_delete=models.PROTECT,
    )
    status = models.CharField(
        max_length=20,
        choices=DrivingLessonStatus.choices,
        default=DrivingLessonStatus.SCHEDULED,
    )
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    practice_units = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(10)],
    )
    cancellation_reason = models.CharField(max_length=255, blank=True)
    cancelled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="cancelled_driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    cancelled_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    rescheduled_from = models.ForeignKey(
        "self",
        related_name="rescheduled_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("starts_at", "id")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ends_at__gt=models.F("starts_at")),
                name="driving_lesson_end_after_start",
            ),
        ]
        indexes = [
            models.Index(fields=("enrollment", "status")),
            models.Index(fields=("school", "status", "starts_at")),
            models.Index(fields=("instructor", "status", "starts_at")),
            models.Index(fields=("vehicle", "starts_at")),
        ]

    def __str__(self) -> str:
        return f"{self.school} - {self.starts_at:%Y-%m-%d %H:%M} ({self.status})"

    def complete(self) -> bool:
        if self.status != DrivingLessonStatus.SCHEDULED:
            return False

        now = timezone.now()
        self.status = DrivingLessonStatus.COMPLETED
        self.completed_at = now
        self.save(update_fields=["status", "completed_at", "updated_at"])

        enrollment = self.enrollment
        enrollment.practice_done = min(
            enrollment.practice_required,
            enrollment.practice_done + self.practice_units,
        )
        enrollment.last_lesson_at = self.starts_at
        next_lesson = (
            enrollment.driving_lessons.filter(
                status=DrivingLessonStatus.SCHEDULED,
                starts_at__gt=now,
            )
            .order_by("starts_at")
            .first()
        )
        enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
        enrollment.save(
            update_fields=[
                "practice_done",
                "last_lesson_at",
                "next_lesson_at",
                "updated_at",
            ]
        )
        return True


class CourseExam(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        CourseEnrollment,
        related_name="exams",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        DrivingSchool,
        related_name="course_exams",
        on_delete=models.CASCADE,
    )
    kind = models.CharField(
        max_length=20,
        choices=CourseExamKind.choices,
        default=CourseExamKind.INTERNAL,
    )
    type = models.CharField(
        max_length=20,
        choices=CourseExamType.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=CourseExamStatus.choices,
        default=CourseExamStatus.SCHEDULED,
    )
    scheduled_at = models.DateTimeField(null=True, blank=True)
    theory_points = models.PositiveSmallIntegerField(null=True, blank=True)
    practice_passed = models.BooleanField(null=True, blank=True)
    result_note = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_course_exams",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="updated_course_exams",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("scheduled_at", "created_at", "id")
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(theory_points__isnull=True)
                    | (models.Q(theory_points__gte=0) & models.Q(theory_points__lte=74))
                ),
                name="course_exam_theory_points_range",
            ),
        ]
        indexes = [
            models.Index(fields=("school", "kind", "type", "status"), name="course_exam_school_idx"),
            models.Index(fields=("enrollment", "kind", "type"), name="course_exam_enroll_idx"),
            models.Index(fields=("scheduled_at",), name="course_exam_scheduled_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.enrollment} - {self.kind}/{self.type} ({self.status})"


class CoursePayment(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_payments",
        on_delete=models.CASCADE,
    )
    course_offer = models.ForeignKey(
        SchoolCourseOffer,
        related_name="course_payments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    enrollment = models.OneToOneField(
        CourseEnrollment,
        related_name="payment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    amount = models.PositiveIntegerField()
    provider = models.CharField(
        max_length=32,
        choices=CoursePaymentProvider.choices,
        default=CoursePaymentProvider.DEMO,
    )
    provider_reference = models.CharField(max_length=64, unique=True)
    status = models.CharField(
        max_length=20,
        choices=CoursePaymentStatus.choices,
        default=CoursePaymentStatus.SUCCEEDED,
    )
    failure_reason = models.CharField(max_length=255, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(fields=("provider_reference",)),
        ]

    def __str__(self) -> str:
        return f"{self.provider_reference} ({self.status})"
