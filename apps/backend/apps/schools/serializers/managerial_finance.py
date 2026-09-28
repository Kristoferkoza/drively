"""The managerial half of the finances page."""

from rest_framework import serializers


class ManagerialRefundsSerializer(serializers.Serializer):
    amount = serializers.IntegerField()
    count = serializers.IntegerField()


class ManagerialComplaintsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    open = serializers.IntegerField()
    resolved = serializers.IntegerField()
    # Sent on purpose: a complaint the school rejected is the half that a
    # refunds-only figure would hide entirely.
    rejected = serializers.IntegerField()


class ManagerialOfferRevenueSerializer(serializers.Serializer):
    offerUuid = serializers.CharField()
    title = serializers.CharField()
    revenue = serializers.IntegerField()
    paymentsCount = serializers.IntegerField()


class ManagerialEconomicsSerializer(serializers.Serializer):
    enrollmentCount = serializers.IntegerField()
    paidEnrollmentCount = serializers.IntegerField()
    partlyPaidEnrollmentCount = serializers.IntegerField()
    # Null rather than zero: "nobody has paid yet" is not "the average course is
    # worth nothing".
    averageEnrollmentValue = serializers.IntegerField(allow_null=True)
    installmentEnrollmentCount = serializers.IntegerField()
    installmentShare = serializers.IntegerField(allow_null=True)


class ManagerialServicesSerializer(serializers.Serializer):
    extraLessonsAmount = serializers.IntegerField()
    extraLessonsCount = serializers.IntegerField()
    # The other service types are reported next to extra lessons rather than
    # folded into them, because the report asks about driving hours specifically.
    otherServicesAmount = serializers.IntegerField()
    otherServicesCount = serializers.IntegerField()


class ManagerialSettlementsSerializer(serializers.Serializer):
    inProgressAmount = serializers.IntegerField()
    inProgressCount = serializers.IntegerField()
    paidAmount = serializers.IntegerField()
    paidCount = serializers.IntegerField()
    lastPaidAt = serializers.DateTimeField(allow_null=True)


class ManagerialFinanceSerializer(serializers.Serializer):
    refunds = ManagerialRefundsSerializer()
    complaints = ManagerialComplaintsSerializer()
    revenueByOffer = ManagerialOfferRevenueSerializer(many=True)
    economics = ManagerialEconomicsSerializer()
    services = ManagerialServicesSerializer()
    settlements = ManagerialSettlementsSerializer(allow_null=True)
