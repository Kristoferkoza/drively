import logging

from drf_spectacular.utils import extend_schema
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.brand import EVENTS_LOGGER

from .models import SupportReport, SupportSurface
from .observability import log_event
from .throttling import AtomicScopedRateThrottle, SupportReportEmailRateThrottle

logger = logging.getLogger(EVENTS_LOGGER)


class SupportReportCreateSerializer(serializers.Serializer):
    """What a caller may say when filing a problem report.

    ``contactEmail`` is required only for an anonymous submission: an
    authenticated report already has an account to answer through, and a
    public visitor has none, so "zapisany czas pierwszej odpowiedzi" would be
    unreachable without one.
    """

    surface = serializers.ChoiceField(choices=SupportSurface.choices)
    subject = serializers.CharField(max_length=160, trim_whitespace=True)
    message = serializers.CharField(max_length=4000, trim_whitespace=True)
    contactEmail = serializers.EmailField(required=False, allow_blank=True)
    appVersion = serializers.CharField(max_length=32, required=False, allow_blank=True)
    route = serializers.CharField(max_length=200, required=False, allow_blank=True)
    correlationId = serializers.CharField(max_length=64, required=False, allow_blank=True)

    def validate(self, attrs):
        request = self.context["request"]
        if not request.user.is_authenticated and not attrs.get("contactEmail"):
            raise serializers.ValidationError(
                {"contactEmail": ["Podaj adres e-mail, żebyśmy mogli odpowiedzieć."]}
            )
        return attrs


class SupportReportResponseSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    createdAt = serializers.DateTimeField(source="created_at")


def create_support_report(*, user, data: dict) -> SupportReport:
    reporter = user if user.is_authenticated else None
    report = SupportReport.objects.create(
        surface=data["surface"],
        subject=data["subject"],
        message=data["message"],
        reporter=reporter,
        contact_email=data.get("contactEmail", ""),
        app_version=data.get("appVersion", ""),
        route=data.get("route", ""),
        correlation_id=data.get("correlationId", ""),
    )
    log_event(
        logger,
        "support.report_created",
        report_uuid=str(report.uuid),
        surface=report.surface,
        authenticated=reporter is not None,
    )
    return report


@extend_schema(
    request=SupportReportCreateSerializer,
    responses={201: SupportReportResponseSerializer},
)
class SupportReportCreateView(APIView):
    """Files a problem report from any surface (L26-OPER-05).

    Open to anonymous traffic, because the public web surface has no session.
    ``reporter`` is taken from the request, never from the payload, the same
    rule ``FunnelEventView`` documents.
    """

    permission_classes = [AllowAny]
    throttle_classes = [AtomicScopedRateThrottle, SupportReportEmailRateThrottle]
    throttle_scope = "support_report"

    def post(self, request):
        serializer = SupportReportCreateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        report = create_support_report(user=request.user, data=serializer.validated_data)
        return Response(
            SupportReportResponseSerializer(report).data,
            status=status.HTTP_201_CREATED,
        )
