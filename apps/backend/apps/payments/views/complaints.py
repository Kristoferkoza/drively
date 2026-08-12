from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..complaints import cancel_payment_complaint_for_user
from ..exceptions import PaymentCheckoutError
from ..models import PaymentCheckoutSession, PaymentComplaint
from ..permissions import IsPaymentAdmin
from ..serializers import (
    PaymentComplaintAdminSerializer,
    PaymentComplaintCreateSerializer,
    PaymentComplaintSerializer,
    PaymentComplaintStatusUpdateSerializer,
)


@extend_schema_view(
    get=extend_schema(responses=PaymentComplaintSerializer(many=True)),
    post=extend_schema(
        request=PaymentComplaintCreateSerializer,
        responses={201: PaymentComplaintSerializer},
    ),
)
class PaymentComplaintListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_checkout_session(self, request, session_uuid):
        return get_object_or_404(
            PaymentCheckoutSession.objects.filter(user=request.user),
            uuid=session_uuid,
        )

    def get(self, request, session_uuid):
        checkout_session = self.get_checkout_session(request, session_uuid)
        complaints = PaymentComplaint.objects.filter(
            checkout_session=checkout_session,
            user=request.user,
        )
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
    permission_classes = (IsAuthenticated,)

    def post(self, request, session_uuid, complaint_uuid):
        checkout_session = get_object_or_404(
            PaymentCheckoutSession.objects.filter(user=request.user),
            uuid=session_uuid,
        )
        complaint = get_object_or_404(
            PaymentComplaint.objects.filter(
                user=request.user,
                checkout_session=checkout_session,
            ),
            uuid=complaint_uuid,
        )
        try:
            complaint = cancel_payment_complaint_for_user(
                complaint=complaint,
                user=request.user,
            )
        except PaymentCheckoutError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        response_serializer = PaymentComplaintSerializer(complaint)
        return Response(response_serializer.data)


class PaymentComplaintAdminListView(generics.ListAPIView):
    permission_classes = (IsPaymentAdmin,)
    serializer_class = PaymentComplaintAdminSerializer

    def get_queryset(self):
        queryset = get_admin_complaint_queryset()
        status_filter = self.request.query_params.get("status")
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
            get_admin_complaint_queryset(),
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


def get_admin_complaint_queryset():
    return PaymentComplaint.objects.select_related(
        "user",
        "checkout_session",
        "refund",
        "handled_by",
    ).order_by("-created_at")
