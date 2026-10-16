from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..complaints import (
    PAYMENT_COMPLAINT_OPEN_FILTER,
    PAYMENT_COMPLAINT_OPEN_STATUSES,
    cancel_payment_complaint_for_user,
    reopen_payment_complaint,
)
from ..permissions import IsPaymentAdmin
from ..selectors.complaints import get_all_complaints, get_user_complaints
from ..selectors.orders import get_user_checkout_sessions
from ..serializers import (
    PaymentComplaintAdminSerializer,
    PaymentComplaintCreateSerializer,
    PaymentComplaintSerializer,
    PaymentComplaintStatusUpdateSerializer,
)
from ..serializers.queries import ComplaintAdminListQuerySerializer


@extend_schema_view(
    get=extend_schema(responses=PaymentComplaintSerializer(many=True)),
    post=extend_schema(
        request=PaymentComplaintCreateSerializer,
        responses={201: PaymentComplaintSerializer},
    ),
)
class PaymentComplaintListCreateView(APIView):

    def get_checkout_session(self, request, session_uuid):
        return get_object_or_404(
            get_user_checkout_sessions(request.user),
            uuid=session_uuid,
        )

    def get(self, request, session_uuid):
        checkout_session = self.get_checkout_session(request, session_uuid)
        complaints = get_user_complaints(request.user, checkout_session)
        serializer = PaymentComplaintSerializer(complaints, many=True)
        return Response(serializer.data)

    def post(self, request, session_uuid):
        checkout_session = self.get_checkout_session(request, session_uuid)
        serializer = PaymentComplaintCreateSerializer(
            data=request.data,
            context={
                "request": request,
                "checkout_session": checkout_session,
            },
        )
        serializer.is_valid(raise_exception=True)
        complaint = serializer.save()
        response_serializer = PaymentComplaintSerializer(complaint)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(request=None, responses=PaymentComplaintSerializer)
class PaymentComplaintCancelView(APIView):

    def post(self, request, session_uuid, complaint_uuid):
        checkout_session = get_object_or_404(
            get_user_checkout_sessions(request.user),
            uuid=session_uuid,
        )
        complaint = get_object_or_404(
            get_user_complaints(request.user, checkout_session),
            uuid=complaint_uuid,
        )
        complaint = cancel_payment_complaint_for_user(
            complaint=complaint,
            user=request.user,
        )
        response_serializer = PaymentComplaintSerializer(complaint)
        return Response(response_serializer.data)


class PaymentComplaintAdminListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentComplaintAdminSerializer

    def get_queryset(self):
        queryset = get_all_complaints()
        status_filter = read_query(ComplaintAdminListQuerySerializer, self.request).get("status")
        if status_filter == PAYMENT_COMPLAINT_OPEN_FILTER:
            return queryset.filter(status__in=PAYMENT_COMPLAINT_OPEN_STATUSES)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset


@extend_schema(
    request=PaymentComplaintStatusUpdateSerializer,
    responses=PaymentComplaintAdminSerializer,
)
class PaymentComplaintAdminStatusUpdateView(APIView):
    permission_classes = (IsPaymentAdmin,)

    def post(self, request, complaint_uuid):
        complaint = get_object_or_404(
            get_all_complaints(),
            uuid=complaint_uuid,
        )
        serializer = PaymentComplaintStatusUpdateSerializer(
            data=request.data,
            context={"request": request, "complaint": complaint},
        )
        serializer.is_valid(raise_exception=True)
        complaint = serializer.save()
        response_serializer = PaymentComplaintAdminSerializer(complaint)
        return Response(response_serializer.data)


@extend_schema(request=None, responses=PaymentComplaintAdminSerializer)
class PaymentComplaintAdminReopenView(APIView):
    permission_classes = (IsPaymentAdmin,)

    def post(self, request, complaint_uuid):
        complaint = get_object_or_404(
            get_all_complaints(),
            uuid=complaint_uuid,
        )
        complaint = reopen_payment_complaint(complaint=complaint, actor=request.user)
        return Response(PaymentComplaintAdminSerializer(complaint).data)
