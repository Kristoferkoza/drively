from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import TrainingCompletionCertificate
from ..permissions import has_school_permission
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
    """Art. 27: the certificate is signed by whoever explicitly holds the right
    to sign it (QA-SEC-003).

    Not the ``is_manager`` role badge: that label is derived from any one of
    three unrelated permissions and grants nothing on its own. Answered here
    rather than by the client: the panel names the policy, it does not hold a
    second copy of it.
    """
    return has_school_permission(membership, "canSignCompletionCertificate")


def _build_state(enrollment, membership):
    evaluation = evaluate_completion_eligibility(enrollment)
    certificate = TrainingCompletionCertificate.objects.filter(enrollment=enrollment).first()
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
    """Statutory state of the completion certificate for one enrollment (DOC-07).

    ``GET`` is part of reading a student's paperwork. ``POST`` issues, and is
    reserved for whoever explicitly holds ``canSignCompletionCertificate``
    (QA-SEC-003): art. 27 has the school manager sign the certificate, so the
    front desk seeing the state does not mean the front desk signs it.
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
                "Zaświadczenie o ukończeniu szkolenia wydaje kierownik szkoły.",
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
    """The printable certificate for one enrollment (L26-DOC-07 slice 2/2).

    Art. 27 allows electronic course records except the certificate itself, so
    this sheet is the only form the law recognises. Reading it needs no more
    than reading the student's paperwork, but there is nothing to read until
    the manager has issued the certificate, and the service says so with a 404
    rather than rendering an unsigned lookalike.
    """

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        payload = build_completion_certificate_document(enrollment)
        # L26-DOC-04: remember that this version existed, so "which sheet did the
        # student get" has an answer after the numbers move on.
        record_document_snapshot(
            enrollment,
            kind="completionCertificate",
            payload=payload,
            template_version=payload.get("templateVersion", ""),
            user=request.user,
        )
        return Response(CompletionCertificateDocumentSerializer(payload).data)
