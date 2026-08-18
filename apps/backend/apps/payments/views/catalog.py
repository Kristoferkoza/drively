from rest_framework import generics

from ..models import PaymentProduct
from ..serializers import PaymentProductSerializer


class PaymentProductListView(generics.ListAPIView):
    serializer_class = PaymentProductSerializer

    def get_queryset(self):
        return (
            PaymentProduct.objects.filter(is_active=True)
            .prefetch_related("prices")
            .order_by("product_type", "name")
        )
