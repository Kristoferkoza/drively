from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.admin_api import filter_queryset_by_param, paginated_list_response
from apps.payments.choices import (
    PaymentProvider,
    PaymentProviderEventType,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
)
from apps.payments.models import PaymentSellerAccount
from apps.payments.permissions import IsPaymentAdmin
from apps.payments.selectors.catalog import get_all_seller_accounts
from apps.payments.seller_accounts import approve_seller_account

from ..serializers.queries import SellerAccountListQuerySerializer
from .admin_base import (
    OperatorAuditMixin,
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
    taxId = serializers.CharField(source="tax_id")
    registryId = serializers.CharField(source="registry_id")
    bankAccount = serializers.CharField(source="bank_account")
    # The approve action sends this back, so it approves exactly the numbers shown above.
    companyDataSubmittedAt = serializers.DateTimeField(
        source="company_data_submitted_at", allow_null=True
    )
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
            "taxId",
            "registryId",
            "bankAccount",
            "companyDataSubmittedAt",
            "payoutCount",
            "createdAt",
            "updatedAt",
        )

    def get_payoutCount(self, seller_account) -> int:
        return seller_account.payouts.count()


# Who owns the account; moving it would hand its tax id, bank account and payouts to someone else.
SELLER_ACCOUNT_OWNER_FIELDS = {
    "account_type": "accountType",
    "source_type": "sourceType",
    "source_id": "sourceId",
}
# Where the operator sends the money: a new target is a new approval.
SELLER_ACCOUNT_SPLIT_TARGET_FIELDS = ("provider", "provider_account_id")


class PaymentAdminSellerAccountWriteSerializer(OperatorAuditMixin, serializers.ModelSerializer):
    audit_event_type = PaymentProviderEventType.SELLER_ACCOUNT_CHANGED

    accountType = serializers.ChoiceField(
        source="account_type",
        choices=PaymentSellerAccountType.choices,
    )
    sourceType = serializers.CharField(source="source_type", max_length=60)
    sourceId = serializers.CharField(source="source_id", max_length=120)
    displayName = serializers.CharField(source="display_name", max_length=255)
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

    def validate_status(self, value):
        if value == PaymentSellerAccountStatus.ACTIVE:
            raise serializers.ValidationError(
                "Konto staje się aktywne tylko przez zatwierdzenie, które sprawdza dane firmy.",
                code="approval_required",
            )
        return value

    def validate(self, attrs):
        if self.instance is not None:
            for field, name in SELLER_ACCOUNT_OWNER_FIELDS.items():
                if field in attrs and attrs[field] != getattr(self.instance, field):
                    raise serializers.ValidationError(
                        {
                            name: "Właściciela konta rozliczeniowego nie można zmienić po utworzeniu."
                        },
                        code="seller_account_owner_immutable",
                    )
        return attrs

    def create(self, validated_data):
        validated_data.setdefault("status", PaymentSellerAccountStatus.NEEDS_VERIFICATION)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        # A disabled account stays disabled: the switch-off outranks a new target.
        if instance.status != PaymentSellerAccountStatus.DISABLED and any(
            field in validated_data and validated_data[field] != getattr(instance, field)
            for field in SELLER_ACCOUNT_SPLIT_TARGET_FIELDS
        ):
            validated_data["status"] = PaymentSellerAccountStatus.NEEDS_VERIFICATION
            validated_data["onboarding_status"] = PaymentSellerOnboardingStatus.PENDING
        return super().update(instance, validated_data)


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


class PaymentAdminSellerAccountApproveSerializer(serializers.Serializer):
    companyDataSubmittedAt = serializers.DateTimeField(allow_null=True)


@extend_schema(
    request=PaymentAdminSellerAccountApproveSerializer,
    responses=PaymentAdminSellerAccountSerializer,
)
class PaymentAdminSellerAccountApproveView(APIView):
    permission_classes = (IsPaymentAdmin,)

    def post(self, request, seller_account_uuid):
        seller_account = get_object_or_404(get_all_seller_accounts(), uuid=seller_account_uuid)
        serializer = PaymentAdminSellerAccountApproveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        seller_account = approve_seller_account(
            seller_account,
            actor=request.user,
            reviewed_submitted_at=serializer.validated_data["companyDataSubmittedAt"],
        )
        return Response(PaymentAdminSellerAccountSerializer(seller_account).data)
