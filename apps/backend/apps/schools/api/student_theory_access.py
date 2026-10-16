"""A school opening theory for its own learner, for a while.

One grant per school per learner, carrying a reason and who gave it; a second grant moves its end.
"""

from datetime import timedelta

from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.date_fields import BoundedDateTimeField
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements import (
    grant_school_entitlement,
    revoke_school_granted_entitlements,
)

from ..selectors.students import get_school_student_enrollments
from .memberships import get_school_student_management_membership


class SchoolStudentTheoryAccessSerializer(serializers.Serializer):
    expiresAt = BoundedDateTimeField()
    reason = serializers.CharField(max_length=255)

    def validate_expiresAt(self, value):
        # A grant that has already ended would read as opened while giving nothing.
        if value <= timezone.now():
            raise serializers.ValidationError(
                "Data końca dostępu minęła. Wybierz dzisiejszy albo późniejszy dzień.",
                code="access_end_in_past",
            )
        # A ceiling, because the segmented date field makes 2027 into 2207 with
        # one keystroke, and nothing downstream would ever question it.
        if value > timezone.now() + timedelta(days=366):
            raise serializers.ValidationError(
                "Dostęp można otworzyć najwyżej na rok. Po roku otwórz go ponownie.",
                code="access_too_long",
            )
        return value


class SchoolStudentTheoryAccessGrantedSerializer(serializers.Serializer):
    expiresAt = serializers.DateTimeField()


class SchoolStudentTheoryAccessRevokedSerializer(serializers.Serializer):
    revokedCount = serializers.IntegerField(min_value=0)


@extend_schema(
    request=SchoolStudentTheoryAccessSerializer,
    responses={
        201: SchoolStudentTheoryAccessGrantedSerializer,
        200: SchoolStudentTheoryAccessRevokedSerializer,
    },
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

        entitlement = grant_school_entitlement(
            user=enrollment.user,
            code=THEORY_ACCESS_ENTITLEMENT,
            label=f"Dostęp do teorii od {enrollment.school.name}",
            school_uuid=enrollment.school.uuid,
            expires_at=serializer.validated_data["expiresAt"],
            granted_by=request.user,
            reason=serializer.validated_data["reason"],
            metadata={"enrollmentId": str(enrollment.uuid)},
        )
        return Response({"expiresAt": entitlement.expires_at}, status=201)

    def delete(self, request, school_uuid, enrollment_uuid):
        """Take back the access this school opened, and only that.

        A learner may hold the same code from a purchase, so the service filters on the grant source and answers with a count: nothing taken back is not a silent success.
        """
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership).select_related("user", "school"),
            uuid=enrollment_uuid,
        )

        revoked = revoke_school_granted_entitlements(
            user=enrollment.user,
            code=THEORY_ACCESS_ENTITLEMENT,
            school_uuid=enrollment.school.uuid,
            revoked_by=request.user,
        )
        return Response({"revokedCount": revoked})
