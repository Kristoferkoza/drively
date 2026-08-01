from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import LicenseCategory
from .serializers import (
    LicenseCategorySerializer,
    LicenseEligibilityQuerySerializer,
    LicenseEligibilitySerializer,
)
from .services import build_eligibility


def active_categories():
    return LicenseCategory.objects.filter(is_active=True).order_by("display_order", "code")


@extend_schema(responses=LicenseCategorySerializer(many=True))
class LicenseCategoryListView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        query = LicenseEligibilityQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        birth_date = query.validated_data.get("birthDate")
        if birth_date is None and request.user.is_authenticated:
            birth_date = request.user.birth_date

        serializer = LicenseCategorySerializer(
            active_categories(),
            many=True,
            context={
                "request": request,
                "birth_date": birth_date,
                "existing_license": query.get_existing_license(),
            },
        )
        return Response(serializer.data)


@extend_schema(responses=LicenseEligibilitySerializer)
class LicenseCategoryEligibilityView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request, code: str):
        category = get_object_or_404(active_categories(), code=code.upper())
        query = LicenseEligibilityQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)

        birth_date = query.validated_data.get("birthDate")
        if birth_date is None and request.user.is_authenticated:
            birth_date = request.user.birth_date

        return Response(
            build_eligibility(
                category,
                birth_date,
                today=timezone.localdate(),
                existing_license=query.get_existing_license(),
            )
        )
