from rest_framework import serializers


class DocumentTemplateSectionSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()


class DocumentTemplateSerializer(serializers.Serializer):
    key = serializers.CharField()
    version = serializers.IntegerField()
    label = serializers.CharField()
    sections = DocumentTemplateSectionSerializer(many=True)
