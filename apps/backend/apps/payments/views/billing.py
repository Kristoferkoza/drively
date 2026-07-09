from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from ..models import PaymentBillingDocument
from ..serializers import PaymentBillingDocumentSerializer


class PaymentBillingDocumentListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = PaymentBillingDocumentSerializer

    def get_queryset(self):
        return (
            PaymentBillingDocument.objects.filter(user=self.request.user)
            .select_related("checkout_session", "order")
            .order_by("-issue_date", "-created_at")
        )
