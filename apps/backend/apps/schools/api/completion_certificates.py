from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from ..permissions import has_school_permission
from ..selectors.documents import get_enrollment_completion_certificate
from ..selectors.students import get_school_student_enrollments
from ..serializers.completion_certificates import (
    CompletionCertificateDocumentSerializer,
    TrainingCompletionCertificateStateSerializer,
)
from ..services.completion_certificate_document import (
    build_completion_certificate_document,
)
from ..services.completion_certificates import (
    REQUIREMENT_LABELS,
    evaluate_completion_eligibility,
    issue_training_completion_certificate,
)
from ..services.document_snapshots import record_document_snapshot
from .memberships import get_school_student_management_membership, get_school_student_membership


def _may_issue(membership) -> bool:
    """Art. 27: the certificate is signed by whoever explicitly holds that right.

    The explicit key rather than a role badge derived from three unrelated permissions, and answered here so the panel names the policy instead of copying it.
    """
    return has_school_permission(membership, "canSignCompletionCertificate")


def _build_state(enrollment, membership):
    evaluation = evaluate_completion_eligibility(enrollment)
    certificate = get_enrollment_completion_certificate(enrollment)
    return {
        "canIssue": _may_issue(membership),
        "eligible": evaluation["eligible"],
        "requirements": [
            {
                "key": key,
                "label": REQUIREMENT_LABELS[key],
                "met": met,
            }
            for key, met in evaluation["checks"].items()
        ],
        "snapshot": evaluation["snapshot"],
        "certificate": certificate,
    }


@extend_schema_view(
    get=extend_schema(responses=TrainingCompletionCertificateStateSerializer),
    post=extend_schema(
        request=None,
        responses={201: TrainingCompletionCertificateStateSerializer},
    ),
)
class SchoolStudentCompletionCertificateView(APIView):
    """Statutory state of the completion certificate for one enrollment.

    ``GET`` is reading a student's paperwork, ``POST`` issues and takes the signing key: the front desk seeing the state does not mean it signs.
    """

    def _get_enrollment(self, membership, enrollment_uuid):
        return get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = self._get_enrollment(membership, enrollment_uuid)
        serializer = TrainingCompletionCertificateStateSerializer(
            _build_state(enrollment, membership)
        )
        return Response(serializer.data)

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        if not _may_issue(membership):
            raise PermissionDenied(
                "Zaświadczenie o ukończeniu szkolenia wydaje kierownik szkoły.", code="manager_only"
            )

        enrollment = self._get_enrollment(membership, enrollment_uuid)
        issue_training_completion_certificate(enrollment, issued_by=request.user)

        enrollment.refresh_from_db()
        serializer = TrainingCompletionCertificateStateSerializer(
            _build_state(enrollment, membership)
        )
        return Response(serializer.data, status=201)


@extend_schema(responses=CompletionCertificateDocumentSerializer)
class SchoolStudentCompletionCertificateDocumentView(APIView):
    """The printable certificate for one enrollment.

    Art. 27 allows electronic records except this one, and before it is issued there is a 404 rather than an unsigned lookalike.
    """

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        payload = build_completion_certificate_document(enrollment)
        # remember that this version existed, so "which sheet did the
        # student get" has an answer after the numbers move on.
        record_document_snapshot(
            enrollment,
            kind="completionCertificate",
            payload=payload,
            template_version=payload.get("templateVersion", ""),
            user=request.user,
        )
        return Response(CompletionCertificateDocumentSerializer(payload).data)
