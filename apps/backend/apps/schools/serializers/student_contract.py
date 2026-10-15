from rest_framework import serializers

from .document_templates import DocumentTemplateSerializer


class ContractSchoolSerializer(serializers.Serializer):
    name = serializers.CharField()
    city = serializers.CharField(allow_blank=True)
    street = serializers.CharField(allow_blank=True)
    registryNumber = serializers.CharField(allow_blank=True)
    phone = serializers.CharField(allow_blank=True)
    email = serializers.CharField(allow_blank=True)


class ContractStudentSerializer(serializers.Serializer):
    fullName = serializers.CharField()
    birthDate = serializers.DateField(allow_null=True)
    email = serializers.CharField(allow_blank=True)
    phone = serializers.CharField(allow_blank=True)


class ContractCourseSerializer(serializers.Serializer):
    category = serializers.CharField()
    courseLabel = serializers.CharField(allow_blank=True)
    startedAt = serializers.DateField(allow_null=True)
    theoryRequired = serializers.IntegerField()
    # Apart from theoryRequired, which does not include it.
    firstAidRequired = serializers.IntegerField()
    practiceRequired = serializers.DecimalField(max_digits=5, decimal_places=2)
    totalPrice = serializers.IntegerField()


class ContractInstallmentSerializer(serializers.Serializer):
    amount = serializers.IntegerField()
    dueOn = serializers.DateField()
    note = serializers.CharField(allow_blank=True)


class StudentContractSerializer(serializers.Serializer):
    template = DocumentTemplateSerializer()
    templateVersion = serializers.CharField()
    privacyNoticeVersion = serializers.CharField()
    privacyNoticePoints = serializers.ListField(child=serializers.CharField())
    school = ContractSchoolSerializer()
    student = ContractStudentSerializer()
    course = ContractCourseSerializer()
    installments = ContractInstallmentSerializer(many=True)
    scheduledAmount = serializers.IntegerField()
    unscheduledAmount = serializers.IntegerField()
