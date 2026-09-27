from apps.common.brand import BRAND_NAME

API_SCHEMA_SETTINGS = {
    "TITLE": f"{BRAND_NAME} API",
    "DESCRIPTION": f"Backend API for {BRAND_NAME}.",
    "VERSION": "0.1.0",
    # A choice set used under the same field name by two serializers gets a
    # hash suffix (`Status964Enum`) unless it is named here.
    "ENUM_NAME_OVERRIDES": {
        "CourseDocumentStatusEnum": "apps.schools.models.choices.CourseDocumentStatus.choices",
        "CourseDocumentTypeEnum": "apps.schools.models.choices.CourseDocumentType.choices",
        "CourseEnrollmentStatusEnum": "apps.schools.models.choices.CourseEnrollmentStatus.choices",
        "CourseExamStatusEnum": "apps.schools.models.choices.CourseExamStatus.choices",
        "CourseTheoryModeEnum": "apps.schools.models.choices.CourseTheoryMode.choices",
        "DriverZonePostKindEnum": "apps.driver_zone.choices.DriverZonePostKind.choices",
        "InstructorAssignmentProposalReasonEnum": (
            "apps.schools.models.choices.InstructorAssignmentProposalReason.choices"
        ),
        "PaymentComplaintStatusEnum": "apps.payments.choices.PaymentComplaintStatus.choices",
        "PaymentPayoutStatusEnum": "apps.payments.choices.PaymentPayoutStatus.choices",
        "PaymentPromotionRedemptionStatusEnum": (
            "apps.payments.choices.PaymentPromotionRedemptionStatus.choices"
        ),
        "PaymentSellerAccountStatusEnum": "apps.payments.choices.PaymentSellerAccountStatus.choices",
        "SchoolStaffDataScopeEnum": "apps.schools.models.choices.SchoolStaffDataScope.choices",
        # Shared by the staff join request and the lesson entry amendment,
        # which decide the same three ways.
        "PendingDecisionStatusEnum": "apps.schools.models.choices.SchoolStaffJoinRequestStatus.choices",
    },
}
