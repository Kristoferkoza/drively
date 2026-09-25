from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.entitlements import get_theory_access_status, user_has_theory_access

from ..catalog_attribution import build_catalog_attribution
from ..catalog_manifest import (
    build_catalog_bundle,
    build_catalog_manifest,
    build_manifest_etag,
)
from ..exceptions import TheoryAccessRequiredError, TheoryCatalogNotPublishedError
from ..models import QuestionCatalogRelease
from ..response_serializers import (
    TheoryCatalogAttributionSerializer,
    TheoryCatalogBundleSerializer,
    TheoryCatalogManifestSerializer,
)
from .access import get_license_category_code

CATALOG_ACCESS_REQUIRED = "Pobranie bazy pytań wymaga aktywnego dostępu do teorii."


@extend_schema(responses=TheoryCatalogAttributionSerializer)
class TheoryCatalogAttributionView(APIView):
    """Where the questions come from, in one sentence, for anyone who asks.

    Open to everyone, an attribution only logged-in people can read not being one.
    """

    permission_classes = (AllowAny,)

    def get(self, request):
        try:
            attribution = build_catalog_attribution()
        except QuestionCatalogRelease.DoesNotExist:
            raise TheoryCatalogNotPublishedError from None

        return Response({"attribution": attribution})


@extend_schema(responses=TheoryCatalogManifestSerializer)
class TheoryCatalogManifestView(APIView):
    """Serves the complete catalog declaration for one licence category.

    The ETag comes from the payload rather than the release version, a withdrawal changing what clients hold while the version stands.
    """

    def get(self, request):
        access = get_theory_access_status(request.user)
        if not access["hasTheoryAccess"]:
            raise TheoryAccessRequiredError(CATALOG_ACCESS_REQUIRED)

        try:
            manifest = build_catalog_manifest(
                license_category=get_license_category_code(request),
                access_expires_at=access["theoryAccessExpiresAt"],
            )
        except QuestionCatalogRelease.DoesNotExist:
            raise TheoryCatalogNotPublishedError from None

        etag = build_manifest_etag(manifest)
        if request.headers.get("If-None-Match") == etag:
            return Response(status=status.HTTP_304_NOT_MODIFIED, headers={"ETag": etag})

        return Response(manifest, headers={"ETag": etag})


@extend_schema(responses=TheoryCatalogBundleSerializer)
class TheoryCatalogBundleView(APIView):
    """The question content a device keeps while it has no network."""

    def get(self, request):
        if not user_has_theory_access(request.user):
            raise TheoryAccessRequiredError(CATALOG_ACCESS_REQUIRED)

        try:
            bundle = build_catalog_bundle(license_category=get_license_category_code(request))
        except QuestionCatalogRelease.DoesNotExist:
            raise TheoryCatalogNotPublishedError from None

        return Response(bundle)
