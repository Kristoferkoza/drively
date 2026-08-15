from rest_framework import serializers


class SchoolMessageTemplateSerializer(serializers.Serializer):
    kind = serializers.CharField()
    kindLabel = serializers.CharField()
    title = serializers.CharField()
    body = serializers.CharField()
    isCustom = serializers.BooleanField()
    placeholders = serializers.ListField(child=serializers.CharField())


class SchoolMessageTemplateListSerializer(serializers.Serializer):
    templates = SchoolMessageTemplateSerializer(many=True)


class SchoolMessageTemplateUpsertSerializer(serializers.Serializer):
    kind = serializers.CharField()
    title = serializers.CharField(max_length=160)
    body = serializers.CharField()
