from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.driver_zone.choices import DriverZonePostStatus
from apps.driver_zone.permissions import HasEditorialIngestKey
from apps.driver_zone.serializers import (
    DriverZoneEditorialDraftResponseSerializer,
    DriverZoneEditorialDraftSerializer,
)
from apps.driver_zone.services.editorial_drafts import (
    create_driver_zone_editorial_draft,
)


@extend_schema(
    request=DriverZoneEditorialDraftSerializer,
    responses={201: DriverZoneEditorialDraftResponseSerializer},
)
class DriverZoneEditorialDraftView(APIView):
    """Where a draft written outside the product comes in (L26-DZ-06).

    Authentication is a shared key rather than a session, because the caller is
    an automation with no account. The endpoint answers 201 with the uuid and
    the status, so the agent can log where its draft went, and it can answer
    nothing else: reading, editing and publishing are not on this door.
    """

    authentication_classes = ()
    permission_classes = (HasEditorialIngestKey,)
    # A source watcher that loops would otherwise be able to fill the moderation
    # queue faster than anybody can empty it.
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "editorial_ingest"

    def post(self, request):
        serializer = DriverZoneEditorialDraftSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        post = create_driver_zone_editorial_draft(data=serializer.validated_data)

        response = DriverZoneEditorialDraftResponseSerializer(
            {
                "uuid": post.uuid,
                "status": post.status,
                "statusLabel": DriverZonePostStatus(post.status).label,
            }
        )
        return Response(response.data, status=status.HTTP_201_CREATED)
