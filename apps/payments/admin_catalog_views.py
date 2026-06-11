from rest_framework import generics, serializers, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .admin_promotion_views import filter_queryset_by_param, get_payment_admin_list_limit
from .choices import (
    PaymentAccessMode,
    PaymentBillingPeriod,
    PaymentPayoutStatus,
    PaymentProductType,
    PaymentProvider,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
)
from .models import (
    PaymentCommissionPolicy,
    PaymentPayout,
    PaymentPrice,
    PaymentProduct,
    PaymentProviderFeePolicy,
    PaymentSellerAccount,
)


class ImmutableCodeUpdateMixin:
    def update(self, instance, validated_data):
        validated_data.pop("code", None)
        return super().update(instance, validated_data)


class PaymentAdminProductSerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type")
    accessMode = serializers.CharField(source="access_mode")
    isActive = serializers.BooleanField(source="is_active")
    priceCount = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentProduct
        fields = (
            "uuid",
            "code",
            "name",
            "description",
            "productType",
            "accessMode",
            "isActive",
            "metadata",
            "priceCount",
            "createdAt",
            "updatedAt",
        )

    def get_priceCount(self, product) -> int:
        return product.prices.count()


class PaymentAdminProductWriteSerializer(ImmutableCodeUpdateMixin, serializers.ModelSerializer):
    productType = serializers.ChoiceField(source="product_type", choices=PaymentProductType.choices)
    accessMode = serializers.ChoiceField(source="access_mode", choices=PaymentAccessMode.choices)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        model = PaymentProduct
        fields = (
            "code",
            "name",
            "description",
            "productType",
            "accessMode",
            "isActive",
            "metadata",
        )
        extra_kwargs = {
            "description": {"required": False, "allow_blank": True},
            "metadata": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        return value.strip().lower()


class PaymentAdminPriceSerializer(serializers.ModelSerializer):
    productCode = serializers.CharField(source="product.code")
    productName = serializers.CharField(source="product.name")
    billingPeriod = serializers.CharField(source="billing_period")
    durationDays = serializers.IntegerField(source="duration_days", allow_null=True)
    platformCommissionRate = serializers.DecimalField(
        source="platform_commission_rate",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )
    isActive = serializers.BooleanField(source="is_active")
    sortOrder = serializers.IntegerField(source="sort_order")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentPrice
        fields = (
            "uuid",
            "productCode",
            "productName",
            "code",
            "label",
            "amount",
            "currency",
            "billingPeriod",
            "durationDays",
            "platformCommissionRate",
            "isActive",
            "sortOrder",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminPriceWriteSerializer(ImmutableCodeUpdateMixin, serializers.ModelSerializer):
    productCode = serializers.CharField(write_only=True)
    billingPeriod = serializers.ChoiceField(
        source="billing_period",
        choices=PaymentBillingPeriod.choices,
        required=False,
    )
    durationDays = serializers.IntegerField(
        source="duration_days",
        min_value=1,
        allow_null=True,
        required=False,
    )
    platformCommissionRate = serializers.DecimalField(
        source="platform_commission_rate",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )
    isActive = serializers.BooleanField(source="is_active", required=False)
    sortOrder = serializers.IntegerField(source="sort_order", min_value=0, required=False)

    class Meta:
        model = PaymentPrice
        fields = (
            "productCode",
            "code",
            "label",
            "amount",
            "currency",
            "billingPeriod",
            "durationDays",
            "platformCommissionRate",
            "isActive",
            "sortOrder",
            "metadata",
        )
        extra_kwargs = {
            "amount": {"min_value": 0},
            "currency": {"required": False},
            "metadata": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        return value.strip().lower()

    def validate_productCode(self, value: str) -> str:
        if not PaymentProduct.objects.filter(code=value).exists():
            raise serializers.ValidationError("Nie znaleziono produktu o podanym kodzie.")
        return value

    def validate(self, attrs):
        product_code = attrs.pop("productCode", None)
        if product_code:
            attrs["product"] = PaymentProduct.objects.get(code=product_code)
        return attrs


class PaymentAdminCommissionPolicySerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type", allow_blank=True)
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    fixedFeeAmount = serializers.IntegerField(source="fixed_fee_amount")
    minFeeAmount = serializers.IntegerField(source="min_fee_amount")
    maxFeeAmount = serializers.IntegerField(source="max_fee_amount", allow_null=True)
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True)
    isActive = serializers.BooleanField(source="is_active")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentCommissionPolicy
        fields = (
            "uuid",
            "code",
            "name",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminCommissionPolicyWriteSerializer(
    ImmutableCodeUpdateMixin,
    serializers.ModelSerializer,
):
    productType = serializers.ChoiceField(
        source="product_type",
        choices=PaymentProductType.choices,
        allow_blank=True,
        required=False,
    )
    sourceType = serializers.CharField(source="source_type", allow_blank=True, required=False)
    sourceId = serializers.CharField(source="source_id", allow_blank=True, required=False)
    fixedFeeAmount = serializers.IntegerField(
        source="fixed_fee_amount",
        min_value=0,
        required=False,
    )
    minFeeAmount = serializers.IntegerField(
        source="min_fee_amount",
        min_value=0,
        required=False,
    )
    maxFeeAmount = serializers.IntegerField(
        source="max_fee_amount",
        min_value=0,
        allow_null=True,
        required=False,
    )
    startsAt = serializers.DateTimeField(source="starts_at", required=False)
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True, required=False)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        model = PaymentCommissionPolicy
        fields = (
            "code",
            "name",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
        )
        extra_kwargs = {
            "rate": {"required": False},
            "currency": {"required": False},
            "priority": {"required": False, "min_value": 0},
            "metadata": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        return value.strip().lower()


class PaymentAdminProviderFeePolicySerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type", allow_blank=True)
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    fixedFeeAmount = serializers.IntegerField(source="fixed_fee_amount")
    minFeeAmount = serializers.IntegerField(source="min_fee_amount")
    maxFeeAmount = serializers.IntegerField(source="max_fee_amount", allow_null=True)
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True)
    isActive = serializers.BooleanField(source="is_active")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentProviderFeePolicy
        fields = (
            "uuid",
            "code",
            "name",
            "provider",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminProviderFeePolicyWriteSerializer(
    ImmutableCodeUpdateMixin,
    serializers.ModelSerializer,
):
    provider = serializers.ChoiceField(choices=PaymentProvider.choices, required=False)
    productType = serializers.ChoiceField(
        source="product_type",
        choices=PaymentProductType.choices,
        allow_blank=True,
        required=False,
    )
    sourceType = serializers.CharField(source="source_type", allow_blank=True, required=False)
    sourceId = serializers.CharField(source="source_id", allow_blank=True, required=False)
    fixedFeeAmount = serializers.IntegerField(
        source="fixed_fee_amount",
        min_value=0,
        required=False,
    )
    minFeeAmount = serializers.IntegerField(
        source="min_fee_amount",
        min_value=0,
        required=False,
    )
    maxFeeAmount = serializers.IntegerField(
        source="max_fee_amount",
        min_value=0,
        allow_null=True,
        required=False,
    )
    startsAt = serializers.DateTimeField(source="starts_at", required=False)
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True, required=False)
    isActive = serializers.BooleanField(source="is_active", required=False)

    class Meta:
        model = PaymentProviderFeePolicy
        fields = (
            "code",
            "name",
            "provider",
            "productType",
            "sourceType",
            "sourceId",
            "rate",
            "fixedFeeAmount",
            "minFeeAmount",
            "maxFeeAmount",
            "currency",
            "priority",
            "startsAt",
            "endsAt",
            "isActive",
            "metadata",
        )
        extra_kwargs = {
            "rate": {"required": False},
            "currency": {"required": False},
            "priority": {"required": False, "min_value": 0},
            "metadata": {"required": False},
        }

    def validate_code(self, value: str) -> str:
        return value.strip().lower()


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
    sourceType = serializers.CharField(source="source_type")
    sourceId = serializers.CharField(source="source_id")
    displayName = serializers.CharField(source="display_name")
    status = serializers.ChoiceField(choices=PaymentSellerAccountStatus.choices, required=False)
    provider = serializers.ChoiceField(choices=PaymentProvider.choices, required=False)
    providerAccountId = serializers.CharField(
        source="provider_account_id",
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


class PaymentAdminPayoutSerializer(serializers.ModelSerializer):
    sellerAccountUuid = serializers.UUIDField(source="seller_account.uuid")
    sellerName = serializers.CharField(source="seller_account.display_name")
    sellerSourceType = serializers.CharField(source="seller_account.source_type")
    sellerSourceId = serializers.CharField(source="seller_account.source_id")
    periodStart = serializers.DateField(source="period_start")
    periodEnd = serializers.DateField(source="period_end")
    grossAmount = serializers.IntegerField(source="gross_amount")
    platformFeeAmount = serializers.IntegerField(source="platform_fee_amount")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    sellerAmount = serializers.IntegerField(source="seller_amount")
    payoutAmount = serializers.IntegerField(source="payout_amount")
    payoutReference = serializers.CharField(source="payout_reference", allow_blank=True)
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True)
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = PaymentPayout
        fields = (
            "uuid",
            "sellerAccountUuid",
            "sellerName",
            "sellerSourceType",
            "sellerSourceId",
            "status",
            "periodStart",
            "periodEnd",
            "grossAmount",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "payoutAmount",
            "currency",
            "payoutReference",
            "scheduledAt",
            "paidAt",
            "notes",
            "metadata",
            "createdAt",
            "updatedAt",
        )


class PaymentAdminPayoutWriteSerializer(serializers.ModelSerializer):
    sellerAccountUuid = serializers.UUIDField(write_only=True)
    status = serializers.ChoiceField(choices=PaymentPayoutStatus.choices, required=False)
    periodStart = serializers.DateField(source="period_start")
    periodEnd = serializers.DateField(source="period_end")
    grossAmount = serializers.IntegerField(source="gross_amount", min_value=0, required=False)
    platformFeeAmount = serializers.IntegerField(
        source="platform_fee_amount",
        min_value=0,
        required=False,
    )
    providerFeeAmount = serializers.IntegerField(
        source="provider_fee_amount",
        min_value=0,
        required=False,
    )
    sellerAmount = serializers.IntegerField(source="seller_amount", min_value=0, required=False)
    payoutAmount = serializers.IntegerField(source="payout_amount", min_value=0, required=False)
    payoutReference = serializers.CharField(
        source="payout_reference",
        allow_blank=True,
        required=False,
    )
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True, required=False)
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True, required=False)

    class Meta:
        model = PaymentPayout
        fields = (
            "sellerAccountUuid",
            "status",
            "periodStart",
            "periodEnd",
            "grossAmount",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "payoutAmount",
            "currency",
            "payoutReference",
            "scheduledAt",
            "paidAt",
            "notes",
            "metadata",
        )
        extra_kwargs = {
            "currency": {"required": False},
            "notes": {"required": False, "allow_blank": True},
            "metadata": {"required": False},
        }

    def validate_sellerAccountUuid(self, value):
        if not PaymentSellerAccount.objects.filter(uuid=value).exists():
            raise serializers.ValidationError("Nie znaleziono konta sprzedającego.")
        return value

    def validate(self, attrs):
        seller_account_uuid = attrs.pop("sellerAccountUuid", None)
        if seller_account_uuid:
            attrs["seller_account"] = PaymentSellerAccount.objects.get(uuid=seller_account_uuid)
        period_start = attrs.get("period_start")
        period_end = attrs.get("period_end")
        if self.instance is not None:
            period_start = period_start or self.instance.period_start
            period_end = period_end or self.instance.period_end
        if period_start and period_end and period_end < period_start:
            raise serializers.ValidationError(
                {"periodEnd": "Koniec okresu nie może być wcześniejszy niż początek."}
            )
        return attrs


class PaymentAdminListCreateAPIView(generics.ListCreateAPIView):
    permission_classes = (IsAdminUser,)

    def get_limit(self) -> int:
        return get_payment_admin_list_limit(self.request)

    def list(self, request, *args, **kwargs):
        self.queryset_limit = self.get_limit()
        return super().list(request, *args, **kwargs)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return self.write_serializer_class
        return self.read_serializer_class

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        response_serializer = self.read_serializer_class(instance)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class PaymentAdminRetrieveUpdateAPIView(generics.RetrieveUpdateAPIView):
    permission_classes = (IsAdminUser,)
    http_method_names = ["get", "patch", "head", "options"]
    lookup_field = "uuid"

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return self.write_serializer_class
        return self.read_serializer_class

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        response_serializer = self.read_serializer_class(instance)
        return Response(response_serializer.data)


class PaymentAdminProductListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminProductSerializer
    write_serializer_class = PaymentAdminProductWriteSerializer

    def get_queryset(self):
        queryset = (
            PaymentProduct.objects.all()
            .prefetch_related("prices")
            .order_by("product_type", "name")
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productType",
            field="product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="accessMode",
            field="access_mode",
        )
        is_active = self.request.query_params.get("isActive")
        if is_active in {"true", "false"}:
            queryset = queryset.filter(is_active=is_active == "true")
        code = self.request.query_params.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code)
        return queryset[: self.get_limit()]


class PaymentAdminProductDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = PaymentProduct.objects.all().prefetch_related("prices")
    read_serializer_class = PaymentAdminProductSerializer
    write_serializer_class = PaymentAdminProductWriteSerializer
    lookup_url_kwarg = "product_uuid"


class PaymentAdminPriceListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminPriceSerializer
    write_serializer_class = PaymentAdminPriceWriteSerializer

    def get_queryset(self):
        queryset = PaymentPrice.objects.select_related("product").order_by(
            "product__product_type",
            "sort_order",
            "amount",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productCode",
            field="product__code",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="billingPeriod",
            field="billing_period",
        )
        is_active = self.request.query_params.get("isActive")
        if is_active in {"true", "false"}:
            queryset = queryset.filter(is_active=is_active == "true")
        code = self.request.query_params.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code)
        return queryset[: self.get_limit()]


class PaymentAdminPriceDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = PaymentPrice.objects.select_related("product")
    read_serializer_class = PaymentAdminPriceSerializer
    write_serializer_class = PaymentAdminPriceWriteSerializer
    lookup_url_kwarg = "price_uuid"


class PaymentAdminCommissionPolicyListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminCommissionPolicySerializer
    write_serializer_class = PaymentAdminCommissionPolicyWriteSerializer

    def get_queryset(self):
        queryset = PaymentCommissionPolicy.objects.order_by("-priority", "code")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productType",
            field="product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="sourceType",
            field="source_type",
        )
        is_active = self.request.query_params.get("isActive")
        if is_active in {"true", "false"}:
            queryset = queryset.filter(is_active=is_active == "true")
        code = self.request.query_params.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code)
        return queryset[: self.get_limit()]


class PaymentAdminCommissionPolicyDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = PaymentCommissionPolicy.objects.all()
    read_serializer_class = PaymentAdminCommissionPolicySerializer
    write_serializer_class = PaymentAdminCommissionPolicyWriteSerializer
    lookup_url_kwarg = "policy_uuid"


class PaymentAdminProviderFeePolicyListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminProviderFeePolicySerializer
    write_serializer_class = PaymentAdminProviderFeePolicyWriteSerializer

    def get_queryset(self):
        queryset = PaymentProviderFeePolicy.objects.order_by("-priority", "code")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="provider",
            field="provider",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="productType",
            field="product_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="sourceType",
            field="source_type",
        )
        is_active = self.request.query_params.get("isActive")
        if is_active in {"true", "false"}:
            queryset = queryset.filter(is_active=is_active == "true")
        code = self.request.query_params.get("code")
        if code:
            queryset = queryset.filter(code__icontains=code)
        return queryset[: self.get_limit()]


class PaymentAdminProviderFeePolicyDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = PaymentProviderFeePolicy.objects.all()
    read_serializer_class = PaymentAdminProviderFeePolicySerializer
    write_serializer_class = PaymentAdminProviderFeePolicyWriteSerializer
    lookup_url_kwarg = "policy_uuid"


class PaymentAdminSellerAccountListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminSellerAccountSerializer
    write_serializer_class = PaymentAdminSellerAccountWriteSerializer

    def get_queryset(self):
        queryset = PaymentSellerAccount.objects.all().prefetch_related("payouts")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="accountType",
            field="account_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="status",
            field="status",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="sourceType",
            field="source_type",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="onboardingStatus",
            field="onboarding_status",
        )
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="settlementModel",
            field="settlement_model",
        )
        source_id = self.request.query_params.get("sourceId")
        if source_id:
            queryset = queryset.filter(source_id__icontains=source_id)
        return queryset.order_by("account_type", "display_name")[: self.get_limit()]


class PaymentAdminSellerAccountDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = PaymentSellerAccount.objects.all().prefetch_related("payouts")
    read_serializer_class = PaymentAdminSellerAccountSerializer
    write_serializer_class = PaymentAdminSellerAccountWriteSerializer
    lookup_url_kwarg = "seller_account_uuid"


class PaymentAdminPayoutListCreateView(PaymentAdminListCreateAPIView):
    read_serializer_class = PaymentAdminPayoutSerializer
    write_serializer_class = PaymentAdminPayoutWriteSerializer

    def get_queryset(self):
        queryset = PaymentPayout.objects.select_related("seller_account")
        queryset = filter_queryset_by_param(
            queryset,
            self.request,
            param="status",
            field="status",
        )
        seller_account_uuid = self.request.query_params.get("sellerAccountUuid")
        if seller_account_uuid:
            queryset = queryset.filter(seller_account__uuid=seller_account_uuid)
        source_type = self.request.query_params.get("sourceType")
        if source_type:
            queryset = queryset.filter(seller_account__source_type=source_type)
        return queryset.order_by("-period_end", "-created_at")[: self.get_limit()]


class PaymentAdminPayoutDetailView(PaymentAdminRetrieveUpdateAPIView):
    queryset = PaymentPayout.objects.select_related("seller_account")
    read_serializer_class = PaymentAdminPayoutSerializer
    write_serializer_class = PaymentAdminPayoutWriteSerializer
    lookup_url_kwarg = "payout_uuid"
