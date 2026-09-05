"""PANEL-04: a school opening theory for its own learner, for a while.

Goes through the same service the promotion path uses, so the grant carries a
reason and who gave it. See `docs/features/theory.md`.
"""

from datetime import timedelta

from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.choices import PaymentEntitlementGrantSource
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements import grant_manual_entitlement

from ..selectors.students import get_school_student_enrollments
from .memberships import get_school_student_management_membership


class SchoolStudentTheoryAccessSerializer(serializers.Serializer):
    expiresAt = serializers.DateTimeField()
    reason = serializers.CharField(max_length=255)

    def validate_expiresAt(self, value):
        # A ceiling, because the segmented date field makes 2027 into 2207 with
        # one keystroke, and nothing downstream would ever question it.
        if value > timezone.now() + timedelta(days=366):
            raise serializers.ValidationError(
                "Dostęp można otworzyć najwyżej na rok. Po roku otwórz go ponownie."
            )
        return value


class SchoolStudentTheoryAccessGrantedSerializer(serializers.Serializer):
    expiresAt = serializers.DateTimeField()


@extend_schema(
    request=SchoolStudentTheoryAccessSerializer,
    responses={201: SchoolStudentTheoryAccessGrantedSerializer},
)
class SchoolStudentTheoryAccessView(APIView):

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership).select_related("user", "school"),
            uuid=enrollment_uuid,
        )
        serializer = SchoolStudentTheoryAccessSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        entitlement = grant_manual_entitlement(
            user=enrollment.user,
            code=THEORY_ACCESS_ENTITLEMENT,
            label=f"Dostęp do teorii od {enrollment.school.name}",
            expires_at=serializer.validated_data["expiresAt"],
            granted_by=request.user,
            reason=serializer.validated_data["reason"],
            grant_source=PaymentEntitlementGrantSource.SCHOOL,
            # The school itself, not only the person who clicked. Staff leave,
            # and the question a year from now is which school opened this,
            # which `granted_by` alone stops answering the day that account is
            # deactivated.
            metadata={
                "sourceType": "school",
                "sourceId": str(enrollment.school.uuid),
                "enrollmentId": str(enrollment.uuid),
            },
        )
        return Response({"expiresAt": entitlement.expires_at}, status=201)
