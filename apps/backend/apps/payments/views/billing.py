from rest_framework import generics

from ..models import PaymentBillingDocument
from ..serializers import PaymentBillingDocumentSerializer


class PaymentBillingDocumentListView(generics.ListAPIView):
    serializer_class = PaymentBillingDocumentSerializer

    def get_queryset(self):
        return (
            PaymentBillingDocument.objects.filter(user=self.request.user)
            .select_related("checkout_session", "order")
            .order_by("-issue_date", "-created_at")
        )
