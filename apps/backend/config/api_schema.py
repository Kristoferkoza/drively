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
        "PaymentEntitlementStatusEnum": "apps.payments.choices.PaymentEntitlementStatus.choices",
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
    # Listing hooks replaces the default, so the enum one is named again.
    "POSTPROCESSING_HOOKS": [
        "drf_spectacular.hooks.postprocess_schema_enums",
        "config.api_schema.blank_or_formatted_as_any_of",
    ],
}

# drf-spectacular 0.30 offers an empty string beside a formatted one as `oneOf`, and since
# `format` only annotates in JSON Schema 2020-12, an empty value matches both and is refused.
BLANK_STRING = {"type": "string", "maxLength": 0}


def blank_or_formatted_as_any_of(result, generator, request, public):
    def walk(node):
        if isinstance(node, dict):
            variants = node.get("oneOf")
            if (
                isinstance(variants, list)
                and len(variants) == 2
                and BLANK_STRING in variants
                and all(
                    isinstance(item, dict) and item.get("type") == "string" for item in variants
                )
            ):
                node["anyOf"] = node.pop("oneOf")
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(result)
    return result
