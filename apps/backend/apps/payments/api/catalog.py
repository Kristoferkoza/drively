from rest_framework import generics

from ..selectors.catalog import get_public_products
from ..serializers import PaymentProductSerializer


class PaymentProductListView(generics.ListAPIView):
    serializer_class = PaymentProductSerializer

    def get_queryset(self):
        return get_public_products()
