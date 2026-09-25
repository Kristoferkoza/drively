from rest_framework import serializers

from apps.users.legal import CURRENT_VERSIONS, PRIVACY_DOCUMENT, TERMS_DOCUMENT

from .birth_date import validate_birth_date


# Validators only: a serializer declaring the fields itself keeps its own field
# order, and no docstring because drf-spectacular would lend it to the serializer.
class AccountConsentValidationMixin:
    def validate_birthDate(self, value):
        return validate_birth_date(value)

    def validate_confirmData(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError(
                "Musisz potwierdzić poprawność danych.", code="data_confirmation_required"
            )
        return value

    def validate_acceptTerms(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError(
                "Musisz zaakceptować regulamin.", code="terms_acceptance_required"
            )
        return value

    def validate_acceptPrivacy(self, value: bool) -> bool:
        if value is not True:
            raise serializers.ValidationError(
                "Musisz zaakceptować politykę prywatności.", code="privacy_acceptance_required"
            )
        return value


class LegalAcceptanceSerializer(serializers.Serializer):
    """What the client says it showed, checked against what is current.

    `versions` is required and validated, or a client running an older bundle registers consent to a document it never rendered.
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
                },
                code="document_version_changed",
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
