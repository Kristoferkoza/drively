from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING

from ..choices import (
    CheckoutSessionStatus,
    PaymentComplaintStatus,
    PaymentComplaintType,
    PaymentRefundType,
)
from ..complaints import (
    can_cancel_payment_complaint,
    can_decide_payment_complaint,
    can_raise_payment_complaint,
    can_reopen_payment_complaint,
    create_payment_complaint,
    get_payment_complaint_waiting_days,
    update_payment_complaint_status,
)
from ..models import PaymentComplaint
from ..refunds import get_loaded_refundable_amount, get_refundable_amount_for_session
from .base import PaymentRefundSerializer


class PaymentComplaintSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(
        source="checkout_session.uuid",
        read_only=True,
    )
    complaintType = serializers.CharField(source="complaint_type", read_only=True)
    contactEmail = serializers.EmailField(
        source="contact_email",
        allow_blank=True,
    )
    requestedAmount = serializers.IntegerField(
        source="requested_amount",
        allow_null=True,
    )
    handledAt = serializers.DateTimeField(source="handled_at", allow_null=True)
    resolvedAt = serializers.DateTimeField(source="resolved_at", allow_null=True)
    resolutionNote = serializers.CharField(source="resolution_note", allow_blank=True)
    refund = PaymentRefundSerializer(read_only=True)
    refundableAmount = serializers.SerializerMethodField()
    canBeCancelledByUser = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = PaymentComplaint
        fields: tuple[str, ...] = (
            "uuid",
            "checkoutSessionUuid",
            "complaintType",
            "status",
            "subject",
            "message",
            "contactEmail",
            "requestedAmount",
            "currency",
            "handledAt",
            "resolvedAt",
            "resolutionNote",
            "refund",
            "refundableAmount",
            "canBeCancelledByUser",
            "createdAt",
            "updatedAt",
        )

    def get_refundableAmount(self, complaint) -> int:
        return get_loaded_refundable_amount(complaint.checkout_session)

    def get_canBeCancelledByUser(self, complaint) -> bool:
        return can_cancel_payment_complaint(complaint)


class PaymentComplaintAdminSerializer(PaymentComplaintSerializer):
    """Complaint serializer for staff/admin endpoints.

    It adds the handling agent's e-mail, which is internal and must never reach the user-facing endpoints, where the base serializer is used.
    """

    handledByEmail = serializers.SerializerMethodField()
    canBeDecided = serializers.SerializerMethodField()
    canBeReopened = serializers.SerializerMethodField()
    waitingDays = serializers.SerializerMethodField()

    class Meta(PaymentComplaintSerializer.Meta):
        fields = (
            *PaymentComplaintSerializer.Meta.fields,
            "handledByEmail",
            "canBeDecided",
            "canBeReopened",
            "waitingDays",
        )

    def get_handledByEmail(self, complaint) -> str | None:
        if complaint.handled_by_id is None:
            return None
        return complaint.handled_by.email

    def get_canBeDecided(self, complaint) -> bool:
        return can_decide_payment_complaint(complaint)

    def get_canBeReopened(self, complaint) -> bool:
        return can_reopen_payment_complaint(complaint)

    def get_waitingDays(self, complaint) -> int | None:
        return get_payment_complaint_waiting_days(complaint)


class PaymentComplaintCreateSerializer(serializers.Serializer):
    complaintType = serializers.ChoiceField(choices=PaymentComplaintType.choices)
    subject = serializers.CharField(max_length=160, trim_whitespace=True)
    message = serializers.CharField(max_length=4000, trim_whitespace=True)
    contactEmail = serializers.EmailField(
        max_length=254,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    requestedAmount = serializers.IntegerField(
        min_value=0,
        max_value=INTEGER_CEILING,
        required=False,
        allow_null=True,
    )

    def validate(self, attrs):
        checkout_session = self.context["checkout_session"]
        requested_amount = attrs.get("requestedAmount")
        if not can_raise_payment_complaint(checkout_session):
            raise serializers.ValidationError(
                "Ta płatność ma już otwartą reklamację. Poczekaj na odpowiedź albo ją anuluj.",
                code="complaint_already_open",
            )
        if len(attrs["subject"].strip()) < 5:
            raise serializers.ValidationError(
                {"subject": ["Temat zgłoszenia musi mieć co najmniej 5 znaków."]},
                code="subject_too_short",
            )
        if len(attrs["message"].strip()) < 20:
            raise serializers.ValidationError(
                {"message": ["Opisz sprawę w co najmniej 20 znakach."]}, code="message_too_short"
            )
        if requested_amount is not None and requested_amount > checkout_session.amount:
            raise serializers.ValidationError(
                {"requestedAmount": ["Kwota zgłoszenia nie może przekraczać wartości płatności."]},
                code="requested_amount_exceeds_payment",
            )
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        checkout_session = self.context["checkout_session"]
        return create_payment_complaint(
            user=request.user,
            checkout_session=checkout_session,
            complaint_type=validated_data["complaintType"],
            subject=validated_data["subject"],
            message=validated_data["message"],
            contact_email=validated_data.get("contactEmail", ""),
            requested_amount=validated_data.get("requestedAmount"),
        )


class PaymentComplaintStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=(
            (PaymentComplaintStatus.IN_REVIEW, PaymentComplaintStatus.IN_REVIEW.label),
            (PaymentComplaintStatus.RESOLVED, PaymentComplaintStatus.RESOLVED.label),
            (PaymentComplaintStatus.REJECTED, PaymentComplaintStatus.REJECTED.label),
            (PaymentComplaintStatus.CANCELLED, PaymentComplaintStatus.CANCELLED.label),
        )
    )
    resolutionNote = serializers.CharField(
        max_length=4000,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    createRefund = serializers.BooleanField(required=False, default=False)
    refundAmount = serializers.IntegerField(
        min_value=1,
        max_value=INTEGER_CEILING,
        required=False,
        allow_null=True,
    )
    refundType = serializers.ChoiceField(
        choices=PaymentRefundType.choices,
        required=False,
        allow_null=True,
    )

    def validate(self, attrs):
        complaint = self.context["complaint"]
        target_status = attrs["status"]
        note = attrs.get("resolutionNote", "")
        create_refund = attrs.get("createRefund", False)
        refund_amount = attrs.get("refundAmount")
        if (
            target_status
            in (
                PaymentComplaintStatus.RESOLVED,
                PaymentComplaintStatus.REJECTED,
                PaymentComplaintStatus.CANCELLED,
            )
            and len(note.strip()) < 5
        ):
            raise serializers.ValidationError(
                {"resolutionNote": ["Dodaj krótką notatkę do decyzji supportu."]},
                code="resolution_note_required",
            )
        if create_refund:
            if not attrs.get("refundType"):
                raise serializers.ValidationError(
                    {"refundType": ["Wybierz typ zwrotu."]}, code="refund_type_required"
                )
            if target_status != PaymentComplaintStatus.RESOLVED:
                raise serializers.ValidationError(
                    {"createRefund": ["Zwrot można utworzyć tylko przy statusie rozwiązanym."]},
                    code="refund_requires_resolved_status",
                )
            if complaint.complaint_type != PaymentComplaintType.REFUND_REQUEST:
                raise serializers.ValidationError(
                    {
                        "createRefund": [
                            "Automatyczny zwrot jest dostępny tylko dla prośby o zwrot."
                        ]
                    },
                    code="refund_requires_refund_request",
                )
            if complaint.refund_id is not None:
                raise serializers.ValidationError(
                    {"createRefund": ["To zgłoszenie ma już powiązany zwrot."]},
                    code="refund_already_linked",
                )
            if complaint.checkout_session.status != CheckoutSessionStatus.SUCCEEDED:
                raise serializers.ValidationError(
                    {"createRefund": ["Zwrot można utworzyć tylko dla opłaconej płatności."]},
                    code="refund_requires_paid_payment",
                )
            refundable_amount = get_refundable_amount_for_session(complaint.checkout_session)
            requested_refund_amount = (
                refund_amount or complaint.requested_amount or refundable_amount
            )
            if requested_refund_amount > refundable_amount:
                raise serializers.ValidationError(
                    {"refundAmount": ["Kwota zwrotu przekracza dostępną kwotę płatności."]},
                    code="refund_amount_exceeds_payment",
                )
            attrs["refundAmount"] = requested_refund_amount
        return attrs

    def save(self, **kwargs):
        return update_payment_complaint_status(
            complaint=self.context["complaint"],
            status=self.validated_data["status"],
            actor=self.context["request"].user,
            resolution_note=self.validated_data.get("resolutionNote", ""),
            create_refund=self.validated_data.get("createRefund", False),
            refund_amount=self.validated_data.get("refundAmount"),
            refund_type=self.validated_data.get("refundType"),
        )
