"""What the school is owed, by age (L26-AN-10 slice 3/8, AN-011)."""

from rest_framework import serializers


class ReceivablesBucketSerializer(serializers.Serializer):
    bucket = serializers.CharField()
    label = serializers.CharField()
    amount = serializers.IntegerField()
    # People, not instalments. Three overdue instalments are one person to call.
    studentCount = serializers.IntegerField()
    installmentCount = serializers.IntegerField()


class ReceivablesAgingSerializer(serializers.Serializer):
    asOf = serializers.DateField()
    buckets = ReceivablesBucketSerializer(many=True)
    totalAmount = serializers.IntegerField()
    overdueAmount = serializers.IntegerField()
    overdueStudentCount = serializers.IntegerField()
