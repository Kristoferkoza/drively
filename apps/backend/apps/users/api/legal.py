from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.legal import consent_fields
from apps.users.selectors.legal import get_legal_consent_report
from apps.users.serializers.legal import (
    LegalAcceptanceSerializer,
    LegalConsentReportSerializer,
)
from apps.users.serializers.profile import UserSerializer


@extend_schema(request=LegalAcceptanceSerializer, responses=UserSerializer)
class LegalAcceptanceView(APIView):
    """Accept the current terms and privacy policy.

    Takes the versions the client displayed, or a client one version behind records an acceptance of a text the person never saw.
    """

    # The way out of the gate cannot be behind it.
    legal_acceptance_exempt = True

    def post(self, request):
        serializer = LegalAcceptanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        fields = consent_fields(timezone.now(), serializer.validated_data["documents"])
        for name, value in fields.items():
            setattr(user, name, value)
        user.save(update_fields=list(fields))

        return Response(UserSerializer(user).data)


@extend_schema(responses=LegalConsentReportSerializer)
class LegalConsentReportView(APIView):
    """Who accepted which version.

    Staff only and not school-scoped, art. 5(2) GDPR asking the operator about the whole platform and a school owner having no business counting other schools' learners.
    """

    permission_classes = (IsAdminUser,)

    def get(self, request):
        return Response(LegalConsentReportSerializer(get_legal_consent_report()).data)
