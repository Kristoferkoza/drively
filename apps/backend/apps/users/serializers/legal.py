from rest_framework import serializers

from apps.users.legal import CURRENT_VERSIONS, PRIVACY_DOCUMENT, TERMS_DOCUMENT


class LegalAcceptanceSerializer(serializers.Serializer):
    """What the client says it showed, checked against what is current.

    `versions` is required and validated rather than ignored: an acceptance is
    only worth recording if the text on the screen was the text being agreed to,
    and a client running an older bundle would otherwise silently register
    consent to a document it never rendered (L26-OPER-03).
    """

    documents = serializers.ListField(
        child=serializers.ChoiceField(choices=[TERMS_DOCUMENT, PRIVACY_DOCUMENT]),
        allow_empty=False,
    )
    versions = serializers.DictField(child=serializers.CharField(max_length=16))

    def validate(self, attrs):
        stale = {
            document: attrs["versions"].get(document)
            for document in attrs["documents"]
            if attrs["versions"].get(document) != CURRENT_VERSIONS[document]
        }
        if stale:
            raise serializers.ValidationError(
                {
                    "versions": (
                        "Dokument zmienił się w trakcie. Odśwież stronę i przeczytaj "
                        "aktualną wersję przed akceptacją."
                    )
                }
            )
        return attrs


class LegalConsentVersionSerializer(serializers.Serializer):
    version = serializers.CharField()
    count = serializers.IntegerField()
    isCurrent = serializers.BooleanField()


class LegalConsentDocumentSerializer(serializers.Serializer):
    document = serializers.CharField()
    currentVersion = serializers.CharField()
    versions = LegalConsentVersionSerializer(many=True)
    pendingCount = serializers.IntegerField()


class LegalConsentReportSerializer(serializers.Serializer):
    documents = LegalConsentDocumentSerializer(many=True)
