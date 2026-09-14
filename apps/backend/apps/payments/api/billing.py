from rest_framework import generics

from ..selectors.orders import get_user_billing_documents
from ..serializers import PaymentBillingDocumentSerializer


class PaymentBillingDocumentListView(generics.ListAPIView):
    serializer_class = PaymentBillingDocumentSerializer

    def get_queryset(self):
        return get_user_billing_documents(self.request.user)
