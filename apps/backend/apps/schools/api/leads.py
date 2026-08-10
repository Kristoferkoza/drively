"""Public endpoint for the school interest form (L26-SUPPLY-01).

There is exactly one route here, and it only writes. Leads are data about the
competition, so no school may read them and no list endpoint exists outside the
Django admin (§ 7), the absence of a GET is the feature.
"""

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle

from ..serializers.leads import SchoolLeadCreateSerializer

# A field no human sees and no browser fills. Bots fill everything.
HONEYPOT_FIELD = "website"


@extend_schema(request=SchoolLeadCreateSerializer, responses={201: SchoolLeadCreateSerializer})
class PublicSchoolLeadCreateView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "school_lead_create"

    def post(self, request):
        if str(request.data.get(HONEYPOT_FIELD) or "").strip():
            # Answer as if it worked. A bot told it failed simply tries again
            # without the trap field; a bot told it succeeded stops.
            return Response(status=status.HTTP_201_CREATED)

        serializer = SchoolLeadCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        # Nothing about the stored lead comes back, not even its id. The
        # caller is anonymous and has no business reading it again.
        return Response(status=status.HTTP_201_CREATED)
