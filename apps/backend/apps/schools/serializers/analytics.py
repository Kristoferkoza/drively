from rest_framework import serializers


class AnalyticsMonthPointSerializer(serializers.Serializer):
    month = serializers.CharField()
    count = serializers.IntegerField()


class AnalyticsBandSerializer(serializers.Serializer):
    label = serializers.CharField()  # type: ignore[assignment]
    count = serializers.IntegerField()


class AnalyticsMoneySerializer(serializers.Serializer):
    paidCount = serializers.IntegerField()
    totalCount = serializers.IntegerField()
    paidAmount = serializers.IntegerField()
    outstandingAmount = serializers.IntegerField()


class SchoolAnalyticsSerializer(serializers.Serializer):
    windowFrom = serializers.DateField()
    windowTo = serializers.DateField()
    enrollmentsByMonth = AnalyticsMonthPointSerializer(many=True)
    lessonsByMonth = AnalyticsMonthPointSerializer(many=True)
    progressBands = AnalyticsBandSerializer(many=True)
    activeStudentCount = serializers.IntegerField()
    showMoney = serializers.BooleanField()
    money = AnalyticsMoneySerializer(allow_null=True)
