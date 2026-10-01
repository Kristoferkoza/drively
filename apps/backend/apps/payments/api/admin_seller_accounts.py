from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers

from apps.payments.admin_api import filter_queryset_by_param, paginated_list_response
from apps.payments.choices import (
    PaymentProvider,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
)
from apps.payments.models import PaymentSellerAccount
from apps.payments.selectors.catalog import get_all_seller_accounts

from ..serializers.queries import SellerAccountListQuerySerializer
from .admin_base import (
    PaymentAdminListCreateAPIView,
    PaymentAdminRetrieveUpdateAPIView,
)


class PaymentAdminSellerAccountSerializer(serializers.ModelSerializer):
    accountType = serializers.CharField(source="account_type")
    sourceType = serializers.CharField(source="source_type")
    sourceId = serializers.CharField(source="source_id")
    displayName = serializers.CharField(source="display_name")
    providerAccountId = serializers.CharField(source="provider_account_id", allow_blank=True)
    onboardingStatus = serializers.CharField(source="onboarding_status")
    settlementModel = serializers.CharField(source="settlement_model")
    payoutsManagedByProvider = serializers.BooleanField(source="payouts_managed_by_provider")
    payoutCount = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentSellerAccount
        fields = (
            "uuid",
            "accountType",
            "sourceType",
            "sourceId",
            "displayName",
            "status",
            "provider",
            "providerAccountId",
            "onboardingStatus",
            "settlementModel",
            "payoutsManagedByProvider",
            "currency",
            "metadata",
            "payoutCount",
            "createdAt",
            "updatedAt",
        )

    def get_payoutCount(self, seller_account) -> int:
        return seller_account.payouts.count()


class PaymentAdminSellerAccountWriteSerializer(serializers.ModelSerializer):
    accountType = serializers.ChoiceField(
        source="account_type",
        choices=PaymentSellerAccountType.choices,
    )
    sourceType = serializers.CharField(source="source_type", max_length=60)
    sourceId = serializers.CharField(source="source_id", max_length=120)
    displayName = serializers.CharField(source="display_name", max_length=180)
    status = serializers.ChoiceField(choices=PaymentSellerAccountStatus.choices, required=False)
    provider = serializers.ChoiceField(choices=PaymentProvider.choices, required=False)
    providerAccountId = serializers.CharField(
        source="provider_account_id",
        max_length=120,
        allow_blank=True,
        required=False,
    )
    onboardingStatus = serializers.ChoiceField(
        source="onboarding_status",
        choices=PaymentSellerOnboardingStatus.choices,
        required=False,
    )
    settlementModel = serializers.ChoiceField(
        source="settlement_model",
        choices=PaymentSettlementModel.choices,
        required=False,
    )
    payoutsManagedByProvider = serializers.BooleanField(
        source="payouts_managed_by_provider",
        required=False,
    )

    class Meta:
        model = PaymentSellerAccount
        fields = (
            "accountType",
            "sourceType",
            "sourceId",
            "displayName",
            "status",
            "provider",
            "providerAccountId",
            "onboardingStatus",
            "settlementModel",
            "payoutsManagedByProvider",
            "currency",
            "metadata",
        )
        extra_kwargs = {
            "currency": {"required": False},
            "metadata": {"required": False},
        }


@extend_schema_view(
    get=extend_schema(responses=paginated_list_response(PaymentAdminSellerAccountSerializer)),
)
class PaymentAdminSellerAccountListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminSellerAccountSerializer
    write_serializer_class = PaymentAdminSellerAccountWriteSerializer

    query_serializer_class = SellerAccountListQuerySerializer

    def get_queryset(self):
        queryset = get_all_seller_accounts()
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="accountType",
            field="account_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="status",
            field="status",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="sourceType",
            field="source_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="onboardingStatus",
            field="onboarding_status",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.query,
            param="settlementModel",
            field="settlement_model",
        )
        source_id = self.query.get("sourceId")
        if source_id:
            queryset = queryset.filter(source_id__icontains=source_id)
        return queryset.order_by("account_type", "display_name")


class PaymentAdminSellerAccountDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = get_all_seller_accounts()
    read_serializer_class = PaymentAdminSellerAccountSerializer
    write_serializer_class = PaymentAdminSellerAccountWriteSerializer
    lookup_url_kwarg = "seller_account_uuid"
