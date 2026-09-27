from django.conf import settings
from django.db import models

from apps.common.models import UuidModel

from .choices import CoursePaymentProvider, CoursePaymentStatus
from .office_choices import DataSensitivity


class CoursePayment(UuidModel):
    # money, uniformly. Not a column, the value is a property of the
    # type, so storing it per row would only invite editing it per row.
    data_sensitivity = DataSensitivity.FINANCIAL

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_payments",
        on_delete=models.CASCADE,
    )
    course_offer = models.ForeignKey(
        "schools.SchoolCourseOffer",
        related_name="course_payments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    enrollment = models.OneToOneField(
        "schools.CourseEnrollment",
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
    # A mirror of the succeeded refunds on the matching checkout session, which
    # apps.payments owns: it keeps every schools-side read truthful without a
    # cross-app join per row.
    refunded_amount = models.PositiveIntegerField(default=0)
    refunded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
