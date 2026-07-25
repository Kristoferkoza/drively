import uuid

from django.conf import settings
from django.db import models

from .choices import CoursePaymentProvider, CoursePaymentStatus, DataSensitivity


class CoursePayment(models.Model):
    # ABAC-03: money, uniformly. Not a column — the value is a property of the
    # type, so storing it per row would only invite editing it per row.
    data_sensitivity = DataSensitivity.FINANCIAL

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
    # Mirror of the SUCCEEDED refunds on the checkout session with the same
    # provider_reference (FIN-01). apps.payments owns the refund ledger; this
    # denormalized pair keeps every schools-side read (roster filters, risks,
    # finance rows) truthful without a cross-app join per row.
    refunded_amount = models.PositiveIntegerField(default=0)
    refunded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
