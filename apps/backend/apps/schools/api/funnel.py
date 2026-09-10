from drf_spectacular.utils import extend_schema
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.feature_flags import MarketplaceOnlyMixin
from apps.common.throttling import AtomicScopedRateThrottle

from ..models import FunnelEventType
from ..services.funnel_events import record_funnel_event


class FunnelEventSerializer(serializers.Serializer):
    """What the client may say about a funnel step.

    Deliberately narrow. There is no free-text field and no identifier of a
    person, so an accidental leak of personal data into the log is not a matter
    of client discipline: the shape does not accept one.
    """

    eventType = serializers.ChoiceField(choices=FunnelEventType.choices)
    sessionKey = serializers.CharField(max_length=64, min_length=8)
    schoolUuid = serializers.UUIDField(required=False, allow_null=True)
    # A result list is one page with many schools on it. Sending it
    # as one request keeps a search from costing twenty beacons; the cap is what
    # a page can actually show, so a longer list is a client that lost its way.
    schoolUuids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        allow_empty=True,
        max_length=60,
    )
    category = serializers.CharField(max_length=8, required=False, allow_blank=True)


class FunnelEventResponseSerializer(serializers.Serializer):
    """201 for a step counted now, 200 for one already counted."""

    recorded = serializers.BooleanField()


# 201 for a step counted now, 200 for one already counted: both are the same
# body, and collapsing them into one code would make the schema wrong about the
# status a client actually receives.
@extend_schema(
    request=FunnelEventSerializer,
    responses={
        200: FunnelEventResponseSerializer,
        201: FunnelEventResponseSerializer,
    },
)
class FunnelEventView(MarketplaceOnlyMixin, APIView):
    """Records one step of the discovery funnel.

    Open to anonymous traffic, because the first half of the funnel happens
    before anyone signs in and a measurement that starts at login cannot answer
    where people leave. `is_authenticated` is taken from the request, never from
    the payload, so a client cannot claim to be signed in.
    """

    permission_classes = [AllowAny]
    # A beacon fires per step, so it is the chattiest anonymous endpoint there
    # is. On the shared `anon` bucket it spent the budget the catalogue needed to
    # answer, and measuring the funnel is not worth closing the shop.
    throttle_classes = [AtomicScopedRateThrottle]
    throttle_scope = "funnel_beacon"

    def post(self, request):
        serializer = FunnelEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        school_uuids = data.get("schoolUuids")
        if school_uuids:
            # Recorded first, summarised second. `any()` over a generator would
            # stop at the first new row and silently drop every school after it.
            results = [
                record_funnel_event(
                    event_type=data["eventType"],
                    session_key=data["sessionKey"],
                    is_authenticated=request.user.is_authenticated,
                    school_uuid=school_uuid,
                    category=data.get("category", ""),
                )[1]
                for school_uuid in school_uuids
            ]
            # A batch answers "was anything new recorded", not "how many": the
            # client fires and forgets either way, and the per-school detail
            # belongs in the table, not in a reply nobody reads.
            created = any(results)
        else:
            _, created = record_funnel_event(
                event_type=data["eventType"],
                session_key=data["sessionKey"],
                is_authenticated=request.user.is_authenticated,
                school_uuid=data.get("schoolUuid"),
                category=data.get("category", ""),
            )

        # 201 for a new step, 200 for one already counted. The client never has
        # to care, but the difference makes the deduplication observable in
        # tests and in the browser's network tab.
        return Response(
            {"recorded": created},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
