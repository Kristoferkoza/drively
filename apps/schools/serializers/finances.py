from rest_framework import serializers


class SchoolFinancePaymentSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    enrollmentUuid = serializers.UUIDField()
    paymentUuid = serializers.UUIDField(allow_null=True)
    studentName = serializers.CharField()
    studentEmail = serializers.EmailField()
    courseLabel = serializers.CharField()
    category = serializers.CharField()
    categoryName = serializers.CharField()
    status = serializers.CharField()
    amount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    totalPrice = serializers.IntegerField(min_value=0)
    paidAt = serializers.DateTimeField(allow_null=True)
    startedAt = serializers.DateField()


class SchoolFinanceCategorySummarySerializer(serializers.Serializer):
    category = serializers.CharField()
    categoryName = serializers.CharField()
    revenue = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    paymentsCount = serializers.IntegerField(min_value=0)


class SchoolFinanceSummarySerializer(serializers.Serializer):
    monthlyRevenue = serializers.IntegerField(min_value=0)
    monthlyPlatformFeeAmount = serializers.IntegerField(min_value=0)
    monthlySellerAmount = serializers.IntegerField(min_value=0)
    totalRevenue = serializers.IntegerField(min_value=0)
    totalPlatformFeeAmount = serializers.IntegerField(min_value=0)
    totalSellerAmount = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    paidCount = serializers.IntegerField(min_value=0)
    overdueCount = serializers.IntegerField(min_value=0)


class SchoolFinancePayoutSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    status = serializers.CharField()
    periodStart = serializers.DateField()
    periodEnd = serializers.DateField()
    grossAmount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    providerFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    payoutAmount = serializers.IntegerField(min_value=0)
    currency = serializers.CharField()
    scheduledAt = serializers.DateTimeField(allow_null=True)
    paidAt = serializers.DateTimeField(allow_null=True)
    notes = serializers.CharField(allow_blank=True)


class SchoolFinanceLastPayoutSerializer(SchoolFinancePayoutSerializer):
    pass


class SchoolFinanceSettlementSerializer(serializers.Serializer):
    sellerAccountUuid = serializers.UUIDField(allow_null=True)
    sellerName = serializers.CharField(allow_blank=True)
    sellerStatus = serializers.CharField(allow_blank=True)
    currency = serializers.CharField()
    grossAmount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    paidPayoutAmount = serializers.IntegerField(min_value=0)
    scheduledPayoutAmount = serializers.IntegerField(min_value=0)
    pendingPayoutAmount = serializers.IntegerField(min_value=0)
    lastPayout = SchoolFinanceLastPayoutSerializer(allow_null=True)


class SchoolFinanceOverviewSerializer(serializers.Serializer):
    summary = SchoolFinanceSummarySerializer()
    monthlyRevenue = serializers.ListField(child=serializers.DictField())
    categoryTotals = SchoolFinanceCategorySummarySerializer(many=True)
    payments = SchoolFinancePaymentSerializer(many=True)
    paymentsTotalCount = serializers.IntegerField(min_value=0)
    settlement = SchoolFinanceSettlementSerializer()


class SchoolFinanceSettlementTransactionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    providerReference = serializers.CharField()
    productName = serializers.CharField()
    sourceType = serializers.CharField(allow_blank=True)
    sourceLabel = serializers.CharField(allow_blank=True)
    amount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    currency = serializers.CharField()
    completedAt = serializers.DateTimeField(allow_null=True)


class SchoolFinanceSettlementDetailSerializer(serializers.Serializer):
    summary = SchoolFinanceSettlementSerializer()
    payouts = SchoolFinancePayoutSerializer(many=True)
    payoutsTotalCount = serializers.IntegerField(min_value=0)
    transactions = SchoolFinanceSettlementTransactionSerializer(many=True)
    transactionsTotalCount = serializers.IntegerField(min_value=0)


class SchoolFinancePayoutRequestSerializer(serializers.Serializer):
    notes = serializers.CharField(max_length=255, required=False, allow_blank=True)


class SchoolFinancePayoutRequestResponseSerializer(serializers.Serializer):
    payout = SchoolFinancePayoutSerializer()
    settlement = SchoolFinanceSettlementSerializer()
