from django.http import Http404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from ..constants import THEORY_CATEGORY_IDS
from ..response_serializers import (
    TheoryCategorySerializer,
    TheoryLicenseCategorySerializer,
)
from ..services import (
    get_category_practice_questions,
    get_license_categories,
    get_theory_categories,
)
from .access import get_license_category_code
from .practice import PaidQuestionListView


@extend_schema(responses=TheoryLicenseCategorySerializer(many=True))
class TheoryLicenseCategoryListView(APIView):

    def get(self, request):
        return Response(get_license_categories())


@extend_schema(responses=TheoryCategorySerializer(many=True))
class TheoryCategoryListView(APIView):

    def get(self, request):
        return Response(
            get_theory_categories(
                request.user,
                license_category_code=get_license_category_code(request),
            )
        )


class TheoryCategoryQuestionListView(PaidQuestionListView):
    def get_queryset(self):
        category_id = self.kwargs["category_id"]
        if category_id not in THEORY_CATEGORY_IDS:
            raise Http404

        return get_category_practice_questions(
            self.request.user,
            category_id,
            license_category_code=get_license_category_code(self.request),
        )
